import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  mapBrandOutlet,
  mapTable,
  mapMenuItem,
  mapOrder,
  mapReservation,
  mapCoupon,
  mapStorefrontAccount,
} from "@/lib/supabase/queries";
import { digest, hashPassword, verifyPassword, token, limited, validPost } from "@/lib/security";
import { getOutletAccessState } from "@/lib/subscription";
import { hasModuleAccess } from "@/lib/planFeatures";
import { shopSession, cookieOptions } from "@/lib/shop";

const fail = (error = "Restaurant unavailable", status = 404) => NextResponse.json({ error }, { status });
const json = (value: unknown) =>
  NextResponse.json(value, { headers: { "Cache-Control": "private, no-store" } });
export async function GET(req: NextRequest) {
  const db = createSupabaseAdminClient();
  const params = req.nextUrl.searchParams;
  const table = params.get("table"),
    track = params.get("track"),
    slug = params.get("slug");
  let outletId = "";
  let tracked = null;
  if (table) {
    const { data } = await db.from("dining_tables").select("outlet_id").eq("id", table).maybeSingle();
    if (!data) return fail();
    outletId = data.outlet_id;
  } else if (track) {
    const secret = req.cookies.get("rk_order_" + track)?.value;
    const query = db.from("orders").select("*,order_items(*)").eq("id", track);
    if (secret) query.eq("tracking_hash", digest(secret));
    else {
      const { data: owner } = await db.from("orders").select("outlet_id").eq("id", track).maybeSingle();
      const account = owner && (await shopSession(req, owner.outlet_id));
      if (!account) return fail("Order unavailable");
      query.eq("outlet_id", owner.outlet_id).eq("account_id", account.id);
    }
    const { data } = await query.maybeSingle();
    if (!data) return fail("Order unavailable");
    outletId = data.outlet_id;
    tracked = mapOrder(data);
  } else if (!slug) return fail();
  const { data: b } = await db
    .from("brand_outlets")
    .select(
      "id,slug,brand_name,outlet_name,theme,tagline,hero_image,website_config,city,outlet_type,plan,status,addons,trial_ends_at,subscription_ends_at,gst_rate",
    )
    .eq(outletId ? "id" : "slug", outletId || slug)
    .maybeSingle();
  if (!b || !getOutletAccessState(b).allowed) return fail();
  const outlet = mapBrandOutlet(b);
  if (tracked) return json({ brandOutlets: [outlet], orders: [tracked] });
  if (!table && b.website_config?.published === false) return fail();
  if (!hasModuleAccess(outlet, table ? "qr" : "storefront")) return fail();
  const account = table ? null : await shopSession(req, b.id);
  const tables = db
    .from("dining_tables")
    .select("id,outlet_id,table_number,section,seats")
    .eq("outlet_id", b.id);
  const [m, t, c, o, r] = await Promise.all([
    db
      .from("menu_items")
      .select(
        "id,outlet_id,category_id,name,description,price,channel_prices,veg_type,image,station,variants,addons,available,bestseller,prep_time_mins",
      )
      .eq("outlet_id", b.id)
      .eq("available", true),
    table ? tables.eq("id", table) : tables,
    hasModuleAccess(outlet, "coupons")
      ? db.from("coupons").select("*").eq("outlet_id", b.id).eq("active", true)
      : null,
    account
      ? db
          .from("orders")
          .select("*,order_items(*)")
          .eq("outlet_id", b.id)
          .eq("account_id", account.id)
          .order("created_at", { ascending: false })
      : null,
    account
      ? db.from("table_reservations").select("*").eq("outlet_id", b.id).eq("account_id", account.id)
      : null,
  ]);
  if (m.error || t.error) return fail("Catalog unavailable", 503);
  return json({
    brandOutlets: [outlet],
    menuItems: m.data.map(mapMenuItem),
    tables: t.data.map((row, index) =>
      mapTable({ ...row, id: table ? row.id : "seat-" + index, status: "free" }),
    ),
    coupons: c?.data?.map(mapCoupon) || [],
    orders: o?.data?.map(mapOrder) || [],
    reservations: r?.data?.map(mapReservation) || [],
    storefrontAccounts: account ? [mapStorefrontAccount(account)] : [],
  });
}
export async function POST(req: NextRequest) {
  if (!validPost(req)) return fail("Invalid request", 400);
  const body = await req.json().catch(() => null);
  if (!body?.outletId) return fail();
  const db = createSupabaseAdminClient();
  const { data: b } = await db.from("brand_outlets").select("*").eq("id", body.outletId).maybeSingle();
  if (!b || !getOutletAccessState(b).allowed) return fail();
  const { action } = body;
  if (await limited(req, "store", 30, 120)) return fail("Try again in a few minutes.", 429);
  if (action === "waiter" && hasModuleAccess(mapBrandOutlet(b), "qr")) {
    const { data } = await db
      .from("dining_tables")
      .update({ waiter_call_pending: true })
      .eq("outlet_id", b.id)
      .eq("id", body.tableId)
      .select("id")
      .maybeSingle();
    return data ? json({ ok: true }) : fail();
  }
  if (b.website_config?.published === false || !hasModuleAccess(mapBrandOutlet(b), "storefront"))
    return fail();
  const clean = (v: unknown, n = 180) =>
    String(v || "")
      .trim()
      .slice(0, n);
  const phone = (v: unknown) => clean(v).replace(/\D/g, "").slice(-10);
  const address = clean(body.address, 500);
  if (action === "login" || action === "register") {
    const pw = String(body.password || "");
    const secret = token();
    const session = {
      session_hash: digest(secret),
      session_until: new Date(Date.now() + 86400000 * 7).toISOString(),
    };
    const accounts = () => db.from("storefront_accounts");
    let account;
    if (action === "register") {
      if (pw.length < 10 || pw.length > 128 || phone(body.phone).length !== 10 || !clean(body.name))
        return fail("Enter a name, mobile number and a 10–128 character password.", 400);
      const { data } = await accounts()
        .insert({
          ...session,
          outlet_id: b.id,
          outlet_slug: b.slug,
          name: clean(body.name),
          phone: phone(body.phone),
          email: clean(body.email).toLowerCase(),
          address,
          password_hash: await hashPassword(pw),
        })
        .select()
        .single();
      account = data;
    } else {
      const id = clean(body.identifier).toLowerCase(),
        mail = id.includes("@");
      const { data } = await accounts()
        .select("*")
        .eq("outlet_id", b.id)
        .not("password_hash", "is", null)
        .eq(mail ? "email" : "phone", mail ? id : phone(id))
        .maybeSingle();
      if (!(await verifyPassword(pw, data?.password_hash)) || !data)
        return fail("Sign-in unsuccessful.", 401);
      const result = await accounts().update(session).eq("id", data.id).select().single();
      account = result.data;
    }
    if (!account) return fail("Account could not be created. Check your details or sign in.", 409);
    const res = json({ ok: true, account: mapStorefrontAccount(account) });
    res.cookies.set("rk_shop_" + b.id, secret, cookieOptions);
    return res;
  }
  const account = await shopSession(req, b.id);
  if (!account) return fail("Please sign in.", 401);
  if (action === "reserve") {
    if (
      b.website_config?.showReservations === false ||
      !Number.isInteger(body.partySize) ||
      body.partySize < 1 ||
      body.partySize > 100 ||
      !clean(body.date) ||
      !clean(body.timeSlot)
    )
      return fail("Invalid reservation.", 400);
    const { data } = await db
      .from("table_reservations")
      .insert({
        account_id: account.id,
        outlet_id: b.id,
        outlet_slug: b.slug,
        guest_name: clean(body.guestName),
        guest_phone: phone(body.guestPhone),
        guest_email: clean(body.guestEmail),
        party_size: body.partySize,
        reservation_date: clean(body.date),
        time_slot: clean(body.timeSlot),
        seating_preference: clean(body.seatingPreference),
        special_requests: clean(body.specialRequests, 500),
      })
      .select()
      .single();
    return data ? json(mapReservation(data)) : fail("Reservation unavailable.", 409);
  }
  if (action !== "address" && action !== "logout") return fail();
  const { error } = await db
    .from("storefront_accounts")
    .update(action === "address" ? { address } : { session_hash: null, session_until: null })
    .eq("id", account.id);
  if (error) return fail("Could not update account", 500);
  const res = json({ ok: true });
  if (action === "logout") res.cookies.delete("rk_shop_" + b.id);
  return res;
}
