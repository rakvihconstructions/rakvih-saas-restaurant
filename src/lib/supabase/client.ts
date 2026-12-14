/**
 * Supabase REST Client Utility
 * Automatically activates once NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * are added to `.env.local`. When unset, the app uses local reactive persistence seamlessly.
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_ANON_KEY &&
      !SUPABASE_URL.includes("your-project-id") &&
      !SUPABASE_ANON_KEY.includes("your-supabase-anon")
  );
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  query?: string;
  preferReturn?: boolean;
  preferMerge?: boolean;
}

export async function supabaseRest<T>(
  table: string,
  options: RequestOptions = {}
): Promise<T | null> {
  if (!isSupabaseConfigured()) return null;

  const {
    method = "GET",
    body,
    query = "",
    preferReturn = true,
    preferMerge = false,
  } = options;
  const url = `${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ""}`;

  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };

  const preferParts: string[] = [];
  if (preferMerge && method === "POST") {
    preferParts.push("resolution=merge-duplicates");
  }
  if (preferReturn && (method === "POST" || method === "PATCH")) {
    preferParts.push("return=representation");
  }
  if (preferParts.length > 0) {
    headers["Prefer"] = preferParts.join(",");
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase REST error (${res.status}) on ${table}: ${errText}`);
  }

  if (res.status === 204) return null;
  return (await res.json()) as T;
}
