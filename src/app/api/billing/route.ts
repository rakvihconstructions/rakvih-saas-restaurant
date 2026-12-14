import { verifiedUser } from "@/lib/supabase/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { gateway, paymentLink, subscriptionAmount } from "@/lib/payments";
import { validPost, limited } from "@/lib/security";
export async function POST(req: Request) {
  const fail = (error: string, status = 403) => Response.json({ error }, { status });
  if (!validPost(req)) return fail("Invalid request");
  const {
    data: { user },
  } = await verifiedUser(await createSupabaseServerClient());
  if (!user) return fail("Sign in first");
  const db = createSupabaseAdminClient();
  const { data: p } = await db
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .eq("active", true)
    .single();
  if (!p || p.role === "staff") return fail("Owner access required");
  const body = await req.json();
  const { data: b } = await db
    .from("brand_outlets")
    .select("*")
    .eq("id", p.role === "owner" ? p.outlet_id : body.outletId)
    .single();
  if (!b || b.status === "suspended") return fail("Contact billing to restore this outlet");
  const cycle = body.cycle === "monthly" ? "monthly" : body.cycle === "annual" ? "annual" : b.billing_cycle;
  const amount = subscriptionAmount(b.plan, b.annual_fee, cycle);
  if (p.role === "super_admin" && body.manual) {
    if (!body.reference?.trim() || body.reference.trim().length < 5)
      return fail("Enter the verified payment reference.", 400);
    const { error, data } = await db.rpc("record_renewal", {
      outlet: b.id,
      payment_ref: "manual:" + body.reference.trim(),
      amount,
      cycle_name: cycle,
    });
    if (error) return fail("Unable to record this payment reference", 409);
    return Response.json({ validUntil: data });
  }
  const keys = gateway();
  if (!keys) return fail("Online renewal is unavailable. Please contact billing.", 503);
  if (await limited(req, "renew:" + user.id)) return fail("Please try later", 429);
  try {
    return Response.json({
      url: await paymentLink(
        keys,
        amount,
        b.brand_name + " • " + cycle,
        { outlet: b.id, cycle, kind: "subscription" },
        "/portal",
      ),
    });
  } catch {
    return fail("Unable to start payment", 502);
  }
}
