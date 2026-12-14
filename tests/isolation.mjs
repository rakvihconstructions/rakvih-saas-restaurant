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
await run(
  "update brand_outlets set website_config='{\"template\":\"royal-dine\"}'; reset role; update user_profiles set role='staff',staff_role='Cashier';set role authenticated",
);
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
assert.deepEqual(await rows("select visits,total_spent from customers"), [
  { visits: 1, total_spent: "315.00" },
]);
assert.equal((await rows("select * from dining_tables where active_order_id is not null")).length, 0);
await run("reset role");
assert.equal((await rows("select consume_limit('test',1,60) ok"))[0].ok, true);
assert.equal((await rows("select consume_limit('test',1,60) ok"))[0].ok, false);
await run(`insert into auth.mfa_factors values ('${owner}','verified');set role authenticated`);
assert.deepEqual(await rows("select * from brand_outlets"), []);
await db.close();
console.log(
  "PASS: schema upgrade, RLS, role boundaries, expired access, idempotent order and renewal, append, merge, settlement and table release",
);
