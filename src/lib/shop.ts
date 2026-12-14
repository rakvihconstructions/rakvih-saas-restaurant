import { NextRequest } from "next/server";
import { createSupabaseAdminClient } from "./supabase/server";
import { digest } from "./security";
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 604800,
};
export async function shopSession(req: NextRequest, outlet: string) {
  const key = req.cookies.get("rk_shop_" + outlet)?.value;
  if (!key) return null;
  const { data } = await createSupabaseAdminClient()
    .from("storefront_accounts")
    .select("id,name,phone,email,address,outlet_slug,created_label")
    .eq("outlet_id", outlet)
    .eq("session_hash", digest(key))
    .gt("session_until", new Date().toISOString())
    .maybeSingle();
  return data;
}
