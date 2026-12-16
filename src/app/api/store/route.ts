import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mapBrandOutlet, mapMenuItem, mapMenuGroup, mapTable } from "@/lib/supabase/queries";
import { getOutletAccessState } from "@/lib/subscription";
import { hasModuleAccess } from "@/lib/planFeatures";

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("slug");
  const tableId = request.nextUrl.searchParams.get("table");
  if (!slug && !tableId)
    return NextResponse.json({ error: "Public ordering is unavailable." }, { status: 410 });
  const db = createSupabaseAdminClient();
  const table = tableId
    ? (
        await db
          .from("dining_tables")
          .select("id,outlet_id,table_number,section,seats")
          .eq("id", tableId)
          .maybeSingle()
      ).data
    : null;
  if (tableId && !table) return NextResponse.json({ error: "Unknown table" }, { status: 404 });
  const { data: row } = await db
    .from("brand_outlets")
    .select(
      "id,slug,brand_name,outlet_name,theme,tagline,hero_image,website_config,city,outlet_type,plan,status,addons,trial_ends_at,subscription_ends_at,gst_rate",
    )
    .eq(table ? "id" : "slug", table ? table.outlet_id : slug)
    .maybeSingle();
  if (
    !row ||
    !getOutletAccessState(row).allowed ||
    (!table && row.website_config?.published === false) ||
    !hasModuleAccess(mapBrandOutlet(row), table ? "qr" : "storefront")
  )
    return NextResponse.json({ error: "Restaurant unavailable" }, { status: 404 });
  const menuQuery = () =>
    db
      .from("menu_items")
      .select(
        "id,outlet_id,category_id,name,description,price,channel_prices,veg_type,image,station,variants,addons,available,bestseller,prep_time_mins",
      )
      .eq("outlet_id", row.id)
      .eq("available", true);
  const stocked = await menuQuery().or("stock_quantity.is.null,stock_quantity.gt.0");
  // Older outlets can keep serving their menu until the stock migration is installed.
  const { data: items, error } = stocked.error?.code === "42703" ? await menuQuery() : stocked;
  if (error) return NextResponse.json({ error: "Menu unavailable" }, { status: 503 });
  const groups = table
    ? (
        await db
          .from("menu_categories")
          .select("id,outlet_id,name,icon,parent_id")
          .eq("outlet_id", row.id)
          .order("sort_order")
      ).data
    : null;
  return NextResponse.json(
    {
      brandOutlets: [mapBrandOutlet(row)],
      menuItems: (items || []).map(mapMenuItem),
      ...(groups?.length ? { menuGroups: groups.map(mapMenuGroup) } : {}),
      tables: table ? [mapTable({ ...table, status: "free" })] : [],
      orders: [],
      reservations: [],
      storefrontAccounts: [],
      coupons: [],
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function POST() {
  return NextResponse.json(
    { error: "Public ordering and customer accounts are unavailable." },
    { status: 410 },
  );
}
