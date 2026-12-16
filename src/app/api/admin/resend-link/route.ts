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
      .select("role, active")
      .eq("id", user.id)
      .maybeSingle();

    if (!caller || !caller.active || caller.role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden: Super Admin access required." }, { status: 403 });
    }

    const body = await request.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Valid owner email is required." }, { status: 400 });
    }

    const siteUrl = (process.env.SITE_URL || "").replace(/\/$/, "");
    if (!siteUrl) {
      return NextResponse.json({ error: "SITE_URL is not configured." }, { status: 500 });
    }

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
