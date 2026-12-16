import { spawn } from "node:child_process";
import { createServer as httpServer } from "node:http";
import { createServer as httpsServer } from "node:https";
import { DatabaseSync } from "node:sqlite";
import { scryptSync, randomBytes, randomUUID, timingSafeEqual, createHash } from "node:crypto";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
export function startCounter(config) {
  const folder = config.directory;
  mkdirSync(folder, { recursive: true });
  const db = new DatabaseSync(resolve(folder, "restaurant.sqlite"));
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT); CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,role TEXT,password TEXT,active INTEGER DEFAULT 1); CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user TEXT REFERENCES users,expires INTEGER); CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,body TEXT NOT NULL,synced INTEGER NOT NULL DEFAULT 0);",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS print_jobs(id TEXT PRIMARY KEY,order_id TEXT,state TEXT,created_at INTEGER)",
  );
  const get = (k) => {
    const r = db.prepare("SELECT value FROM settings WHERE key=?").get(k);
    return r ? JSON.parse(r.value) : null;
  };
  const put = (k, v) =>
    db
      .prepare("INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
      .run(k, JSON.stringify(v));
  function writeTicket(catalog, write) {
    db.exec("BEGIN IMMEDIATE");
    try {
      write();
      put("catalog",catalog);
      db.exec("COMMIT");
    } catch(error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  const hash = (p) => {
    const salt = randomBytes(24).toString("hex");
    return salt + "." + scryptSync(p, salt, 64).toString("hex");
  };
  const verify = (p, h) => {
    const [salt, stored] = h.split(".");
    return timingSafeEqual(scryptSync(p, salt, 64), Buffer.from(stored, "hex"));
  };
  const digest = (s) => createHash("sha256").update(s).digest("hex");
  const existing = get("outlet");
  if (existing && existing !== config.outlet)
    throw Error("The local database belongs to a different restaurant");
  if (!existing) {
    if (!config.password || config.password.length < 12)
      throw Error("Set a 12+ character LOCAL_MANAGER_PASSWORD for first setup");
    put("outlet", config.outlet);
    db.prepare("INSERT INTO users(id,name,role,password) VALUES('manager','Manager','owner',?)").run(
      hash(config.password),
    );
  }
  const permitted = (req) => {
    const host = req.headers.host || "";
    return !req.headers.origin || req.headers.origin === (config.tls ? "https://" : "http://") + host;
  };
  const limits = new Map();
  const server = config.tls ? httpsServer(config.tls, handler) : httpServer(handler);
  async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'",
    );
    const reply = (status, data) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    try {
      if (!permitted(req)) return reply(403, { error: "Invalid origin" });
      const url = new URL(req.url, "http://counter");
      if (req.method === "GET" && url.pathname === "/") {
        res.setHeader("Content-Type", "text/html");
        res.end(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "index.html")));
        return;
      }
      if (req.method !== "POST" && req.method !== "GET") return reply(405, { error: "Unsupported method" });
      let body = {};
      if (req.method === "POST") {
        if (!req.headers["content-type"]?.startsWith("application/json"))
          return reply(415, { error: "JSON required" });
        let raw = "";
        for await (const part of req) {
          raw += part;
          if (Buffer.byteLength(raw) > 2_000_000) return reply(413, { error: "Request too large" });
        }
        body = JSON.parse(raw);
      }
      if (url.pathname === "/login" && req.method === "POST") {
        const key = req.socket.remoteAddress,
          now = Date.now(),
          limit = limits.get(key);
        if (limit && limit.until > now && limit.n >= 10)
          return reply(429, { error: "Try again in ten minutes" });
        limits.set(key, {
          n: limit?.until > now ? limit.n + 1 : 1,
          until: limit?.until > now ? limit.until : now + 600000,
        });
        const user = db.prepare("SELECT * FROM users WHERE id=? AND active=1").get(String(body.id));
        if (!user || !verify(String(body.password), user.password))
          return reply(401, { error: "Sign-in unsuccessful" });
        const session = randomBytes(32).toString("hex");
        db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
          digest(session),
          user.id,
          Date.now() + 12 * 3600000,
        );
        res.setHeader(
          "Set-Cookie",
          "counter_session=" +
            session +
            "; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200" +
            (config.tls ? "; Secure" : ""),
        );
        return reply(200, { ok: true });
      }
      const secret = req.headers.cookie?.match(/(?:^|;\s*)counter_session=([a-f0-9]+)/)?.[1];
      const user =
        secret &&
        db
          .prepare(
            "SELECT u.* FROM users u JOIN sessions s ON s.user=u.id WHERE s.hash=? AND s.expires>? AND u.active=1",
          )
          .get(digest(secret), Date.now());
      if (!user) return reply(401, { error: "Sign in to this restaurant counter" });
      const owner = user.role === "owner";
      const catalog = get("catalog") || {
        menuItems: [],
        tables: [],
        outlet: { id: config.outlet, gstRate: 5 },
      };
      const tickets = () =>
        db
          .prepare("SELECT body,synced FROM tickets ORDER BY rowid DESC")
          .all()
          .map((r) => ({ ...JSON.parse(r.body), synced: !!r.synced }));
      if (url.pathname === "/state" && req.method === "GET")
        return reply(200, {
          user: { id: user.id, name: user.name, role: user.role },
          catalog,
          orders: tickets().map((t) =>
            user.role === "chef"
              ? {
                  id: t.id,
                  orderNumber: t.orderNumber,
                  status: t.status,
                  kotStatus: t.kotStatus,
                  items: t.items,
                  tableId: t.tableId,
                }
              : t,
          ),
        });
      if (req.method !== "POST") return reply(404, { error: "Unknown route" });
      if (url.pathname === "/logout") {
        db.prepare("DELETE FROM sessions WHERE hash=?").run(digest(secret));
        return reply(200, { ok: true });
      }
      if (url.pathname === "/catalog") {
        if (!owner) return reply(403, { error: "Manager access required" });
        if (
          body.outlet?.id !== config.outlet ||
          !Array.isArray(body.menuItems) ||
          !Array.isArray(body.tables)
        )
          throw Error("Import a catalog for the assigned outlet");
        if (
          body.menuItems.some(
            (i) => !i.id || !Number.isFinite(i.price) || i.price < 0 || i.outletId !== config.outlet ||
              (i.stockQuantity != null && (!Number.isSafeInteger(i.stockQuantity) || i.stockQuantity < 0)),
          )
        )
          throw Error("Invalid dish or price");
        if (body.tables.some((t) => !t.id || t.outletId !== config.outlet)) throw Error("Invalid table");
        if (body.menuItems.some(i=>i.stockQuantity!=null)) {
          const pending = tickets().filter(t=>!t.synced && t.status!=="cancelled");
          for (const ticket of pending) for (const line of ticket.items) {
            const item = body.menuItems.find(i=>i.id===line.menuItemId);
            if (item?.stockQuantity!=null) {
              if (item.stockQuantity<line.quantity) throw Error("Reconcile pending orders before replacing the catalog");
              item.stockQuantity-=line.quantity;
            }
          }
        }
        put("catalog", body);
        return reply(200, { ok: true });
      }
      if (url.pathname === "/users") {
        if (!owner) throw Error("Manager access required");
        if (
          !/^[a-zA-Z0-9-]{1,40}$/.test(body.id) ||
          !["cashier", "captain", "chef"].includes(body.role) ||
          String(body.password).length < 12
        )
          throw Error("Use a staff ID, role and 12+ character password");
        db.prepare(
          "INSERT INTO users(id,name,role,password) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=excluded.role,password=excluded.password,active=1",
        ).run(body.id, String(body.name).slice(0, 100), body.role, hash(String(body.password)));
        return reply(200, { ok: true });
      }
      if (url.pathname === "/disable") {
        if (!owner || body.id === "manager") throw Error("Manager access required");
        db.prepare("UPDATE users SET active=0 WHERE id=?").run(String(body.id));
        return reply(200, { ok: true });
      }
      if (url.pathname === "/order") {
        if (!["owner", "cashier", "captain"].includes(user.role)) throw Error("Ordering access required");
        if (
          !Array.isArray(body.items) ||
          !body.items.length ||
          body.items.length > 100 ||
          !["dine-in", "takeaway"].includes(body.type) ||
          !/^[-a-f0-9]{36}$/.test(body.requestId)
        )
          throw Error("Check order details");
        const prior = db.prepare("SELECT body FROM tickets WHERE id=?").get(body.requestId);
        if (prior) return reply(200, JSON.parse(prior.body));
        if (body.type === "dine-in" && !catalog.tables.some((t) => t.id === body.tableId))
          throw Error("Choose a table");
        if (
          body.tableId &&
          tickets().some(
            (t) => t.tableId === body.tableId && t.paymentStatus === "pending" && t.status !== "cancelled",
          )
        )
          throw Error("This table already has an open bill");
        const items = body.items.map((i) => {
          const m = catalog.menuItems.find((m) => m.id === i.menuItemId && m.available);
          if (!m || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 100)
            throw Error("Check dish availability and quantity");
          if (m.stockQuantity != null) {
            if (m.stockQuantity < i.quantity) throw Error("Insufficient portions for " + m.name);
            m.stockQuantity -= i.quantity;
          }
          return {
            id: randomUUID(),
            menuItemId: m.id,
            name: m.name,
            price: m.price,
            quantity: i.quantity,
            vegType: m.vegType,
            station: m.station,
          };
        });
        const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0),
          tax = Math.round((subtotal * Number(catalog.outlet.gstRate ?? 5)) / 2) / 100;
        const packagingCharge = body.type === "dine-in" ? 0 : 20;
        const ticket = {
          id: body.requestId,
          outletId: config.outlet,
          type: body.type,
          channel: "POS",
          tableId: body.type === "dine-in" ? body.tableId : undefined,
          tableNumber: catalog.tables.find((t) => t.id === body.tableId)?.number,
          items,
          subtotal,
          discountAmount: 0,
          cgst: tax,
          sgst: tax,
          packagingCharge,
          total: Math.round(subtotal + tax * 2 + packagingCharge),
          status: "new",
          kotStatus: "pending",
          paymentMode: "Unpaid",
          paymentStatus: "pending",
          createdAt: Date.now(),
          orderNumber: "LOCAL-" + body.requestId.slice(0, 8),
          tokenNumber: db.prepare("SELECT count(*) n FROM tickets").get().n + 1,
        };
        writeTicket(catalog, () => db.prepare("INSERT INTO tickets(id,body) VALUES(?,?)").run(ticket.id, JSON.stringify(ticket)));
        return reply(200, ticket);
      }
      if (url.pathname === "/status") {
        const row = db.prepare("SELECT body,synced FROM tickets WHERE id=?").get(String(body.id));
        if (!row) throw Error("Unknown order");
        if (row.synced) throw Error("Manage this bill in the cloud after synchronization");
        const ticket = JSON.parse(row.body);
        if (body.action === "settle") {
          if (
            !["owner", "cashier"].includes(user.role) ||
            !["Cash", "Card", "UPI"].includes(body.mode) ||
            ticket.paymentStatus === "paid" ||
            ticket.status === "cancelled"
          )
            throw Error("Check settlement access and bill status");
          ticket.paymentMode = body.mode;
          ticket.paymentStatus = "paid";
          if (ticket.type === "dine-in") ticket.status = "completed";
        } else if (body.action === "cancel") {
          if (!owner || ticket.paymentStatus === "paid" || ticket.status === "cancelled")
            throw Error("Manager access is required to cancel an unpaid bill");
          for (const line of ticket.items) {
            const dish = catalog.menuItems.find(m=>m.id===line.menuItemId);
            if (dish?.stockQuantity != null) dish.stockQuantity += line.quantity;
          }
          ticket.status = "cancelled";
          ticket.kotStatus = "bumped";
        } else {
          const steps = { pending: "preparing", preparing: "ready", ready: "bumped" };
          if (
            !["owner", "chef"].includes(user.role) ||
            ticket.status === "cancelled" ||
            steps[ticket.kotStatus] !== body.kotStatus
          )
            throw Error("Check the kitchen status");
          ticket.kotStatus = body.kotStatus;
          ticket.status =
            body.kotStatus === "bumped"
              ? ticket.paymentStatus === "paid"
                ? "completed"
                : "served"
              : body.kotStatus;
        }
        writeTicket(catalog, () => db.prepare("UPDATE tickets SET body=? WHERE id=?").run(JSON.stringify(ticket), ticket.id));
        return reply(200, ticket);
      }
      if (url.pathname === "/print") {
        if (!["owner", "cashier"].includes(user.role)) throw Error("Printing access required");
        if (!config.printer || process.platform !== "win32")
          throw Error("Configure the Windows printer queue on the counter PC");
        if (!/^[-a-f0-9]{36}$/.test(body.requestId)) throw Error("Invalid print request");
        const prior = db.prepare("SELECT state FROM print_jobs WHERE id=?").get(body.requestId);
        if (prior) return reply(200, { state: prior.state });
        const row = db.prepare("SELECT body FROM tickets WHERE id=?").get(String(body.id));
        if (!row) throw Error("Unknown order");
        const t = JSON.parse(row.body),
          clean = (s) =>
            String(s ?? "")
              .replace(/[\x00-\x1f\x7f]/g, " ")
              .slice(0, 100);
        const text = [
          clean(catalog.outlet.brandName || "Restaurant"),
          "LOCAL RECEIPT",
          clean(t.orderNumber),
          new Date(t.createdAt).toLocaleString("en-IN"),
          ...t.items.map((i) => clean(i.name) + " x" + i.quantity + " INR " + i.price * i.quantity),
          "GST INR " + (t.cgst + t.sgst),
          "Packaging INR " + t.packagingCharge,
          "TOTAL INR " + t.total,
          clean(t.paymentMode) + " / " + clean(t.paymentStatus),
          "Awaiting cloud reconciliation",
          "",
        ].join("\n");
        db.prepare("INSERT INTO print_jobs VALUES(?,?,?,?)").run(
          body.requestId,
          t.id,
          "submitted",
          Date.now(),
        );
        const job = spawn(
          "powershell.exe",
          ["-NoProfile", "-NonInteractive", "-Command", "$input | Out-Printer -Name $env:LOCAL_PRINTER_NAME"],
          {
            env: { ...process.env, LOCAL_PRINTER_NAME: config.printer },
            stdio: ["pipe", "ignore", "pipe"],
            windowsHide: true,
          },
        );
        let error = "";
        job.stderr.on("data", (d) => {
          error += d.toString();
        });
        const ok = await new Promise((resolve) => {
          const timer = setTimeout(() => {
            job.kill();
            resolve(false);
          }, 15000);
          job.on("error", () => {
            clearTimeout(timer);
            resolve(false);
          });
          job.on("close", (code) => {
            clearTimeout(timer);
            resolve(code === 0 && !error);
          });
          job.stdin.on("error", () => {});
          job.stdin.end(text);
        });
        db.prepare("UPDATE print_jobs SET state=? WHERE id=?").run(
          ok ? "spooled" : "check-printer",
          body.requestId,
        );
        return reply(ok ? 200 : 409, {
          state: ok ? "spooled" : "check-printer",
          ...(ok ? {} : { error: "Check the printer and spool queue before manually reprinting." }),
        });
      }
      if (url.pathname === "/export") {
        if (!owner) throw Error("Manager access required");
        return reply(
          200,
          tickets().filter((t) => !t.synced && t.paymentStatus === "paid" && t.kotStatus === "bumped"),
        );
      }
      if (url.pathname === "/ack") {
        if (!owner) throw Error("Manager access required");
        // Cloud receipt IDs are retained so the operator can reconcile each uploaded bill.
        const receipt = body.receipt;
        const local = db.prepare("SELECT body FROM tickets WHERE id=?").get(String(body.id));
        if (
          !local ||
          receipt?.outletId !== config.outlet ||
          !receipt?.id ||
          receipt?.paymentStatus !== "paid" ||
          receipt.total !== JSON.parse(local.body).total
        )
          throw Error("Check the cloud receipt before acknowledging");
        const ticket = JSON.parse(local.body);
        ticket.cloudId = receipt.id;
        db.prepare("UPDATE tickets SET synced=1,body=? WHERE id=?").run(JSON.stringify(ticket), body.id);
        return reply(200, { ok: true });
      }
      return reply(404, { error: "Unknown route" });
    } catch (e) {
      reply(400, { error: e.message || "Request failed" });
    }
  }
  server.listen(config.port ?? 4780, config.host ?? "127.0.0.1");
  return {
    server,
    close: () =>
      new Promise((done) =>
        server.close(() => {
          db.close();
          done();
        }),
      ),
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outlet = process.env.LOCAL_OUTLET_ID;
  if (!outlet) throw Error("Set LOCAL_OUTLET_ID");
  const pfx = process.env.LOCAL_TLS_PFX;
  const config = {
    outlet,
    printer: process.env.LOCAL_PRINTER_NAME,
    password: process.env.LOCAL_MANAGER_PASSWORD,
    directory: process.env.LOCAL_DATA_DIR || resolve(".restaurant-local"),
    host: pfx ? "0.0.0.0" : "127.0.0.1",
    port: Number(process.env.LOCAL_PORT || 4780),
    tls: pfx ? { pfx: readFileSync(pfx), passphrase: process.env.LOCAL_TLS_PASSWORD } : undefined,
  };
  startCounter(config);
  console.log(
    "Restaurant counter is running on port " +
      config.port +
      (pfx ? " with HTTPS" : " for this computer only"),
  );
}
