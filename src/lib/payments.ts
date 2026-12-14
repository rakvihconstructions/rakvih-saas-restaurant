import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
export type Keys = { id: string; secret: string; webhook: string };
export function gateway(outlet?: string): Keys | null {
  const keys = outlet
    ? JSON.parse(process.env.RESTAURANT_GATEWAYS || "{}")[outlet]
    : {
        id: process.env.RAZORPAY_KEY_ID,
        secret: process.env.RAZORPAY_KEY_SECRET,
        webhook: process.env.RAZORPAY_WEBHOOK_SECRET,
      };
  return keys?.id && keys.secret && keys.webhook ? keys : null;
}
export function validSignature(raw: string, signature: string, key: string) {
  const mac = createHmac("sha256", key).update(raw).digest();
  return /^[0-9a-f]{64}$/.test(signature) && timingSafeEqual(mac, Buffer.from(signature, "hex"));
}
export function subscriptionAmount(plan: string, annualFee: number, cycle: string) {
  const monthly: Record<string, number> = { "Core POS": 1099, "Growth Suite": 1899, Enterprise: 2999 };
  return Math.round((cycle === "monthly" ? monthly[plan] : annualFee) * 118);
}
export async function paymentLink(
  keys: Keys,
  amount: number,
  description: string,
  notes: Record<string, string>,
  returnPath: string,
) {
  const res = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(keys.id + ":" + keys.secret).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount,
      currency: "INR",
      description,
      reference_id: randomUUID(),
      notes,
      accept_partial: false,
      ...(process.env.SITE_URL
        ? { callback_url: process.env.SITE_URL + returnPath, callback_method: "get" }
        : {}),
    }),
    signal: AbortSignal.timeout(12000),
  });
  const body = await res.json();
  if (!res.ok || !body.short_url?.startsWith("https://")) throw new Error("Payment link unavailable");
  return body.short_url as string;
}
