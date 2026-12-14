import { verifiedUser } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

async function requireSuperAdmin() {
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  const { data: callerAuth } = await verifiedUser(supabase);
  if (!callerAuth?.user) return null;
  const { data: callerProfile } = await admin
    .from("user_profiles")
    .select("id, role, active")
    .eq("id", callerAuth.user.id)
    .maybeSingle();
  if (!callerProfile?.active || callerProfile.role !== "super_admin") return null;
  return { admin, callerId: callerProfile.id };
}

export async function GET() {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data, error } = await ctx.admin
    .from("user_profiles")
    .select("id, email, full_name, role, outlet_id, active, created_at")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    users: (data || []).map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      role: u.role,
      outletId: u.outlet_id,
      active: u.active,
    })),
  });
}

export async function PATCH(request: Request) {
  const ctx = await requireSuperAdmin();
  if (!ctx) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const userId = String(body.userId || "");
  const active = Boolean(body.active);
  if (!userId || userId === ctx.callerId) {
    return NextResponse.json(
      { error: "Cannot disable your own active Super Admin account." },
      { status: 400 },
    );
  }

  const { error } = await ctx.admin.from("user_profiles").update({ active }).eq("id", userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
