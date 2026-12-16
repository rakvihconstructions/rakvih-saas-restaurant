import { verifiedUser } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { getOutletAccessState } from "@/lib/subscription";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const admin = createSupabaseAdminClient();

    const [{ data: userData }, { count: superAdminCount }] = await Promise.all([
      verifiedUser(supabase),
      admin.from("user_profiles").select("id", { count: "exact", head: true }).eq("role", "super_admin"),
    ]);

    const needsBootstrap = !!process.env.ADMIN_SETUP_TOKEN && superAdminCount === 0;
    const authUser = userData?.user;

    if (!authUser) {
      return NextResponse.json({
        authenticated: false,
        needsBootstrap,
        profile: null,
        outlet: null,
        access: null,
      });
    }

    const { data: profile } = await admin
      .from("user_profiles")
      .select("id, email, full_name, role, outlet_id, active, staff_role, admin_permissions")
      .eq("id", authUser.id)
      .maybeSingle();

    if (!profile || !profile.active) {
      return NextResponse.json({
        authenticated: false,
        needsBootstrap,
        profile: null,
        outlet: null,
        access: null,
        error: "Account is inactive or not provisioned.",
      });
    }

    let outlet = null;
    let access = null;

    if (profile.role !== "super_admin" && profile.outlet_id) {
      const { data: outletRow } = await admin
        .from("brand_outlets")
        .select(
          "id, brand_name, outlet_name, slug, city, plan, status, renewal_date, annual_fee, payment_status, trial_ends_at, subscription_ends_at",
        )
        .eq("id", profile.outlet_id)
        .maybeSingle();
      outlet = outletRow;
      access = getOutletAccessState(outletRow);
    }

    return NextResponse.json({
      authenticated: true,
      needsBootstrap,
      profile: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: profile.role,
        adminPermissions: profile.admin_permissions,
        staffRole: profile.staff_role,
        outletId: profile.outlet_id,
        active: profile.active,
      },
      outlet,
      access,
    });
  } catch (err) {
    console.error("[/api/auth/me]", err);
    return NextResponse.json(
      { authenticated: false, needsBootstrap: false, error: "Auth check failed" },
      { status: 500 },
    );
  }
}
