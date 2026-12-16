import { siteOrigin } from "@/lib/siteOrigin";
import { canManage } from "@/lib/adminAccess";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const serverClient = await createSupabaseServerClient();
    const {
      data: { user },
    } = await verifiedUser(serverClient);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { data: caller } = await admin
      .from("user_profiles")
      .select("role, active, admin_permissions")
      .eq("id", user.id)
      .maybeSingle();

    if (!caller || !caller.active || (!canManage(caller, "sales") && !canManage(caller, "outlets"))) {
      return NextResponse.json({ error: "Forbidden: Super Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Valid owner email is required." }, { status: 400 });
    }

    const siteUrl = siteOrigin();
    if (!siteUrl) {
      return NextResponse.json({ error: "SITE_URL is not configured." }, { status: 500 });
    }

    const { data: owner } = await admin
      .from("user_profiles")
      .select("id")
      .eq("email", email)
      .eq("role", "owner")
      .eq("active", true)
      .maybeSingle();
    if (!owner) return NextResponse.json({ error: "Active owner not found." }, { status: 404 });
    const redirectTo = `${siteUrl}/set-password`;

    // Generate a fresh password setup / recovery link so Super Admin can send it on WhatsApp.
    const recovery = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo },
    });

    const setupLink = recovery.data?.properties?.action_link;
    if (!setupLink) {
      return NextResponse.json(
        { error: recovery.error?.message || "Could not generate setup link for this email." },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      email,
      setupLink,
      loginUrl: `${siteUrl}/login`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not generate link." },
      { status: 400 },
    );
  }
}
