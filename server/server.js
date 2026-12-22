const fs = require("fs");
const path = require("path");
const vm = require("vm");
const express = require("express");
const { Pool } = require("pg");

const app = express();
const db = new Pool({ connectionString: process.env.DATABASE_URL });
app.use(express.json());
app.use(express.static(path.join(__dirname, "../client")));

async function setup() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, phone TEXT, total NUMERIC(10,2), data JSONB, created_at TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS redemptions (
      id SERIAL PRIMARY KEY, phone TEXT, reward_id TEXT, created_at TIMESTAMPTZ DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS products (
      position SERIAL, id TEXT PRIMARY KEY, data JSONB
    );
  `);

  // copy products from products.js (only new ids)
  const source = fs.readFileSync(path.join(__dirname, "../client/js/products.js"), "utf8");
  const list = vm.runInNewContext(source.match(/const products = (\[[\s\S]*?\]);/)[1]);
  for (const p of list) {
    await db.query("INSERT INTO products (id, data) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING",
      [p.id, JSON.stringify({ ...p, available: true })]);
  }
}

const getProducts = async () =>
  (await db.query("SELECT data FROM products ORDER BY position")).rows.map((r) => r.data);

app.get("/products", async (req, res) => res.json(await getProducts()));
app.get("/products-data.js", async (req, res) =>
  res.type("js").send(`window.CAFE_PRODUCTS = ${JSON.stringify(await getProducts())};`));

app.post("/orders", async (req, res) => {
  const o = req.body;
  if (!o.id || !o.customer?.phone || !o.items?.length) {
    return res.status(400).json({ error: "Invalid order" });
  }
  await db.query("INSERT INTO orders VALUES ($1, $2, $3, $4, $5)",
    [o.id, o.customer.phone, o.total, JSON.stringify(o), o.createdAt]);
  res.json({ id: o.id });
});

app.post("/rewards/redeem", async (req, res) => {
  const { phone, rewardId } = req.body;
  if (!phone || !rewardId) return res.status(400).json({ error: "Missing data" });
  await db.query("INSERT INTO redemptions (phone, reward_id) VALUES ($1, $2)", [phone, rewardId]);
  res.json({ ok: true });
});

app.get("/orders", async (req, res) => {
  const result = await db.query("SELECT * FROM orders ORDER BY created_at DESC");
  res.json(result.rows);
});

setup()
  .then(() => app.listen(3000, () => console.log("Open http://localhost:3000")))
  .catch((error) => console.error("Database error:", error.message));