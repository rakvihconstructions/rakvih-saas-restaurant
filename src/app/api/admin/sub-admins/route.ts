import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";

import { modules as ALLOWED_PERMISSIONS } from "@/lib/adminAccess";

async function requireSuperAdmin() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await verifiedUser(supabase);
  if (!user) return null;

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("user_profiles")
    .select("id, role, active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "super_admin" || !profile.active) {
    return null;
  }
  return { user, admin };
}

export async function GET() {
  const ctx = await requireSuperAdmin();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { data: profiles, error } = await ctx.admin
    .from("user_profiles")
    .select("id, email, full_name, role, active, created_at, admin_permissions, admin_title")
    .eq("role", "sub_admin")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: "Check the admin permissions migration." }, { status: 503 });
  return NextResponse.json({
    currentUserId: ctx.user.id,
    migrationNeeded: false,
    subAdmins: (profiles || []).map((p) => ({
      ...p,
      email: p.email || "",
      admin_permissions: Array.isArray(p.admin_permissions) ? p.admin_permissions : [],
      admin_title: p.admin_title || (p.id === ctx.user.id ? "Primary Super Admin" : "Sub-Admin"),
    })),
  });
}

export async function POST(req: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const fullName = String(body.fullName || "").trim();
  const email = String(body.email || "")
    .trim()
    .toLowerCase();
  const password = String(body.password || "");
  const title =
    String(body.title || "Sub-Admin")
      .trim()
      .slice(0, 80) || "Sub-Admin";
  const rawPerms = Array.isArray(body.permissions) ? body.permissions : [];
  const permissions = rawPerms.filter((p): p is string =>
    (ALLOWED_PERMISSIONS as readonly string[]).includes(String(p)),
  );

  if (!fullName || !email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid name and email are required." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  if (!permissions.length)
    return NextResponse.json({ error: "Select at least one module." }, { status: 400 });
  const { data, error } = await ctx.admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: "sub_admin" },
  });
  if (error || !data.user)
    return NextResponse.json(
      { error: "Cannot create this login. Check the address and existing accounts." },
      { status: 409 },
    );
  const userId = data.user.id;
  const { error: profErr } = await ctx.admin.from("user_profiles").upsert(
    {
      id: userId,
      email,
      full_name: fullName,
      role: "sub_admin",
      active: true,
      admin_title: title,
      admin_permissions: permissions,
    },
    { onConflict: "id" },
  );

  if (profErr) {
    if (userId) {
      await ctx.admin.auth.admin.deleteUser(userId);
    }
    return NextResponse.json({ error: profErr.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      subAdmin: {
        id: userId,
        full_name: fullName,
        email,
        role: "sub_admin",
        active: true,
        admin_title: title,
        admin_permissions: permissions,
        created_at: new Date().toISOString(),
      },
    },
    { status: 201 },
  );
}

export async function PATCH(req: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = String(body.id || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Missing sub-admin ID." }, { status: 400 });
  }
  if (id === ctx.user.id && body.active === false) {
    return NextResponse.json({ error: "You cannot deactivate your own account." }, { status: 400 });
  }

  const { data: target } = await ctx.admin
    .from("user_profiles")
    .select("id")
    .eq("role", "sub_admin")
    .eq("id", id)
    .maybeSingle();
  if (!target) return NextResponse.json({ error: "Sub-admin not found." }, { status: 404 });
  if (typeof body.password === "string" && body.password.length > 0) {
    if (body.password.length < 8) {
      return NextResponse.json({ error: "New password must be at least 8 characters." }, { status: 400 });
    }
    const { error: pwErr } = await ctx.admin.auth.admin.updateUserById(id, {
      password: body.password,
      email_confirm: true,
    });
    if (pwErr) {
      return NextResponse.json({ error: pwErr.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, passwordUpdated: true });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.active === "boolean") updates.active = body.active;
  if (typeof body.title === "string") updates.admin_title = body.title.trim().slice(0, 80);
  if (Array.isArray(body.permissions)) {
    updates.admin_permissions = body.permissions.filter((p) =>
      (ALLOWED_PERMISSIONS as readonly string[]).includes(String(p)),
    );
  }

  if (Array.isArray(updates.admin_permissions) && !updates.admin_permissions.length)
    return NextResponse.json({ error: "Select at least one module." }, { status: 400 });
  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No updates provided." }, { status: 400 });
  }

  const { data, error } = await ctx.admin
    .from("user_profiles")
    .update(updates)
    .eq("id", id)
    .eq("role", "sub_admin")
    .select("id, email, full_name, role, active, created_at, admin_permissions, admin_title")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ subAdmin: data });
}
