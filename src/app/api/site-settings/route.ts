import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("site_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error) {
      // Return empty defaults gracefully if table hasn't been created yet
      return NextResponse.json({ settings: null });
    }
    return NextResponse.json({ settings: data || null });
  } catch {
    return NextResponse.json({ settings: null });
  }
}
