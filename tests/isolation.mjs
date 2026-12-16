import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const run = async (sql) => {
  try {
    return await db.exec(sql);
  } catch (e) {
    console.error(e.message, e.position, sql.slice(Math.max(0, e.position - 115), +e.position + 110));
    process.exit(1);
  }
};
await run(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;create table auth.mfa_factors(user_id uuid,status text);create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
grant usage on schema auth to authenticated,anon;`);
const sql = readFileSync("supabase/schema.sql", "utf8");
await run(sql);
await run(sql);
await run(readFileSync("supabase/migrations/20261215_restaurant_operations.sql","utf8"));
await run(readFileSync("supabase/migrations/20261215_restaurant_operations.sql","utf8"));
await run(readFileSync("supabase/migrations/20261215_customer_records_only.sql","utf8"));
await run(readFileSync("supabase/migrations/20261215_customer_records_only.sql","utf8"));
// Exercise the storage policy branch using a minimal Supabase Storage schema.
await run(`create schema storage;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(bucket_id text,name text);
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated;
  grant insert on storage.objects to authenticated;`);
const hierarchy = readFileSync("supabase/migrations/20261216_menu_hierarchy.sql", "utf8");
await run(hierarchy);
await run(hierarchy);
const menuStock = readFileSync("supabase/migrations/20261216_menu_stock.sql", "utf8");
await run(menuStock);
await run(menuStock);
const workspace = readFileSync("supabase/migrations/20261217_owner_workspace.sql", "utf8");
await run(workspace);
await run(workspace);
for (const file of ["20261216_admin_cms_subadmins","20261216_contact_enquiries","20261218_admin_readiness"]) {
  const migration=readFileSync("supabase/migrations/"+file+".sql","utf8");
  await run(migration);
  await run(migration);
}
await run(readFileSync("supabase/seed.sql", "utf8"));
const uid = "00000000-0000-0000-0000-000000000001";
const rows = async (s) => (await db.query(s)).rows;
const denied = async (s) => assert.rejects(db.query(s), /permission denied|Protected|row-level security/);
await run(`insert into auth.users values ('${uid}'); insert into user_profiles(id,email,full_name,role,outlet_id) values ('${uid}','test@example.org','Owner','owner','bo-1');
set role anon;`);
for (const t of [
  "brand_outlets",
  "customers",
  "orders",
  "order_items",
  "table_reservations",
  "storefront_accounts",
  "demo_leads",
])
  await denied("select * from " + t);
await run(`reset role; set app.uid='${uid}'; set role authenticated;`);
assert.deepEqual(await rows("select id from brand_outlets"), [{ id: "bo-1" }]);
await denied("update brand_outlets set plan='Core POS'");
await denied("update brand_outlets set status='active',subscription_ends_at=now()+interval '1 year'");
await denied("select record_renewal('bo-1','abcde',1,'annual')");
await denied("select * from storefront_accounts");
await denied("insert into dining_tables(outlet_id,table_number) values ('bo-2','T2')");
assert.deepEqual(await rows("select * from menu_items where outlet_id='bo-2'"), []);
await run(`reset role;
  insert into menu_categories(id,name,outlet_id) values ('foreign-cat','Drinks','bo-2');
  set role authenticated;
  insert into menu_categories(id,name,outlet_id) values ('local-cat','Drinks','bo-1');
  insert into menu_categories(id,name,outlet_id,parent_id) values ('juice','Juices','bo-1','local-cat');
  insert into menu_items(id,name,outlet_id,category_id,subcategory_id,price)
    values ('sample-juice','Orange','bo-1','local-cat','juice',95.50);
  insert into storage.objects values ('menu-photos','bo-1/orange.png');`);
assert.deepEqual(await rows("select id from menu_categories where id='foreign-cat'"), []);
assert.deepEqual(await rows("select subcategory_id from menu_items where id='sample-juice'"), [{subcategory_id:'juice'}]);
await denied("insert into storage.objects values ('menu-photos','bo-2/test.png')");
await denied("insert into menu_categories(id,name,outlet_id) values ('bad','Test','bo-2')");
await assert.rejects(db.query("insert into menu_categories(id,name,outlet_id) values ('dup',' drinks ','bo-1')"), /duplicate key/);
for (const parent of ['foreign-cat','juice']) {
  await assert.rejects(db.query(`insert into menu_categories(id,name,outlet_id,parent_id) values ('bad','Test','bo-1','${parent}')`), /Invalid parent/);
}
await assert.rejects(db.query("update menu_items set category_id='cat-mains' where id='sample-juice'"), /Invalid dish subcategory/);
await assert.rejects(db.query("update menu_items set category_id='foreign-cat',subcategory_id=null where id='sample-juice'"), /Invalid dish category/);
await run("update menu_items set category_id='cat-mains',subcategory_id=null where id='sample-juice';delete from menu_items where id='sample-juice'");
await denied(`update brand_outlets set website_config='{"template":"royal-dine"}'`);
await denied(`update brand_outlets set website_config='{"logoUrl":"https://bad.example/test.png"}'`);
await denied("update brand_outlets set theme='amber'");
await run(`insert into support_tickets(id,outlet_id,outlet_name,subject,category,messages)
 values ('brand-test','bo-1','Test','Update website','Website theme and logo','[{"text":"New design and logo"}]')`);
const applyBrand = "select apply_brand_request('brand-test','minimal-cafe','https://example.org/logo.png')";
await assert.rejects(db.query(applyBrand),/Super admin required/);
await run("reset role;update user_profiles set role='super_admin';set role authenticated");
await run(applyBrand);
await assert.rejects(db.query(applyBrand),/no rows/);
await run("reset role;update user_profiles set role='owner';set role authenticated;update brand_outlets set website_config='{\"published\":true}'");
const brand = (await rows("select website_config from brand_outlets"))[0].website_config;
assert.equal(brand.template,"minimal-cafe");
assert.equal(brand.logoUrl,"https://example.org/logo.png");
await run("reset role; update user_profiles set role='staff',staff_role='Cashier';set role authenticated");
await denied("insert into menu_categories(id,name,outlet_id) values ('staff-cat','Test','bo-1')");
await denied("insert into storage.objects values ('menu-photos','bo-1/staff.png')");
assert.deepEqual(await rows("select id from menu_categories where id='juice'"), [{id:'juice'}]);
assert.deepEqual(await rows("update brand_outlets set theme='amber' returning *"), []);
assert.deepEqual(await rows("select * from staff_members"), []);
await run(
  "reset role;update brand_outlets set subscription_ends_at=now()-interval '1 day' where id='bo-1';set role authenticated",
);
assert.deepEqual(await rows("select * from orders"), []);
await run(
  "reset role;select record_renewal('bo-1','test123',1180000,'annual');select record_renewal('bo-1','test123',1180000,'annual')",
);
assert.equal((await rows("select * from billing_events")).length, 1);
const ticket = `select place_ticket('{"request_id":"${uid}","outlet_id":"bo-1","channel":"POS","order_type":"takeaway","status":"new","subtotal":100,"total":105,"discount_amount":0,"cgst":2.5,"sgst":2.5,"packaging_charge":0,"payment_mode":"Cash","payment_status":"paid"}','[{"name":"Test","price":100,"quantity":1,"veg_type":"veg","station":"Main Kitchen"}]')`;
await run(ticket + ";" + ticket);
assert.equal((await rows("select * from order_items where name='Test'")).length, 1);
const owner = "00000000-0000-0000-0000-000000000042";
await run(
  `insert into auth.users values ('${owner}');insert into demo_leads(id,name,email,restaurant_name,phone,city,outlet_count,outlet_type) values ('lead-1','A','new@example.org','New restaurant','9999999999','Bengaluru','Growth Suite · 1 · monthly','Café');select activate_restaurant('lead-1','${owner}','Growth Suite',18000,array['KDS'],'sample-test');set app.uid='${owner}';set role authenticated`,
);
assert.equal((await rows("select billing_cycle from brand_outlets"))[0].billing_cycle, "monthly");
assert.equal((await rows("select * from dining_tables")).length, 4);
assert.equal((await rows("select * from staff_members"))[0].role, "Owner");
assert.deepEqual(await rows("select * from orders"), []);
assert.deepEqual(await rows("select * from order_items"), []);
const [{ id: outlet }] = await rows("select id from brand_outlets");
await assert.rejects(
  db.query("insert into dining_tables(outlet_id,table_number) select id,'T-01' from brand_outlets"),
  /already exists/,
);
const staffId = "00000000-0000-0000-0000-000000000077";
await run(
  "reset role;insert into auth.users values ('" +
    staffId +
    "');insert into user_profiles(id,email,full_name,role,staff_role,outlet_id) values ('" +
    staffId +
    "','staff@example.org','Staff','staff','Cashier','" +
    outlet +
    "');insert into staff_members(id,outlet_id,name,role) values ('" +
    staffId +
    "','" +
    outlet +
    "','Staff','Cashier');set role authenticated;update staff_members set active=false where id='" +
    staffId +
    "';reset role",
);
assert.equal((await rows("select active from user_profiles where id='" + staffId + "'"))[0].active, false);
await run("update user_profiles set active=true where id='" + staffId + "';set role authenticated");
assert.equal((await rows("select active from staff_members where id='" + staffId + "'"))[0].active, true);
const [table1, table2] = await rows("select id from dining_tables order by id");
await run("reset role");
const line = [{ name: "Soup", price: 100, quantity: 1, veg_type: "veg", station: "Kitchen" }];
async function tableOrder(table) {
  const payload = {
    outlet_id: outlet,
    request_id: crypto.randomUUID(),
    table_id: table.id,
    customer_phone: "9999999999",
    customer_name: "Guest",
    order_type: "dine-in",
    channel: "Captain",
    payment_status: "pending",
    payment_mode: "Unpaid",
    subtotal: 100,
    total: 105,
    cgst: 2.5,
    sgst: 2.5,
    discount_amount: 0,
    packaging_charge: 0,
    status: "new",
  };
  return (
    await db.query("select id from place_ticket($1,$2)", [JSON.stringify(payload), JSON.stringify(line)])
  ).rows[0].id;
}
const first = await tableOrder(table1),
  second = await tableOrder(table2);
await run("set role authenticated");
await assert.rejects(
  db.query("delete from dining_tables where id='" + table1.id + "'"),
  /Finish the open table/,
);
await assert.rejects(
  db.query("update dining_tables set seats=10 where id='" + table1.id + "'"),
  /Finish the open table/,
);
await run(
  "reset role; update user_profiles set role='staff',staff_role='Head Chef' where id='" +
    owner +
    "';set role authenticated",
);
await run("update orders set kot_status='bumped',status='out_for_delivery' where id='" + first + "'");
await run(
  "reset role;update user_profiles set role='owner',staff_role=null where id='" +
    owner +
    "';update orders set status='new',kot_status='pending' where id='" +
    first +
    "'",
);
const append = `select change_bill('${outlet}','${first}',100,'${JSON.stringify(line)}',null)`;
await run(append);
await assert.rejects(db.query(append), /no rows/);
await run(`select change_bill('${outlet}','${first}',200,'[]','${second}');set role authenticated`);
assert.equal((await rows(`select total from orders where id='${first}'`))[0].total, "315.00");
assert.equal((await rows(`select count(*)::int n from order_items where order_id='${first}'`))[0].n, 3);
await denied("update orders set total=0");
await denied("update order_items set price=0");
await denied(append);
assert.equal((await rows("select * from customers")).length, 0);
await run(
  "reset role;update user_profiles set role='staff', staff_role='Display' where id='" +
    owner +
    "';set role authenticated",
);
assert.deepEqual(await rows("select * from orders"), []);
const screen = await rows("select * from display_queue()");
assert.equal(screen.length, 1);
assert.equal("customer_phone" in screen, false);
await run(
  "reset role;update user_profiles set role='owner', staff_role=null where id='" +
    owner +
    "';set role authenticated",
);
await assert.rejects(db.query(`select settle_ticket('${first}','Cash',400,300)`), /Invalid discount/);
const settle = `select settle_ticket('${first}','Cash',0,300)`;
await assert.rejects(db.query(settle.replace(",300)", ",100)")), /no rows/);
await run(settle);
await assert.rejects(db.query(settle), /no rows/);
assert.deepEqual(await rows("select visits,total_spent,loyalty_points from customers"), [
  { visits: 1, total_spent: "315.00", loyalty_points: 0 },
]);
assert.equal((await rows("select * from dining_tables where active_order_id is not null")).length, 0);

// Refund retries, over-refunds, cash closing, procurement and recipe rollback.
const idFirst = first;
const refundSQL = "select record_refund('" + first + "',15,'Cash','refund-local','Returned item')";
await run(refundSQL + ";" + refundSQL);
assert.equal((await rows("select count(*)::int n from order_refunds"))[0].n, 1);
await assert.rejects(
  db.query("select record_refund('" + first + "',999,'Cash','refund-over','Invalid')"),
  /remaining balance/,
);
await run("select close_business_day((now() at time zone 'Asia/Kolkata')::date,300,'Test closing')");
assert.equal(Number((await rows("select variance from day_closings"))[0].variance), 0);
await assert.rejects(
  db.query("select close_business_day((now() at time zone 'Asia/Kolkata')::date,300,'Duplicate')"),
  /unique constraint/,
);
await run(
  "insert into suppliers(outlet_id,name) values ('" +
    outlet +
    "','Local supplier');insert into inventory_items(id,outlet_id,name,category,unit,current_stock) values ('ingredient-local','" +
    outlet +
    "','Flour','Ingredients','kg',0)",
);
await run("select adjust_ingredient('ingredient-local',2,null);select adjust_ingredient('ingredient-local',-2,'Spillage')");
assert.equal(Number((await rows("select quantity from wastage_logs where item_name='Flour'"))[0].quantity),2);
await assert.rejects(db.query("select adjust_ingredient('ingredient-local',-1,'Too much')"));
const supplier = (await rows("select id from suppliers"))[0].id;
const received =
  "select receive_purchase('" +
  supplier +
  '\',\'INV-LOCAL\',\'[{"item":"ingredient-local","quantity":10,"cost":20}]\',true)';
await run(received + ";" + received);
assert.equal(Number((await rows("select current_stock from inventory_items"))[0].current_stock), 10);
const dish = (await rows("select id from menu_items"))[0].id;
await run(
  "insert into menu_recipes values ('" + outlet + "','" + dish + "','ingredient-local',2);reset role",
);
await run(`update menu_items set available=true,stock_quantity=3 where id='${dish}'`);
const recipeTicket = {
  outlet_id: outlet,
  request_id: crypto.randomUUID(),
  channel: "Kiosk",
  order_type: "takeaway",
  subtotal: 100,
  total: 105,
  discount_amount: 0,
  cgst: 2.5,
  sgst: 2.5,
  packaging_charge: 0,
  payment_status: "pending",
  payment_mode: "Unpaid",
  status: "new",
};
const lines = [
  { menu_item_id: dish, name: "Dish", price: 100, quantity: 1, veg_type: "veg", station: "Kitchen" },
];
const [created] = (
  await db.query("select id from place_ticket($1,$2)", [JSON.stringify(recipeTicket), JSON.stringify(lines)])
).rows;
assert.equal(
  Number(
    (await rows("select current_stock from inventory_items where id='ingredient-local'"))[0].current_stock,
  ),
  8,
);
await run("set role authenticated");
await assert.rejects(
  db.query(
    "select settle_split('" +
      created.id +
      '\',100,0,\'[{"mode":"Cash","amount":50},{"mode":"UPI","amount":50}]\')',
  ),
  /must match/,
);
await run(
  "select settle_split('" +
    created.id +
    '\',100,0,\'[{"mode":"Cash","amount":50},{"mode":"UPI","amount":55}]\')',
);
assert.equal(
  (await rows("select count(*)::int n from order_tenders where order_id='" + created.id + "'"))[0].n,
  2,
);
await assert.rejects(
  db.query("update orders set status='cancelled' where id='" + created.id + "'"),
  /refund recording/,
);

await run(
  "reset role;insert into staff_members(id,outlet_id,name,role,auth_user_id) values ('legacy-captain','" +
    outlet +
    "','Legacy staff','Cashier','" +
    staffId +
    "');set role authenticated;update staff_members set active=false where id='legacy-captain';reset role",
);
assert.equal((await rows("select active from user_profiles where id='" + staffId + "'"))[0].active, false);
await run("set role authenticated");

await run("reset role");
const beforeStock = Number(
  (await rows("select current_stock from inventory_items where id='ingredient-local'"))[0].current_stock,
);
const portions = async () => (await rows(`select stock_quantity from menu_items where id='${dish}'`))[0].stock_quantity;
assert.equal(await portions(),2);
await db.query("select id from place_ticket($1,$2)",[JSON.stringify(recipeTicket),JSON.stringify(lines)]);
assert.equal(await portions(),2);
const cancelTicket = { ...recipeTicket, request_id: crypto.randomUUID() };
const [cancelled] = (
  await db.query("select id from place_ticket($1,$2)", [JSON.stringify(cancelTicket), JSON.stringify(lines)])
).rows;
assert.equal(await portions(),1);
await run("set role authenticated;update orders set status='cancelled' where id='" + cancelled.id + "'");
assert.equal(
  Number(
    (await rows("select current_stock from inventory_items where id='ingredient-local'"))[0].current_stock,
  ),
  beforeStock,
);
await run("reset role");
assert.equal(await portions(),2);
const orderPortions = (quantity) => db.query("select id from place_ticket($1,$2)", [
  JSON.stringify({...recipeTicket,request_id:crypto.randomUUID()}),
  JSON.stringify([{...lines[0],quantity}])
]);
await assert.rejects(orderPortions(3), /Insufficient menu stock/);
assert.equal(await portions(),2);
await run(`update menu_items set available=false where id='${dish}'`);
await assert.rejects(orderPortions(1), /Dish disabled/);
await run(`update menu_items set available=true,stock_quantity=0 where id='${dish}'`);
await assert.rejects(orderPortions(1), /Insufficient menu stock/);
await run(`update menu_items set stock_quantity=1000 where id='${dish}'`);
await assert.rejects(
  db.query("select id from place_ticket($1,$2)", [
    JSON.stringify({ ...recipeTicket, request_id: crypto.randomUUID() }),
    JSON.stringify([{ ...lines[0], quantity: 999 }]),
  ]),
  /Insufficient ingredient stock/,
);
assert.equal(await portions(),1000);
assert.equal(
  Number(
    (await rows("select current_stock from inventory_items where id='ingredient-local'"))[0].current_stock,
  ),
  beforeStock,
);
await run("set role authenticated");
const tomorrow = new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10);
const booking =
  "insert into table_reservations(outlet_id,guest_name,guest_phone,party_size,reservation_date,time_slot,seating_preference) values ('" +
  outlet +
  "','Guest','9999999999',4,'" +
  tomorrow +
  "','8:00 PM','Any')";
await run(booking);
await assert.rejects(db.query("delete from dining_tables where id in (select assigned_table_id from table_reservations)"),/reservation/);
await run(
  "update dining_tables set seats=1 where id<>(select assigned_table_id from table_reservations limit 1)",
);
await assert.rejects(db.query(booking), /No table available/);
await run("reset role");
assert.equal((await rows("select consume_limit('test',1,60) ok"))[0].ok, true);
assert.equal((await rows("select consume_limit('test',1,60) ok"))[0].ok, false);
await run(`insert into auth.mfa_factors values ('${owner}','verified');set role authenticated`);
assert.deepEqual(await rows("select * from brand_outlets"), []);
await run("reset role;insert into coupons(outlet_id,code,discount_type,value,min_order,max_uses) values ('bo-1','FLAT15','flat',15,0,1)");
const couponTicket=()=>ticket.replace(uid,crypto.randomUUID()).replace('"discount_amount":0','"discount_label":"coupon:FLAT15","discount_amount":15');
await run(couponTicket());
await assert.rejects(db.query(couponTicket()),/Coupon limit/);
const delegate=crypto.randomUUID();
await run(`reset role; insert into auth.users values ('${delegate}');
insert into user_profiles(id,email,full_name,role,admin_permissions) values ('${delegate}','agent@example.org','Agent','sub_admin','["tickets"]');
insert into demo_leads(id,name,email,restaurant_name,phone,city,outlet_type,outlet_count) values
('paid-a','Owner','paid@example.org','Tea','1234567890','City','Cafe','Core POS'),
('paid-b','Owner','paid@example.org','Tea','1234567890','City','Cafe','Core POS');
set app.uid='${delegate}'; set role authenticated;`);
assert.deepEqual(await rows("select * from brand_outlets"),[]);
assert.deepEqual(await rows("select * from demo_leads"),[]);
assert.deepEqual(await rows("select * from billing_events"),[]);
assert.equal((await rows("select delegated('tickets') ok"))[0].ok,true);
assert.equal((await rows("select delegated('sales') ok"))[0].ok,false);
await denied("select change_outlet_access('bo-1','trial','suspended','Agent')");
await run("reset role");
const buyer=crypto.randomUUID();
await run(`insert into auth.users values ('${buyer}')`);
const paidSql=id=>`select status from activate_paid_restaurant('${id}','${buyer}','Core POS',1000,'{}','${id}','Main','manual:paid-123',118000,'annual')`;
assert.equal((await rows(paidSql("paid-a")))[0].status,"active");
await assert.rejects(db.query(paidSql("paid-b")));
assert.equal((await rows("select count(*)::int n from brand_outlets where slug='paid-b'"))[0].n,0);
assert.equal((await rows("select status from demo_leads where id='paid-b'"))[0].status,"New");
await assert.rejects(db.query("select save_outlet_branding('bo-1','{\"template\":\"royal-dine\"}','missing')"));
await db.close();
console.log(
  "PASS: schema upgrade, RLS, role boundaries, expired access, idempotent order and renewal, append, merge, settlement, table release, split tenders, refunds, closing, purchasing, recipes and reservations",
);
