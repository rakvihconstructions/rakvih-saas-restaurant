import {siteOrigin} from "./siteOrigin";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createSupabaseAdminClient } from "./supabase/server";
const derive = promisify(scrypt);
export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export const token = () => randomBytes(32).toString("hex");
export async function hashPassword(value: string, salt = token()) {
  const key = (await derive(value, salt, 64)) as Buffer;
  return salt + "." + key.toString("hex");
}
export async function verifyPassword(value: string, hash?: string) {
  const test = await hashPassword(value, hash?.split(".")[0]);
  return !!hash && test.length === hash.length && timingSafeEqual(Buffer.from(test), Buffer.from(hash));
}
export async function limited(req: Request, action: string, maximum = 8, seconds = 600) {
  const ip =
    req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const { data, error } = await createSupabaseAdminClient().rpc("consume_limit", {
    bucket: digest(action + ":" + ip),
    maximum,
    seconds,
  });
  return !!error || data !== true;
}
export function validPost(req: Request) {
  const origin = req.headers.get("origin");
  return (
    (!origin ||
      origin === siteOrigin() || (!process.env.SITE_URL && process.env.NODE_ENV==="development" && origin === new URL(req.url).origin) ||
      (origin.startsWith("https://") &&
        Object.hasOwn(JSON.parse(process.env.VERIFIED_STOREFRONTS || "{}"), origin.slice(8)))) &&
    req.headers.get("content-type")?.startsWith("application/json") &&
    Number(req.headers.get("content-length") || 0) < 128000
  );
}
