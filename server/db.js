import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, "neo_eats.db");

export const db = new Database(dbPath);

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      rating REAL NOT NULL,
      eta TEXT NOT NULL,
      image TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      restaurant_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Fusion',
      calories INTEGER NOT NULL,
      protein TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT NOT NULL,
      description TEXT NOT NULL,
      FOREIGN KEY(restaurant_id) REFERENCES restaurants(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT NOT NULL,
      address TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      rider_name TEXT NOT NULL,
      rider_phone TEXT NOT NULL,
      vehicle_no TEXT NOT NULL,
      route_json TEXT NOT NULL,
      current_step INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Order Confirmed',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(order_id) REFERENCES orders(id)
    );
  `);

  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get().count;
  if (!userCount) {
    db.prepare(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)"
    ).run("Alex Vane", "user@neural.link", "12345678");
  }

  const restaurantCount = db
    .prepare("SELECT COUNT(*) as count FROM restaurants")
    .get().count;

  const menuColumns = db.prepare("PRAGMA table_info(menu_items)").all();
  const hasCategory = menuColumns.some((c) => c.name === "category");
  if (!hasCategory) {
    db.exec("ALTER TABLE menu_items ADD COLUMN category TEXT NOT NULL DEFAULT 'Fusion'");
  }

  if (!restaurantCount) {
    const addRestaurant = db.prepare(
      "INSERT INTO restaurants (name, cuisine, rating, eta, image, description) VALUES (?, ?, ?, ?, ?, ?)"
    );

    const restaurants = [
      [
        "Lumina Kitchen",
        "Advanced Fusion",
        4.9,
        "18-24 min",
        "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80",
        "Precision-crafted modern cuisine with high-protein and premium ingredients."
      ],
      [
        "The Glass House",
        "Modern Gastronomy",
        4.8,
        "15-20 min",
        "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80",
        "Elegant chef-led tasting menu and elevated comfort food."
      ],
      [
        "Umami Zero",
        "Molecular Japanese",
        4.7,
        "25-35 min",
        "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1200&q=80",
        "Sushi and molecular creations with cinematic presentation."
      ]
    ];

    for (const row of restaurants) addRestaurant.run(...row);

    const addItem = db.prepare(
      "INSERT INTO menu_items (restaurant_id, name, category, calories, protein, price, image, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );

    addItem.run(
      1,
      "Cyber-Seared Salmon",
      "Fusion",
      540,
      "42g",
      28,
      "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1200&q=80",
      "Miso glazed salmon with black rice and microgreens."
    );
    addItem.run(
      1,
      "Techno-Truffle Pasta",
      "Fusion",
      680,
      "18g",
      32,
      "https://images.unsplash.com/photo-1556761223-4c4282c73f77?auto=format&fit=crop&w=1200&q=80",
      "Ribbon pasta with truffle essence and parmesan foam."
    );
    addItem.run(
      1,
      "Molecular Wagyu Tasting",
      "Fusion",
      820,
      "58g",
      45,
      "https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=1200&q=80",
      "A5 wagyu cubes with smoked salts and horseradish pearl."
    );
  }

  const hasItem = db.prepare("SELECT id FROM menu_items WHERE name = ? LIMIT 1");
  const addItemIfMissing = db.prepare(
    "INSERT INTO menu_items (restaurant_id, name, category, calories, protein, price, image, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );

  const indianItems = [
    [
      2,
      "Butter Chicken",
      "North Indian",
      620,
      "34g",
      16,
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=1200&q=80",
      "Creamy tomato gravy with tandoori chicken and warm spices."
    ],
    [
      2,
      "Dal Makhani",
      "North Indian",
      430,
      "16g",
      10,
      "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=80",
      "Slow-cooked black lentils with buttery richness."
    ],
    [
      2,
      "Chole Bhature",
      "North Indian",
      700,
      "19g",
      12,
      "https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=1200&q=80",
      "Fluffy bhature served with spicy chickpea masala."
    ],
    [
      3,
      "Masala Dosa",
      "South Indian",
      410,
      "11g",
      9,
      "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=1200&q=80",
      "Crispy rice crepe stuffed with spiced potato masala."
    ],
    [
      3,
      "Idli Sambar",
      "South Indian",
      300,
      "9g",
      8,
      "https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=1200&q=80",
      "Soft steamed idlis with lentil sambar and chutneys."
    ],
    [
      3,
      "Hyderabadi Biryani",
      "South Indian",
      680,
      "28g",
      15,
      "https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=1200&q=80",
      "Aromatic dum biryani layered with saffron and herbs."
    ],
    [
      2,
      "Paneer Tikka",
      "Popular Indian",
      360,
      "22g",
      11,
      "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=1200&q=80",
      "Char-grilled cottage cheese cubes with smoky marinade."
    ],
    [
      2,
      "Pani Puri",
      "Popular Indian",
      220,
      "5g",
      6,
      "https://images.unsplash.com/photo-1626500155537-93690b85442b?auto=format&fit=crop&w=1200&q=80",
      "Crispy puris with tangy mint water and spiced filling."
    ],
    [
      3,
      "Samosa Chaat",
      "Popular Indian",
      390,
      "8g",
      7,
      "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1200&q=80",
      "Crushed samosa topped with yogurt, chutney, and sev."
    ]
  ];

  for (const row of indianItems) {
    if (!hasItem.get(row[1])) addItemIfMissing.run(...row);
  }

  const orderCount = db.prepare("SELECT COUNT(*) as count FROM orders").get().count;
  if (!orderCount) {
    const demoItemsA = [
      { name: "Butter Chicken", qty: 2, price: 16 },
      { name: "Masala Dosa", qty: 1, price: 9 },
      { name: "Paneer Tikka", qty: 1, price: 11 }
    ];
    const demoItemsB = [
      { name: "Idli Sambar", qty: 2, price: 8 },
      { name: "Hyderabadi Biryani", qty: 1, price: 15 }
    ];

    const addOrder = db.prepare(
      "INSERT INTO orders (user_email, address, items_json, total, created_at) VALUES (?, ?, ?, ?, ?)"
    );
    addOrder.run(
      "user@neural.link",
      "242 Orbit Tower, Neo-Tokyo",
      JSON.stringify(demoItemsA),
      52,
      datetimeNowMinusDays(3)
    );
    addOrder.run(
      "user@neural.link",
      "242 Orbit Tower, Neo-Tokyo",
      JSON.stringify(demoItemsB),
      31,
      datetimeNowMinusDays(11)
    );
  }

  const deliveryCount = db.prepare("SELECT COUNT(*) as count FROM deliveries").get().count;
  if (!deliveryCount) {
    const latestOrder = db.prepare("SELECT id FROM orders ORDER BY id DESC LIMIT 1").get();
    if (latestOrder) {
      const route = [
        { lat: 28.6139, lng: 77.209 },
        { lat: 28.6148, lng: 77.2142 },
        { lat: 28.6165, lng: 77.2198 },
        { lat: 28.6181, lng: 77.2249 }
      ];
      db.prepare(
        `INSERT INTO deliveries
         (order_id, rider_name, rider_phone, vehicle_no, route_json, current_step, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        latestOrder.id,
        "Rohan Mehta",
        "+91 98765 44321",
        "DL 01 AB 4582",
        JSON.stringify(route),
        1,
        "Out for Delivery"
      );
    }
  }
}

function datetimeNowMinusDays(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 19).replace("T", " ");
}
