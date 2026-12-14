import { createSupabaseAdminClient } from "./supabase/server";
type PlanName = "Core POS" | "Growth Suite" | "Enterprise";

const PLAN_CONFIG: Record<PlanName, { annualFee: number; addons: string[] }> = {
  "Core POS": {
    annualFee: 10000,
    addons: [],
  },
  "Growth Suite": {
    annualFee: 18000,
    addons: [
      "KDS",
      "Token Display",
      "Captain App",
      "QR Ordering",
      "Online Storefront",
      "Swiggy/Zomato Sync",
      "Inventory Pro",
    ],
  },
  Enterprise: {
    annualFee: 28000,
    addons: [
      "KDS",
      "Token Display",
      "Captain App",
      "QR Ordering",
      "Online Storefront",
      "Self-Order Kiosk",
      "Swiggy/Zomato Sync",
      "Inventory Pro",
    ],
  },
};

export async function provision(
  leadId: string,
  chosenPlan?: string,
  direct?: { slug: string; branch: string },
) {
  const admin = createSupabaseAdminClient();
  const { data: lead } = await admin
    .from("demo_leads")
    .select("*")
    .eq("id", leadId)
    .neq("status", "Converted")
    .maybeSingle();
  if (!lead?.email || !process.env.SITE_URL)
    throw Error("A pending request, email and SITE_URL are required.");
  const plan = (chosenPlan || lead.outlet_count.split(" · ")[0]) as PlanName;
  if (!Object.hasOwn(PLAN_CONFIG, plan)) throw Error("Invalid package");
  const { annualFee, addons } = PLAN_CONFIG[plan];
  const email = lead.email.trim().toLowerCase();
  const existing = direct
    ? await admin
        .from("user_profiles")
        .select("id")
        .eq("role", "owner")
        .eq("active", true)
        .eq("email", email)
        .maybeSingle()
    : null;
  const user =
    existing?.data ||
    (await admin.auth.admin.inviteUserByEmail(email, { redirectTo: process.env.SITE_URL + "/set-password" }))
      .data.user;
  if (!user) throw Error("Invitation failed. Check email delivery and existing accounts.");
  const slug =
    direct?.slug ||
    (lead.restaurant_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "restaurant") +
      "-" +
      crypto.randomUUID().slice(0, 8);
  const { data: created, error: failed } = await admin.rpc("activate_restaurant", {
    lead_id: leadId,
    owner_id: user.id,
    branch: direct?.branch || "Main Branch",
    package: plan,
    fee: annualFee,
    modules: addons,
    web_slug: slug,
  });
  const outlet = Array.isArray(created) ? created[0] : created;
  if (failed || !outlet?.id) {
    // Only remove this new invitation when no profile was committed.
    if (existing?.data) throw Error("The additional branch was not confirmed.");
    const check = await admin.from("user_profiles").select("id").eq("id", user.id).maybeSingle();
    if (!check.error && !check.data) await admin.auth.admin.deleteUser(user.id);
    throw Error("Workspace could not be confirmed. Check the lead before retrying.");
  }
  return { ok: true, slug, email, plan, outletId: outlet.id, renewalLabel: outlet.renewal_date };
}
