import {canManage} from "@/lib/adminAccess";
import { verifiedUser } from "@/lib/supabase/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { subscriptionAmount } from "@/lib/payments";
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
  if (!p || (p.role !== "owner" && !canManage(p,"invoices"))) return fail("Owner access required");
  const body = await req.json();
  const { data: b } = await db
    .from("brand_outlets")
    .select("*")
    .eq("id", p.role === "owner" ? p.outlet_id : body.outletId)
    .single();
  if (!b || b.status === "suspended") return fail("Contact billing to restore this outlet");
  const cycle = body.cycle === "monthly" ? "monthly" : body.cycle === "annual" ? "annual" : b.billing_cycle;
  const amount = subscriptionAmount(b.plan, b.annual_fee, cycle);
  if (canManage(p,"invoices") && body.manual) {
    if (body.expectedAmount !== undefined && (body.expectedAmount !== amount || cycle !== b.billing_cycle))
      return fail("The subscription amount or cycle changed. Refresh and review it again.", 409);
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
  return fail("Please contact the platform team to arrange your subscription payment.",503);
}
