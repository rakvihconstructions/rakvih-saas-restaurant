import { canManage } from "@/lib/adminAccess";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";

const ALLOWED_TEMPLATES = new Set(["street-bistro", "royal-dine", "minimal-cafe", "midnight-lounge"]);

async function requireSuperAdmin() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await verifiedUser(supabase);
  if (!user) return null;

  const admin = createSupabaseAdminClient();
  const { data: profile } = await admin
    .from("user_profiles")
    .select("role, active, admin_permissions")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !canManage(profile, "themes") || !profile.active) {
    return null;
  }
  return { user, admin };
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

  const outletId = String(body.outletId || "").trim();
  const template = body.template ? String(body.template).trim() : undefined;
  const logoUrl = body.logoUrl !== undefined ? String(body.logoUrl || "").trim() : undefined;
  const ticketId = body.ticketId ? String(body.ticketId).trim() : undefined;

  if (!outletId) {
    return NextResponse.json({ error: "outletId is required." }, { status: 400 });
  }
  if (template && !ALLOWED_TEMPLATES.has(template)) {
    return NextResponse.json({ error: "Invalid theme template." }, { status: 400 });
  }

  if (
    logoUrl &&
    (logoUrl.length > 2000100 ||
      !/^(https:\/\/[^\s]+|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*)$/.test(logoUrl))
  )
    return NextResponse.json({ error: "Invalid logo." }, { status: 400 });
  const { data: nextConfig, error } = await ctx.admin.rpc("save_outlet_branding", {
    outlet: outletId,
    patch: { template, logoUrl },
    ticket: ticketId || null,
  });
  if (error)
    return NextResponse.json(
      { error: "Branding could not be saved. Refresh the outlet and request." },
      { status: 409 },
    );
  return NextResponse.json({ ok: true, websiteConfig: nextConfig });
}
