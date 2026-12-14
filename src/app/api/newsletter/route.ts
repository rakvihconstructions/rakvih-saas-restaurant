import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { limited, validPost } from "@/lib/security";
export async function POST(request: Request) {
  if (!validPost(request) || (await limited(request, "newsletter", 6, 3600)))
    return new Response(null, { status: 429 });
  const body = await request.json().catch(() => null);
  const email = String(body?.email || "")
    .trim()
    .toLowerCase();
  if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return new Response(null, { status: 400 });
  const { error } = await createSupabaseAdminClient()
    .from("newsletter_requests")
    .upsert({ email }, { ignoreDuplicates: true });
  return new Response(null, { status: error ? 503 : 204 });
}
