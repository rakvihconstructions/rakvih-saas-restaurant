import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { gateway, validSignature, subscriptionAmount } from "@/lib/payments";
export async function POST(req: Request) {
  const raw = await req.text(),
    bad = () => new Response("Rejected", { status: 400 });
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return bad();
  }
  const link = event?.payload?.payment_link?.entity,
    payment = event?.payload?.payment?.entity;
  const { outlet, cycle, kind } = link?.notes || {};
  if (!outlet || !["order", "subscription"].includes(kind)) return bad();
  const keys = gateway(kind === "order" ? outlet : undefined);
  if (!keys || !validSignature(raw, req.headers.get("x-razorpay-signature") || "", keys.webhook))
    return bad();
  if (
    event.event !== "payment_link.paid" ||
    link.status !== "paid" ||
    link.currency !== "INR" ||
    link.amount_paid !== link.amount ||
    payment?.currency !== "INR" ||
    payment.status !== "captured" ||
    payment.amount !== link.amount ||
    !payment.id
  )
    return bad();
  const db = createSupabaseAdminClient();
  if (kind === "subscription") {
    const { data: b } = await db.from("brand_outlets").select("plan,annual_fee").eq("id", outlet).single();
    if (!b || subscriptionAmount(b.plan, b.annual_fee, cycle) !== link.amount) return bad();
    const { error } = await db.rpc("record_renewal", {
      outlet,
      payment_ref: payment.id,
      amount: link.amount,
      cycle_name: cycle,
    });
    if (error) return new Response("Reconciliation needed", { status: 500 });
  } else {
    const { data, error } = await db
      .from("orders")
      .update({
        payment_status: "paid",
        payment_mode: payment.method === "upi" ? "UPI" : "Card",
        gateway_reference: payment.id,
      })
      .eq("outlet_id", outlet)
      .eq("id", link.notes.order)
      .eq("payment_status", "pending")
      .eq("total", link.amount / 100)
      .neq("status", "cancelled")
      .select("id")
      .single();
    if (error || !data) {
      const { data: prior } = await db
        .from("orders")
        .select("id")
        .eq("outlet_id", outlet)
        .eq("id", link.notes.order)
        .eq("gateway_reference", payment.id)
        .eq("payment_status", "paid")
        .maybeSingle();
      if (!prior) return new Response("Reconciliation needed", { status: 409 });
    }
  }
  return Response.json({ received: true });
}
