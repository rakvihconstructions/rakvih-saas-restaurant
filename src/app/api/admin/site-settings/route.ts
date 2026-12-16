import { canManage } from "@/lib/adminAccess";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient, verifiedUser } from "@/lib/supabase/server";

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

  if (!profile || !canManage(profile, "settings") || !profile.active) {
    return null;
  }
  return { user, admin };
}

export async function GET() {
  const ctx = await requireSuperAdmin();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { data, error } = await ctx.admin.from("site_settings").select("*").eq("id", "default").maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "site_settings table not found. Please run the SQL migration." },
      { status: 500 },
    );
  }

  return NextResponse.json({ settings: data || null });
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

  const image = (value: unknown) =>
    !value ||
    (typeof value === "string" &&
      value.length <= 2400100 &&
      /^(https:\/\/[^\s]+|\/(?!\/)[^\s]*|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*)$/.test(value));
  if (
    !image(body.logo_url) ||
    !Array.isArray(body.hero_slides) ||
    body.hero_slides.some(
      (s) =>
        !s ||
        typeof s !== "object" ||
        !image(s.desktopImage) ||
        !image(s.mobileImage) ||
        Object.values(s).some((v) => typeof v !== "string"),
    ) ||
    !body.home_content ||
    typeof body.home_content !== "object" ||
    Object.values(body.home_content).some((v) => typeof v !== "string")
  ) {
    return NextResponse.json(
      { error: "Check the homepage text and use local paths, HTTPS URLs or PNG, JPEG and WebP images." },
      { status: 400 },
    );
  }
  const payload = {
    id: "default",
    brand_name:
      String(body.brand_name ?? "Rakvih Software")
        .trim()
        .slice(0, 120) || "Rakvih Software",
    brand_tagline: String(body.brand_tagline ?? "Restaurant SaaS OS")
      .trim()
      .slice(0, 160),
    logo_url: body.logo_url ? String(body.logo_url).trim() : null,
    contact_phone: String(body.contact_phone ?? "+91 98401 23456")
      .trim()
      .slice(0, 60),
    contact_email: String(body.contact_email ?? "support@rakvih.in")
      .trim()
      .slice(0, 120),
    office_address: String(body.office_address ?? "Bengaluru, Karnataka, India")
      .trim()
      .slice(0, 260),
    business_hours: String(body.business_hours ?? "Mon–Sat · 9:00 AM – 8:00 PM IST")
      .trim()
      .slice(0, 160),
    hero_slides: Array.isArray(body.hero_slides) ? body.hero_slides.slice(0, 5) : [],
    home_content: body.home_content && typeof body.home_content === "object" ? body.home_content : {},
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await ctx.admin
    .from("site_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message || "Could not save settings." }, { status: 500 });
  }

  return NextResponse.json({ settings: data });
}
