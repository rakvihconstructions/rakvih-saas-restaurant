import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * One-time secure Super Admin bootstrap endpoint.
 * Permanently locks itself as soon as at least 1 super_admin exists in user_profiles.
 */
export async function POST(request: Request) {
  try {
    const secret = process.env.ADMIN_SETUP_TOKEN;
    if (!secret || secret.length < 32 || request.headers.get("authorization") !== "Bearer " + secret)
      return NextResponse.json({ error: "Private setup token required." }, { status: 403 });
    const admin = createSupabaseAdminClient();

    const { count } = await admin
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");

    if (count !== 0) {
      return NextResponse.json(
        { error: "Super Admin is already initialized. Sign in with your Super Admin account." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const fullName = String(body.fullName || "Super Admin").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");

    if (!email || password.length < 8) {
      return NextResponse.json(
        { error: "Valid email and password (min 8 characters) are required." },
        { status: 400 },
      );
    }

    const { data: createdAuth, error: authErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role: "super_admin" },
    });

    if (authErr || !createdAuth?.user) {
      return NextResponse.json(
        { error: authErr?.message || "Failed to create Super Admin in Supabase Auth." },
        { status: 400 },
      );
    }

    const { error: profileErr } = await admin.from("user_profiles").insert({
      id: createdAuth.user.id,
      email,
      full_name: fullName,
      role: "super_admin",
      outlet_id: null,
      active: true,
    });

    if (profileErr) {
      await admin.auth.admin.deleteUser(createdAuth.user.id);
      return NextResponse.json({ error: profileErr.message }, { status: 500 });
    }

    await admin.from("audit_logs").insert({
      id: `al-${Date.now()}`,
      actor: fullName,
      action: "Initialized Primary Super Admin (Supabase Auth)",
      target: email,
      timestamp_label: "Just now",
    });

    return NextResponse.json({ ok: true, email });
  } catch (err) {
    console.error("[/api/admin/bootstrap]", err);
    return NextResponse.json({ error: "Bootstrap failed." }, { status: 500 });
  }
}
