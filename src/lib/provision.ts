import { siteOrigin } from "@/lib/siteOrigin";
import { annualFees, subscriptionAmount } from "./subscriptionFees";
import { createSupabaseAdminClient } from "./supabase/server";
type PlanName = "Core POS" | "Growth Suite" | "Enterprise";

const PLAN_CONFIG: Record<PlanName, { annualFee: number; addons: string[] }> = {
  "Core POS": {
    annualFee: annualFees["Core POS"],
    addons: [],
  },
  "Growth Suite": {
    annualFee: annualFees["Growth Suite"],
    addons: ["KDS", "Token Display", "Captain App", "Online Storefront", "Inventory Pro"],
  },
  Enterprise: {
    annualFee: annualFees["Enterprise"],
    addons: ["KDS", "Token Display", "Captain App", "Online Storefront", "Self-Order Kiosk", "Inventory Pro"],
  },
};

export interface ProvisionOptions {
  slug?: string;
  branch?: string;
  cycle?: "annual" | "monthly";
  paymentRef?: string;
  extraAddons?: string[];
}

export async function provision(leadId: string, chosenPlan?: string, options?: ProvisionOptions) {
  const admin = createSupabaseAdminClient();
  const { data: lead } = await admin
    .from("demo_leads")
    .select("*")
    .eq("id", leadId)
    .neq("status", "Converted")
    .maybeSingle();
  if (!lead?.email || !siteOrigin()) throw Error("A pending request, email and SITE_URL are required.");

  const plan = (chosenPlan || lead.outlet_count.split(" · ")[0]) as PlanName;
  if (!Object.hasOwn(PLAN_CONFIG, plan)) throw Error("Invalid package");

  const billingCycle: "annual" | "monthly" =
    options?.cycle === "monthly"
      ? "monthly"
      : options?.cycle === "annual"
        ? "annual"
        : String(lead.outlet_count || "").includes("monthly")
          ? "monthly"
          : "annual";

  const paymentRef = options?.paymentRef?.trim() || "";
  if (paymentRef && paymentRef.length < 5) {
    throw Error("Enter a valid payment reference (at least 5 characters).");
  }

  const { annualFee, addons } = PLAN_CONFIG[plan];
  const email = lead.email.trim().toLowerCase();
  const siteUrl = siteOrigin();
  const redirectTo = `${siteUrl}/set-password`;

  const existing = await admin
    .from("user_profiles")
    .select("id")
    .eq("role", "owner")
    .eq("active", true)
    .eq("email", email)
    .maybeSingle();

  let userId: string | undefined = existing?.data?.id;
  let setupLink = `${siteUrl}/login`;

  if (!userId) {
    // Generate a shareable invite link (usable on WhatsApp) and create the Auth user.
    const generated = await admin.auth.admin.generateLink({
      type: "invite",
      email,
      options: { redirectTo },
    });

    if (generated.data?.user?.id) {
      userId = generated.data.user.id;
      setupLink = generated.data.properties?.action_link || `${siteUrl}/login`;
    } else {
      // Fallback to email invite (also keeps compatibility with invite-only fixtures).
      const invited = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
      userId = invited.data.user?.id;
      setupLink = `${siteUrl}/login`;
    }
  }

  if (!userId) throw Error("Invitation failed. Check email delivery and existing accounts.");

  const slug =
    options?.slug ||
    (lead.restaurant_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "restaurant") +
      "-" +
      crypto.randomUUID().slice(0, 8);

  const mergedModules = Array.from(
    new Set([
      ...addons,
      ...(Array.isArray(options?.extraAddons)
        ? options.extraAddons.filter((a) =>
            [
              "KDS",
              "Token Display",
              "Captain App",
              "Online Storefront",
              "Self-Order Kiosk",
              "Inventory Pro",
            ].includes(a),
          )
        : []),
    ]),
  );

  const { data: created, error: failed } = await admin.rpc(
    paymentRef ? "activate_paid_restaurant" : "activate_restaurant",
    {
      ...(paymentRef
        ? {
            payment_ref: "manual:" + paymentRef,
            amount: subscriptionAmount(plan, annualFee, billingCycle),
            cycle_name: billingCycle,
          }
        : {}),
      lead_id: leadId,
      owner_id: userId,
      branch: options?.branch || "Main Branch",
      package: plan,
      fee: annualFee,
      modules: mergedModules,
      web_slug: slug,
    },
  );
  const outlet = Array.isArray(created) ? created[0] : created;
  if (failed || !outlet?.id) {
    if (existing?.data) throw Error("The additional branch was not confirmed.");
    const check = await admin.from("user_profiles").select("id").eq("id", userId).maybeSingle();
    if (!check.error && !check.data) await admin.auth.admin.deleteUser(userId);
    throw Error("Workspace could not be confirmed. Check the lead before retrying.");
  }

  const renewalLabel = outlet.renewal_date;
  const outletStatus = outlet.status;

  return {
    ok: true,
    existingOwner: !!existing?.data,
    slug,
    email,
    plan,
    cycle: billingCycle,
    status: outletStatus,
    outletId: outlet.id,
    renewalLabel,
    setupLink,
  };
}
