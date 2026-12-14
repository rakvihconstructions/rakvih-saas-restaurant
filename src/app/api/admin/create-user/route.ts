import { verifiedUser } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const admin = createSupabaseAdminClient();

    const { data: callerAuth } = await verifiedUser(supabase);
    if (!callerAuth?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: callerProfile } = await admin
      .from("user_profiles")
      .select("role, active, full_name")
      .eq("id", callerAuth.user.id)
      .maybeSingle();

    if (!callerProfile?.active || callerProfile.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden: Super Admin only." }, { status: 403 });
    }

    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    const role = body.role === "super_admin" || body.role === "staff" ? body.role : "owner";
    const outletId = role === "super_admin" ? null : String(body.outletId || "").trim() || null;

    if (!fullName || !email || password.length < 8) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 8 chars) are required." },
        { status: 400 },
      );
    }
    if (role !== "super_admin" && !outletId) {
      return NextResponse.json(
        { error: "Please select a restaurant outlet for Owner/Staff accounts." },
        { status: 400 },
      );
    }

    const { data: createdAuth, error: authErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role },
    });

    if (authErr || !createdAuth?.user) {
      return NextResponse.json(
        { error: authErr?.message || "Could not create Supabase Auth user." },
        { status: 400 },
      );
    }

    const { error: profileErr } = await admin.from("user_profiles").insert({
      id: createdAuth.user.id,
      email,
      full_name: fullName,
      role,
      outlet_id: outletId,
      staff_role: role === "staff" ? "Cashier" : null,
      active: true,
    });

    if (profileErr) {
      await admin.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }

    await admin.from("audit_logs").insert({
      id: `al-${Date.now()}`,
      actor: callerProfile.full_name || "Super Admin",
      action: `Created Supabase Auth User (${role})`,
      target: email,
      timestamp_label: "Just now",
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: createdAuth.user.id,
        email,
        fullName,
        role,
        outletId,
        active: true,
      },
    });
  } catch (err) {
    console.error("[/api/admin/create-user]", err);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
