require("dotenv").config();
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const { Pool } = require("pg");

const app = express();
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const TAX_RATE = Number(process.env.TAX_RATE || 0.08);

app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, "../client")));

async function addUser(name, phone, email, password, role) {
  const hash = await bcrypt.hash(password, 10);
  const result = await db.query(
    `INSERT INTO users (name, phone, email, password_hash, role)
     VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING name, phone, email, role`,
    [name, phone, email.toLowerCase(), hash, role]);
  return result.rows[0];
}

async function setup() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY, name TEXT, phone TEXT UNIQUE, email TEXT UNIQUE,
      password_hash TEXT, role TEXT
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, phone TEXT, total NUMERIC(10,2), data JSONB, created_at TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS redemptions (
      id SERIAL PRIMARY KEY, phone TEXT, reward_id TEXT, created_at TIMESTAMPTZ DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS products (position SERIAL, id TEXT PRIMARY KEY, data JSONB);
  `);
  await db.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS points INTEGER NOT NULL DEFAULT 0");
  const source = fs.readFileSync(path.join(__dirname, "../client/js/products.js"), "utf8");
  const list = vm.runInNewContext(source.match(/const products = (\[[\s\S]*?\]);/)[1]);
  for (const p of list) {
    await db.query("INSERT INTO products (id, data) VALUES ($1,$2) ON CONFLICT (id) DO NOTHING",
      [p.id, JSON.stringify({ ...p, available: true })]);
  }
  const { ADMIN_PASSWORD, STAFF_PASSWORD } = process.env;
  if (ADMIN_PASSWORD) await addUser("Admin", "0000000001", "admin@loyalcafe.com", ADMIN_PASSWORD, "management");
  if (STAFF_PASSWORD) await addUser("Staff", "0000000002", "staff@loyalcafe.com", STAFF_PASSWORD, "staff");
}

const getProducts = async () =>
  (await db.query("SELECT data FROM products ORDER BY position")).rows.map((r) => r.data);

app.get("/products", async (req, res) => res.json(await getProducts()));
app.get("/products-data.js", async (req, res) =>
  res.type("js").send(`window.CAFE_PRODUCTS = ${JSON.stringify(await getProducts())};`));

// ---------- Login ----------
const signIn = (req, res, user) => req.session.regenerate(() => {
  req.session.user = user;
  res.json(user);
});

app.post("/auth/register", async (req, res) => {
  const { name, phone, email, password } = req.body;
  const digits = String(phone || "").replace(/\D/g, "");
  if (!name || digits.length < 7 || !email || String(password || "").length < 8) {
    return res.status(400).json({ error: "Name, phone, email and a password of 8+ characters are required" });
  }
  const user = await addUser(name, digits, email, password, "customer");
  if (!user) return res.status(409).json({ error: "An account already uses that email or phone number." });
  res.json(user);
});

app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [String(email || "").toLowerCase()]);
  if (!rows[0] || !(await bcrypt.compare(String(password || ""), rows[0].password_hash))) {
    return res.status(401).json({ error: "Wrong email or password." });
  }
  const { name, phone, role } = rows[0];
  signIn(req, res, { name, phone, email: rows[0].email, role });
});

app.post("/auth/logout", (req, res) => req.session.destroy(() => res.json({ ok: true })));

const allow = (...roles) => (req, res, next) => {
  if (!req.session.user) return res.status(401).json({ error: "Please log in" });
  if (!roles.includes(req.session.user.role)) return res.status(403).json({ error: "Not allowed" });
  next();
};

// ---------- Orders: the server calculates price and points ----------
function unitPrice(p, options = {}) {
  let price = p.price;
  if (["Coffee", "Tea", "Other Drinks"].includes(p.category)) {
    price += { Medium: 0.3, Large: 0.6 }[options.size] || 0;
  } else if (p.id === "french-butter-croissant" && options.size === "Medium") price += 0.5;
  else if (p.category === "Cake" && options.portion === "Double") price *= 2;
  return Math.round(price * 100) / 100;
}

app.post("/orders", async (req, res) => {
  const o = req.body;
  if (!o.id || !o.customer?.phone || !Array.isArray(o.items) || !o.items.length) {
    return res.status(400).json({ error: "Invalid order" });
  }
  const catalog = new Map((await getProducts()).map((p) => [p.id, p]));
  const items = [];
  let subtotal = 0, points = 0;
  for (const item of o.items) {
    const p = catalog.get(item.productId);
    const quantity = Number(item.quantity);
    if (!p || !p.available || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return res.status(400).json({ error: "Invalid item" });
    }
    const price = unitPrice(p, item.options);
    items.push({ productId: p.id, name: p.name, quantity, options: item.options, unitPrice: price });
    subtotal += price * quantity;
    points += p.points * quantity;
  }
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;
  const order = { ...o, items, subtotal: Math.round(subtotal * 100) / 100, tax, total, points,
    status: "Pending", userEmail: req.session.user?.email || null };
  const saved = await db.query(
    "INSERT INTO orders VALUES ($1,$2,$3,$4,now()) ON CONFLICT (id) DO NOTHING",
    [o.id, o.customer.phone, total, JSON.stringify(order)]);
  if (!saved.rowCount) return res.status(409).json({ error: "Order ID already exists" });
  res.json({ id: o.id, total, points });
});

app.get("/orders", allow("staff", "management"), async (req, res) =>
  res.json((await db.query("SELECT * FROM orders ORDER BY created_at DESC")).rows));

// ---------- Points and rewards ----------
const REWARD_COSTS = {
  "free-bakery": 100, "free-coffee": 200, "free-cake": 250,
  "size-upgrade": 40, "one-dollar-off": 80, "bean-bag-discount": 300
};

app.get("/auth/me", allow("customer", "staff", "management"), async (req, res) => {
  const { rows } = await db.query(
    "SELECT name, phone, email, role, points FROM users WHERE email = $1", [req.session.user.email]);
  res.json(rows[0]);
});

app.post("/rewards/redeem", allow("customer"), async (req, res) => {
  const { rewardId } = req.body;
  if (!Object.hasOwn(REWARD_COSTS, rewardId)) return res.status(400).json({ error: "Unknown reward" });
  const { email, phone } = req.session.user;
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      "UPDATE users SET points = points - $1 WHERE email = $2 AND points >= $1 RETURNING points",
      [REWARD_COSTS[rewardId], email]);
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Not enough points" });
    }
    await client.query("INSERT INTO redemptions (phone, reward_id) VALUES ($1, $2)", [phone, rewardId]);
    await client.query("COMMIT");
    res.json({ ok: true, points: result.rows[0].points });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

app.post("/orders/:id/complete", allow("staff", "management"), async (req, res) => {
  // one statement: the order is completed and points are added only once
  const result = await db.query(
    `WITH done AS (
       UPDATE orders SET data = jsonb_set(data, '{status}', '"Completed"')
       WHERE id = $1 AND data->>'status' <> 'Completed'
       RETURNING data),
     added AS (
       UPDATE users SET points = users.points + (done.data->>'points')::int
       FROM done WHERE users.email = done.data->>'userEmail')
     SELECT data FROM done`, [req.params.id]);
  if (!result.rowCount) return res.status(409).json({ error: "Order not found or already completed" });
  res.json({ ok: true });
});

app.use((error, req, res, next) => {
  console.error(error.message);
  res.status(error.status || 500).json({ error: "Request failed" });
});

if (!process.env.SESSION_SECRET) throw new Error("Add SESSION_SECRET to .env");
setup()
  .then(() => app.listen(3000, () => console.log("Open http://localhost:3000")))
  .catch((error) => console.error("Database error:", error.message));