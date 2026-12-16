import { verifiedUser } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { mapBrandOutlet, mapOrder, mapMenuItem } from "@/lib/supabase/queries";
import { digest, token, validPost, limited } from "@/lib/security";
import { getOutletAccessState } from "@/lib/subscription";
import { hasModuleAccess } from "@/lib/planFeatures";
import { staffCanOpen } from "@/lib/access";
import { shopSession, cookieOptions } from "@/lib/shop";
import { gateway, paymentLink } from "@/lib/payments";
import type { Order } from "@/types/pos";

export async function POST(req: NextRequest) {
  const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
  if (!validPost(req)) return fail("Invalid request");
  const x: Order & { appendTo?: string; mergeFrom?: string; expected?: number; localCompleted?: boolean } =
    await req.json().catch(() => null);
  if (
    !x ||
    !Array.isArray(x.items) ||
    (!x.items.length && !x.mergeFrom) ||
    x.items.length > 150 ||
    x.items.some(
      (i) =>
        !i ||
        typeof i.menuItemId !== "string" ||
        !Number.isFinite(i.price) ||
        (i.addonNames && !Array.isArray(i.addonNames)),
    ) ||
    !x.outletId ||
    !/^[-a-f0-9]{36}$/i.test(x.id)
  )
    return fail("Invalid ticket");
  if (["Storefront", "Swiggy", "Zomato"].includes(x.channel))
    return fail("Public online ordering is unavailable.", 410);
  const db = createSupabaseAdminClient();
  const web = x.channel === "Storefront",
    qr = x.channel === "QR",
    pos = x.channel === "POS",
    kiosk = x.channel === "Kiosk";
  let localAllowed = false;
  if (qr && (typeof x.tableId !== "string" || typeof x.customerName !== "string" || !x.customerName.trim() || !/^\d{10}$/.test(String(x.customerPhone)) || x.appendTo || x.mergeFrom))
    return fail("Check your table, name and phone number.");
  if (!web && !qr) {
    if (!pos && !kiosk && x.channel !== "Captain") return fail("Unknown terminal");
    const {
      data: { user },
    } = await verifiedUser(await createSupabaseServerClient());
    if (!user) return fail("Sign in again", 401);
    const { data: p } = await db
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .eq("active", true)
      .single();
    if (
      !p || p.role==="sub_admin" ||
      (p.role !== "super_admin" && p.outlet_id !== x.outletId) ||
      (p.role === "staff" && !staffCanOpen(p.staff_role, "/" + x.channel.toLowerCase()))
    )
      return fail("Access denied", 403);
    localAllowed = p.role === "owner" && x.localCompleted === true;
  } else if (await limited(req, "checkout", 25, 60)) return fail("Try again shortly", 429);
  const { data: b } = await db.from("brand_outlets").select("*").eq("id", x.outletId).single();
  if (
    !b ||
    (web && b.website_config?.published === false) ||
    !getOutletAccessState(b).allowed ||
    !hasModuleAccess(
      mapBrandOutlet(b),
      web ? "storefront" : qr ? "qr" : kiosk ? "kiosk" : pos ? "pos" : "captain",
    )
  )
    return fail("Outlet unavailable", 403);
  if (
    (web && !["delivery", "takeaway"].includes(x.type)) ||
    (qr && (!x.tableId || x.type !== "dine-in")) ||
    ((pos || x.channel === "Captain") && x.type === "dine-in" && !x.tableId) ||
    (web && x.tableId)
  )
    return fail("Invalid channel");
  let table = null;
  if (x.tableId) {
    const { data } = await db
      .from("dining_tables")
      .select("id,table_number")
      .eq("id", x.tableId)
      .eq("outlet_id", b.id)
      .single();
    if (!data) return fail("Unknown table");
    table = data;
  }
  if (x.mergeFrom) {
    if (!pos || !x.appendTo || x.items.length) return fail("Invalid merge");
    const { error } = await db.rpc("change_bill", {
      restaurant: b.id,
      destination: x.appendTo,
      expected: x.expected,
      source_ticket: x.mergeFrom,
      lines: [],
    });
    return error ? fail("Check the two running bills and refresh.", 409) : NextResponse.json({ ok: true });
  }
  const { data: menu } = await db
    .from("menu_items")
    .select("*")
    .eq("outlet_id", b.id)
    .eq("available", true)
    .in(
      "id",
      x.items.map((i) => i.menuItemId),
    );
  if (!menu) return fail("Menu unavailable", 503);
  const stockConflict = (message?: string) => message?.includes("Insufficient menu stock") || message?.includes("Dish disabled");
  const lines = [];
  let subtotal = 0;
  for (const i of x.items) {
    const m = menu.map(mapMenuItem).find((m) => m.id === i.menuItemId);
    if (!m || !Number.isInteger(i.quantity) || i.quantity <= 0 || i.quantity > 100)
      return fail("Check menu and quantity");
    const variant = m.variants.find((v) => v.name === i.variantName);
    if (i.variantName && !variant) return fail("Invalid variant");
    let price =
      Number(web ? (m.channelPrices.takeaway ?? m.price) : m.price) + Number(variant?.priceDelta || 0);
    for (const name of new Set(i.addonNames || [])) {
      const addon = m.addons.find((a) => a.name === name);
      if (!addon) return fail("Invalid add-on");
      price += Number(addon.price);
    }
    if (!Number.isFinite(price) || price < 0 || Math.abs(price - i.price) > 0.001)
      return fail("Prices have changed. Refresh and try again.", 409);
    lines.push({
      menu_item_id: m.id,
      name: m.name,
      price,
      quantity: i.quantity,
      veg_type: m.vegType,
      station: m.station,
      variant_name: variant?.name,
      addon_names: i.addonNames || [],
      notes: String(i.notes || "").slice(0, 300),
    });
    subtotal += price * i.quantity;
  }
  if (x.appendTo) {
    if (!pos && x.channel !== "Captain") return fail("Invalid terminal", 403);
    const { error } = await db.rpc("change_bill", {
      restaurant: b.id,
      destination: x.appendTo,
      expected: x.expected,
      source_ticket: null,
      lines,
    });
    if (stockConflict(error?.message)) return fail("Dish unavailable. Review portions and try again.",409);
    return error
      ? fail("The bill changed. Check the table and try again.", 409)
      : NextResponse.json({ ok: true });
  }
  let discount = pos ? Number(x.discountAmount) : 0;
  const posCoupon=pos && typeof x.discountLabel==="string" && x.discountLabel.startsWith("coupon:");
  if ((web || posCoupon) && x.discountLabel) {
    const { data: c } = await db
      .from("coupons")
      .select("*")
      .eq("outlet_id", b.id)
      .eq("active", true)
      .eq("code", posCoupon?x.discountLabel.slice(7):x.discountLabel)
      .maybeSingle();
    if (!c || !hasModuleAccess(mapBrandOutlet(b), "coupons") || subtotal < c.min_order)
      return fail("Coupon unavailable");
    discount =
      c.discount_type === "percent" ? Math.round((subtotal * c.value) / 100) : Math.min(subtotal, c.value);
  }
  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal) return fail("Invalid discount");
  const tax = Number((((subtotal - discount) * Number(b.gst_rate)) / 200).toFixed(2));
  const packaging = x.type === "dine-in" ? 0 : web && x.type === "takeaway" ? 10 : kiosk ? 15 : 20;
  const total = Math.round(subtotal - discount + 2 * tax + packaging);
  if (total !== x.total) return fail("The total has changed. Review the cart.", 409);
  const account = web ? await shopSession(req, b.id) : null;
  const secret = token(),
    paid = pos && x.paymentStatus === "paid" && x.paymentMode !== "Unpaid";
  if (pos && x.paymentStatus === "paid" && x.paymentMode === "Split")
    return fail("Save an unpaid bill and record each split payment.", 400);
  const ticket = {
    request_id: x.id,
    tracking_hash: digest(secret),
    account_id: account?.id,
    outlet_id: b.id,
    outlet_slug: b.slug,
    order_type: x.type,
    channel: x.channel,
    table_id: table?.id,
    table_number: table?.table_number,
    customer_name: String(x.customerName || "Guest").slice(0, 120),
    customer_phone: String(x.customerPhone || "").slice(0, 22),
    customer_email: String(x.customerEmail || "").slice(0, 160),
    delivery_address: String(x.deliveryAddress || "").slice(0, 500),
    subtotal,
    discount_amount: discount,
    discount_label: qr ? undefined : x.discountLabel,
    cgst: tax,
    sgst: tax,
    packaging_charge: packaging,
    total,
    payment_mode: pos ? x.paymentMode : "Unpaid",
    payment_status: paid ? "paid" : "pending",
    status: localAllowed && paid ? "completed" : paid && table ? "completed" : "new",
    kot_status: localAllowed && paid ? "bumped" : "pending",
  };
  const { data, error } = await db.rpc("place_ticket", { ticket, lines });
  const row = Array.isArray(data) ? data[0] : data;
  if (stockConflict(error?.message)) return fail("Dish unavailable. Review portions and try again.",409);
  if(error && posCoupon)return fail("Check the coupon, remaining uses and bill before retrying.",409);
  if (error || !row) return fail("Ticket was not saved. Check table availability and try again.", 409);
  if ((web || qr) && row.tracking_hash !== ticket.tracking_hash) return fail("Already submitted", 409);
  const { data: items } = await db.from("order_items").select("*").eq("order_id", row.id);
  const order = mapOrder({ ...row, order_items: items });
  const res = NextResponse.json(order);
  if (web || qr || kiosk) res.cookies.set("rk_order_" + order.id, secret, cookieOptions);
  return res;
}

export async function PATCH() {
  return Response.json({ error: "Online payment links are unavailable." }, { status: 410 });
}
