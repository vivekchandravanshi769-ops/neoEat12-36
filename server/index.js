import "dotenv/config";
import express from "express";
import cors from "cors";
import { db, initDb } from "./db.js";

const app = express();
const PORT = process.env.PORT || 4000;

initDb();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_, res) => {
  res.json({ ok: true });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const user = db
    .prepare("SELECT id, name, email FROM users WHERE email = ? AND password = ?")
    .get(email, password);

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  return res.json({ user, token: `demo-token-${user.id}` });
});

app.get("/api/discovery", (_, res) => {
  const trending = db
    .prepare("SELECT id, name, cuisine, rating, eta, image FROM restaurants")
    .all();

  res.json({
    user: { name: "Alex Vane", level: "Level 4 Foodie", xp: 850, maxXp: 1000 },
    trending
  });
});

app.get("/api/explore", (_, res) => {
  const items = db
    .prepare(
      `SELECT m.id, m.name, m.category, m.price, m.calories, m.protein, m.image, m.description, r.name as restaurant
       FROM menu_items m
       JOIN restaurants r ON r.id = m.restaurant_id`
    )
    .all();
  res.json(items);
});

app.get("/api/restaurants", (_, res) => {
  const restaurants = db
    .prepare("SELECT id, name, cuisine, rating, eta, image, description FROM restaurants")
    .all();
  res.json(restaurants);
});

app.get("/api/restaurants/:id", (req, res) => {
  const restaurant = db
    .prepare("SELECT id, name, cuisine, rating, eta, image, description FROM restaurants WHERE id = ?")
    .get(req.params.id);
  if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });

  const menu = db
    .prepare(
      "SELECT id, name, calories, protein, price, image, description FROM menu_items WHERE restaurant_id = ?"
    )
    .all(req.params.id);

  res.json({ ...restaurant, menu });
});

app.post("/api/checkout", (req, res) => {
  const { userEmail, address, items, total } = req.body;
  if (!userEmail || !address || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ message: "Missing checkout fields" });
  }

  const result = db
    .prepare("INSERT INTO orders (user_email, address, items_json, total) VALUES (?, ?, ?, ?)")
    .run(userEmail, address, JSON.stringify(items), total);

  const route = [
    { lat: 28.6125, lng: 77.2058 },
    { lat: 28.6138, lng: 77.2102 },
    { lat: 28.6152, lng: 77.2144 },
    { lat: 28.6165, lng: 77.2181 }
  ];
  db.prepare(
    `INSERT INTO deliveries
     (order_id, rider_name, rider_phone, vehicle_no, route_json, current_step, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    result.lastInsertRowid,
    "Rohan Mehta",
    "+91 98765 44321",
    "DL 01 AB 4582",
    JSON.stringify(route),
    0,
    "Order Confirmed"
  );

  res.status(201).json({
    orderId: result.lastInsertRowid,
    status: "confirmed"
  });
});

app.get("/api/tracking/current", (req, res) => {
  const email = req.query.email || "user@neural.link";
  const row = db
    .prepare(
      `SELECT d.*, o.address, o.user_email
       FROM deliveries d
       JOIN orders o ON o.id = d.order_id
       WHERE o.user_email = ?
       ORDER BY d.id DESC
       LIMIT 1`
    )
    .get(email);

  if (!row) return res.status(404).json({ message: "No active delivery found" });

  const route = JSON.parse(row.route_json);
  let currentStep = row.current_step;
  if (currentStep < route.length - 1) {
    currentStep += 1;
    const status = currentStep === route.length - 1 ? "Arriving Soon" : "Out for Delivery";
    db.prepare(
      "UPDATE deliveries SET current_step = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).run(currentStep, status, row.id);
    row.current_step = currentStep;
    row.status = status;
  }

  const currentLocation = route[Math.min(row.current_step, route.length - 1)];
  const etaMinutes = Math.max(2, (route.length - 1 - row.current_step) * 4);
  res.json({
    orderId: row.order_id,
    status: row.status,
    currentStep: row.current_step,
    etaMinutes,
    deliveryAddress: row.address,
    rider: {
      name: row.rider_name,
      phone: row.rider_phone,
      vehicleNo: row.vehicle_no
    },
    currentLocation,
    route
  });
});

app.get("/api/analytics/monthly-expense", (req, res) => {
  const email = req.query.email || "user@neural.link";
  const month = req.query.month || new Date().toISOString().slice(0, 7);

  const rows = db
    .prepare(
      `SELECT id, items_json, total, created_at
       FROM orders
       WHERE user_email = ? AND substr(created_at, 1, 7) = ?`
    )
    .all(email, month);

  const itemTotals = new Map();
  let monthlyTotal = 0;
  for (const row of rows) {
    monthlyTotal += Number(row.total);
    let parsed = [];
    try {
      parsed = JSON.parse(row.items_json);
    } catch {
      parsed = [];
    }

    for (const item of parsed) {
      const name = item.name || "Unknown Item";
      const qty = Number(item.qty || 1);
      const price = Number(item.price || 0);
      const value = qty * price;
      itemTotals.set(name, (itemTotals.get(name) || 0) + value);
    }
  }

  const byItem = [...itemTotals.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  res.json({
    month,
    totalAmount: Number(monthlyTotal.toFixed(2)),
    totalOrders: rows.length,
    byItem
  });
});

app.get("/api/location", async (req, res) => {
  const { lat, lng } = req.query;
  if (!lat || !lng) {
    return res.status(400).json({ message: "lat and lng are required" });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
    const response = await fetch(url, {
      headers: { "User-Agent": "neo-eats-app/1.0" }
    });
    const data = await response.json();
    res.json({
      displayName: data.display_name || "Unknown location",
      address: data.address || {}
    });
  } catch {
    res.status(500).json({ message: "Failed to fetch location" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
