import { limited, validPost } from "@/lib/security";
import { verifiedUser } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

import { getOutletAccessState } from "@/lib/subscription";
import { terminals } from "@/lib/access";

async function getAuthenticatedOwner() {
  const serverClient = await createSupabaseServerClient();
  const {
    data: { user },
  } = await verifiedUser(serverClient);
  if (!user) return null;

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("user_profiles")
    .select("id, email, full_name, role, outlet_id, active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.active) return null;
  if (profile.role !== "owner" && profile.role !== "super_admin") return null;
  if (profile.role === "owner") {
    const { data } = await admin
      .from("brand_outlets")
      .select("status,trial_ends_at,subscription_ends_at")
      .eq("id", profile.outlet_id)
      .single();
    if (!getOutletAccessState(data).allowed) return null;
  }
  return { profile, admin };
}

export async function GET() {
  const ctx = await getAuthenticatedOwner();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { profile, admin } = ctx;
  if (!profile.outlet_id) {
    return NextResponse.json({ users: [] });
  }

  const { data, error } = await admin
    .from("user_profiles")
    .select("id, email, full_name, role, staff_role, outlet_id, active, created_at")
    .eq("outlet_id", profile.outlet_id)
    .eq("role", "staff")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ users: data || [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedOwner();
  if (!ctx) {
    return NextResponse.json({ error: "Forbidden: Restaurant Owner access required." }, { status: 403 });
  }

  const { profile, admin } = ctx;
  if (!profile.outlet_id) {
    return NextResponse.json({ error: "No restaurant outlet linked to your account." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();

    const staffRole = String(body.staffRole || "Cashier").trim();
    const phone = String(body.phone || "").trim();
    const password = typeof body.password === "string" ? body.password : "";
    const directoryId = String(body.directoryId || "");

    if (directoryId) {
      const { data: entry } = await admin
        .from("staff_members")
        .select("id,auth_user_id,role")
        .eq("id", directoryId)
        .eq("outlet_id", profile.outlet_id)
        .maybeSingle();
      if (!entry || entry.auth_user_id || entry.role !== staffRole)
        return NextResponse.json(
          { error: "Choose an unlinked staff entry with the same role." },
          { status: 409 },
        );
    }

    if (!Object.hasOwn(terminals, staffRole) || !fullName || !email || !process.env.SITE_URL) {
      return NextResponse.json(
        { error: "Check the name, email, role and site URL configuration." },
        { status: 400 },
      );
    }

    if (password && password.length < 8) {
      return NextResponse.json(
        { error: "Initial password must be at least 8 characters (or leave blank to send a setup link)." },
        { status: 400 },
      );
    }

    if (!validPost(request) || (await limited(request, "staff:" + profile.id, 20, 3600)))
      return NextResponse.json({ error: "Please try later." }, { status: 429 });

    const siteUrl = process.env.SITE_URL.replace(/\/$/, "");
    const redirectTo = `${siteUrl}/set-password`;
    let createdUserId: string | undefined;
    let setupLink = "";
    let authErrMessage = "";

    if (password) {
      const created = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
      createdUserId = created.data?.user?.id;
      authErrMessage = created.error?.message || "";
    } else {
      const generated = await admin.auth.admin.generateLink({
        type: "invite",
        email,
        options: { redirectTo, data: { full_name: fullName } },
      });

      if (generated.data?.user?.id) {
        createdUserId = generated.data.user.id;
        setupLink = generated.data.properties?.action_link || `${siteUrl}/login`;
      } else {
        const invited = await admin.auth.admin.inviteUserByEmail(email, {
          redirectTo,
          data: { full_name: fullName },
        });
        createdUserId = invited.data?.user?.id;
        authErrMessage = invited.error?.message || generated.error?.message || "";
      }
    }

    if (!createdUserId) {
      return NextResponse.json(
        { error: authErrMessage || "Could not create staff login. Email may already exist." },
        { status: 400 },
      );
    }

    const { error: profErr } = await admin.from("user_profiles").insert({
      id: createdUserId,
      email,
      full_name: `${fullName} (${staffRole})`,
      role: "staff",
      staff_role: staffRole,
      outlet_id: profile.outlet_id,
      active: true,
    });

    if (profErr) {
      await admin.auth.admin.deleteUser(createdUserId);
      return NextResponse.json({ error: profErr.message }, { status: 500 });
    }

    // Also add a matching staff_members entry for their outlet
    const validRoles = ["Store Manager", "Cashier", "Captain", "Head Chef"];
    const normalizedRole = validRoles.includes(staffRole) ? staffRole : "Cashier";
    const permissions =
      normalizedRole === "Store Manager"
        ? ["Menu", "Reports", "Discounts", "Day Close"]
        : normalizedRole === "Cashier"
          ? ["POS Billing", "KOT", "Reprint Bill"]
          : normalizedRole === "Head Chef"
            ? ["KDS", "Mark Ready"]
            : ["Captain App", "Table Orders"];

    if (staffRole !== "Kiosk" && staffRole !== "Display") {
      const member = {
        id: createdUserId,
        outlet_id: profile.outlet_id,
        name: fullName,
        role: normalizedRole,
        outlet: "Assigned Terminal",
        phone: phone || email,
        active: true,
        permissions,
        auth_user_id: createdUserId,
      };
      const result = directoryId
        ? await admin
            .from("staff_members")
            .update({ ...member, id: directoryId })
            .eq("id", directoryId)
            .eq("outlet_id", profile.outlet_id)
            .is("auth_user_id", null)
            .select("id")
        : await admin.from("staff_members").insert(member).select("id");
      const directoryError = result.error || (!result.data?.length ? Error("Staff entry changed") : null);
      if (directoryError) {
        await admin.from("user_profiles").update({ active: false }).eq("id", createdUserId);
        return NextResponse.json(
          {
            error:
              "The account was disabled because its staff entry could not be saved. Review the invited account before retrying.",
          },
          { status: 409 },
        );
      }
    }

    return NextResponse.json({
      ok: true,
      setupLink: setupLink || undefined,
      loginUrl: `${siteUrl}/login`,
      hasPassword: Boolean(password),
      user: {
        id: createdUserId,
        email,
        full_name: `${fullName} (${staffRole})`,
        role: "staff",
        staff_role: staffRole,
        outlet_id: profile.outlet_id,
        active: true,
      },
    });
  } catch (err) {
    console.error("[/api/owner/staff-auth POST]", err);
    return NextResponse.json({ error: "Failed to create staff login." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const ctx = await getAuthenticatedOwner();
  if (!ctx) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { profile, admin } = ctx;
  if (!profile.outlet_id) {
    return NextResponse.json({ error: "No outlet linked." }, { status: 400 });
  }

  const body = await request.json();
  const targetId = String(body.id || "");
  if (!targetId) {
    return NextResponse.json({ error: "Missing staff user ID." }, { status: 400 });
  }

  const { data: staffUser } = await admin
    .from("user_profiles")
    .select("id, email, full_name, staff_role, active")
    .eq("id", targetId)
    .eq("outlet_id", profile.outlet_id)
    .eq("role", "staff")
    .maybeSingle();

  if (!staffUser?.email) {
    return NextResponse.json({ error: "Staff login not found for your outlet." }, { status: 404 });
  }

  const siteUrl = (process.env.SITE_URL || "").replace(/\/$/, "");
  if (!siteUrl) {
    return NextResponse.json({ error: "SITE_URL is not configured." }, { status: 500 });
  }

  const recovery = await admin.auth.admin.generateLink({
    type: "recovery",
    email: staffUser.email,
    options: { redirectTo: `${siteUrl}/set-password` },
  });

  const setupLink = recovery.data?.properties?.action_link;
  if (!setupLink) {
    return NextResponse.json(
      { error: recovery.error?.message || "Could not generate setup link." },
      { status: 400 },
    );
  }

  return NextResponse.json({
    ok: true,
    email: staffUser.email,
    fullName: staffUser.full_name,
    staffRole: staffUser.staff_role,
    setupLink,
    loginUrl: `${siteUrl}/login`,
  });
}

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedOwner();
  if (!ctx) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { profile, admin } = ctx;
  if (!profile.outlet_id) {
    return NextResponse.json({ error: "No outlet linked." }, { status: 400 });
  }

  const body = await request.json();
  const targetId = String(body.id || "");
  const active = Boolean(body.active);

  if (!targetId) {
    return NextResponse.json({ error: "Missing staff user ID." }, { status: 400 });
  }

  const { error } = await admin
    .from("user_profiles")
    .update({ active })
    .eq("id", targetId)
    .eq("outlet_id", profile.outlet_id)
    .eq("role", "staff");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
