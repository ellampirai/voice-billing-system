import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: "voice_billing",
});
const app = express();
app.use(cors(), express.json());
const route = (fn) => (req, res) =>
  fn(req, res).catch((e) => res.status(400).json({ error: e.message }));

app.get("/api/products", route(async (_req, res) => {
  const [rows] = await db.query("SELECT * FROM products ORDER BY name");
  res.json(rows);
}));

app.post("/api/products", route(async (req, res) => {
  const { name, price, gst, stock } = req.body;
  await db.query("INSERT INTO products (name,price,gst,stock) VALUES (?,?,?,?)",
    [name.trim().toLowerCase(), price, gst, stock]);
  res.json({ ok: true });
}));

app.post("/api/bills", route(async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [bill] = await conn.query("INSERT INTO bills () VALUES ()");
    for (const i of req.body.items)
      await conn.query("CALL sp_add_item(?,?,?)", [bill.insertId, i.id, i.qty]);
    const [[row]] = await conn.query("SELECT fn_bill_total(?) AS total", [bill.insertId]);
    await conn.commit();
    res.json({ id: bill.insertId, total: row.total });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

app.get("/api/bills", route(async (_req, res) => {
  const [rows] = await db.query(
    "SELECT id, created_at, fn_bill_total(id) AS total FROM bills ORDER BY id DESC LIMIT 50");
  res.json(rows);
}));

app.get("/api/sales", route(async (_req, res) => {
  const [rows] = await db.query(
    `SELECT i.bill_id, p.name, i.qty, DATEDIFF(CURDATE(), b.created_at) AS days_ago
       FROM bill_items i
       JOIN bills b ON b.id = i.bill_id
       JOIN products p ON p.id = i.product_id`);
  res.json(rows);
}));

app.listen(4000, () => console.log("API on http://localhost:4000"));
