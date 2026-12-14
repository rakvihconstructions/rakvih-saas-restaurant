/**
 * Supabase REST Client Utility
 * Automatically activates once NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * are added to `.env.local`. Attaches the signed-in user's Supabase Auth JWT when present
 * so PostgreSQL Row-Level Security (RLS) enforces per-restaurant tenant isolation.
 */

import { getSupabaseBrowserClient } from "./browser";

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

async function getActiveAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  } catch {
    return null;
  }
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
    "Content-Type": "application/json",
  };

  // Prefer the signed-in user's real Supabase Auth JWT so RLS identifies auth.uid().
  // Fall back to legacy JWT anon key only when unauthenticated (public storefronts).
  const userJwt = await getActiveAccessToken();
  if (userJwt) {
    headers["Authorization"] = `Bearer ${userJwt}`;
  } else if (SUPABASE_ANON_KEY.startsWith("eyJ")) {
    headers["Authorization"] = `Bearer ${SUPABASE_ANON_KEY}`;
  }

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
