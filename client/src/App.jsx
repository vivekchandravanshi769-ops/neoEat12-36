import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "./api";

function Shell({ children }) {
  return (
    <div className="app">
      <header className="topbar">
        <h1>NEO-EATS</h1>
        <nav>
          <Link to="/discover">Discover</Link>
          <Link to="/explore">Explore</Link>
          <Link to="/checkout">Checkout</Link>
          <Link to="/track">Track</Link>
        </nav>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}

function LoginPage({ setSession }) {
  const [email, setEmail] = useState("user@neural.link");
  const [password, setPassword] = useState("12345678");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await apiPost("/auth/login", { email, password });
      setSession(data.user);
      navigate("/discover");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login-layout">
      <section className="hero-image">
        <img
          src="https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=1400&q=80"
          alt="Futuristic gourmet platter"
        />
        <div className="overlay">
          <h2>The future of gastronomy, delivered.</h2>
        </div>
      </section>
      <section className="login-panel">
        <h3>Initialize Access</h3>
        <p>Welcome back to the epicurean network.</p>
        <form onSubmit={submit}>
          <label>Email</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
          <label>Password</label>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
          />
          {error && <div className="error">{error}</div>}
          <button type="submit">Submit</button>
        </form>
      </section>
    </div>
  );
}

function DiscoverPage() {
  const [data, setData] = useState(null);
  useEffect(() => {
    apiGet("/discovery").then(setData);
  }, []);
  if (!data) return <p>Loading discovery...</p>;

  return (
    <Shell>
      <section className="hero-card hero-discover">
        <div>
          <span className="chip">AI Powered Taste Profile</span>
          <h2>Welcome back, {data.user.name}</h2>
          <p>
            Your cinematic discovery hub now blends trending restaurants, fast delivery insights, and
            curated recommendations with higher readability.
          </p>
        </div>
        <img
          src="https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=1400&q=80"
          alt="Gourmet discovery banner"
        />
      </section>
      <section className="section-head">
        <h3>Trending Near You</h3>
      </section>
      <section className="grid">
        {data.trending.map((r) => (
          <Link className="card" key={r.id} to={`/restaurant/${r.id}`}>
            <img src={r.image} alt={r.name} />
            <h3>{r.name}</h3>
            <p>{r.cuisine}</p>
            <small>
              {r.rating} ★ · {r.eta}
            </small>
          </Link>
        ))}
      </section>
    </Shell>
  );
}

function ExplorePage() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    apiGet("/explore").then(setItems);
  }, []);

  const grouped = useMemo(() => {
    const groups = {
      "North Indian": [],
      "South Indian": [],
      "Popular Indian": [],
      Fusion: []
    };
    for (const item of items) {
      const key = item.category || "Fusion";
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    }
    return groups;
  }, [items]);

  function renderSection(title, list) {
    if (!list?.length) return null;
    return (
      <section className="category-section" key={title}>
        <div className="section-head">
          <h3>{title}</h3>
        </div>
        <section className="grid">
          {list.map((item) => (
            <article key={item.id} className="card">
              <img src={item.image} alt={item.name} />
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <small>
                {item.restaurant} · {item.calories} kcal · {item.protein}
              </small>
              <strong>${item.price.toFixed(2)}</strong>
            </article>
          ))}
        </section>
      </section>
    );
  }

  return (
    <Shell>
      <section className="hero-card hero-discover">
        <div>
          <span className="chip">Indian Food Explorer</span>
          <h2>Food Exploration</h2>
          <p>
            Explore richer categories like North Indian, South Indian, and Popular Indian dishes with
            premium visuals and responsive hover cards.
          </p>
        </div>
        <img
          src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80"
          alt="Indian food exploration"
        />
      </section>
      {Object.entries(grouped).map(([title, list]) => renderSection(title, list))}
    </Shell>
  );
}

function RestaurantPage() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  useEffect(() => {
    apiGet(`/restaurants/${id}`).then(setRestaurant);
  }, [id]);
  if (!restaurant) return <p>Loading restaurant...</p>;

  return (
    <Shell>
      <section className="hero-card restaurant-hero">
        <div>
          <h2>{restaurant.name}</h2>
          <p>{restaurant.description}</p>
          <small>
            {restaurant.rating} ★ · {restaurant.eta}
          </small>
        </div>
        <img src={restaurant.image} alt={restaurant.name} />
      </section>
      <section className="section-head">
        <h3>Restaurant Menu</h3>
      </section>
      <section className="grid">
        {restaurant.menu.map((m) => (
          <article className="card" key={m.id}>
            <img src={m.image} alt={m.name} />
            <h3>{m.name}</h3>
            <p>{m.description}</p>
            <small>
              {m.calories} kcal · {m.protein}
            </small>
            <strong>${m.price.toFixed(2)}</strong>
          </article>
        ))}
      </section>
    </Shell>
  );
}

function CheckoutPage({ session }) {
  const [location, setLocation] = useState("Detecting your location...");
  const [status, setStatus] = useState("");
  const orderItems = useMemo(
    () => [
      { name: "Neo-Nutrient Bowl", price: 24.5, qty: 1 },
      { name: "Quantum Glaze Ring", price: 12.0, qty: 2 }
    ],
    []
  );
  const subtotal = orderItems.reduce((a, b) => a + b.price * b.qty, 0);
  const total = subtotal + 4.99 + 0.5;

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation("Location unavailable");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const data = await apiGet(`/location?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`);
          setLocation(data.displayName);
        } catch {
          setLocation("Unable to fetch location");
        }
      },
      () => setLocation("Permission denied for location")
    );
  }, []);

  async function placeOrder() {
    try {
      const order = await apiPost("/checkout", {
        userEmail: session?.email || "guest@neo.app",
        address: location,
        items: orderItems,
        total
      });
      setStatus(`Order #${order.orderId} confirmed`);
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <Shell>
      <section className="hero-card">
        <h2>Checkout Journey</h2>
        <p>{location}</p>
      </section>
      <section className="card">
        {orderItems.map((it) => (
          <p key={it.name}>
            {it.name} x{it.qty} - ${it.price.toFixed(2)}
          </p>
        ))}
        <hr />
        <p>Subtotal: ${subtotal.toFixed(2)}</p>
        <p>Delivery + Carbon: $5.49</p>
        <h3>Total: ${total.toFixed(2)}</h3>
        <button onClick={placeOrder}>Confirm & Pay</button>
        {status && <p>{status}</p>}
      </section>
    </Shell>
  );
}

function TrackPage({ session }) {
  const email = session?.email || "user@neural.link";
  const [tracking, setTracking] = useState(null);
  const [expense, setExpense] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const [t, e] = await Promise.all([
          apiGet(`/tracking/current?email=${encodeURIComponent(email)}`),
          apiGet(`/analytics/monthly-expense?email=${encodeURIComponent(email)}`)
        ]);
        if (!mounted) return;
        setTracking(t);
        setExpense(e);
        setError("");
      } catch (err) {
        if (mounted) setError(err.message);
      }
    }

    load();
    const interval = setInterval(load, 6000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [email]);

  const mapSrc = useMemo(() => {
    if (!tracking?.currentLocation) return "";
    const { lat, lng } = tracking.currentLocation;
    const d = 0.01;
    const bbox = [lng - d, lat - d, lng + d, lat + d].join(",");
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  }, [tracking]);

  return (
    <Shell>
      <section className="hero-card">
        <h2>Delivery Tracking & Monthly Spending</h2>
        <p>Live rider movement, map trace, and your monthly food expense analytics.</p>
      </section>
      {error && <p className="error">{error}</p>}

      <section className="track-layout">
        <article className="card">
          <h3>Delivery Status</h3>
          {tracking ? (
            <>
              <p>
                <strong>Order #{tracking.orderId}</strong> - {tracking.status}
              </p>
              <p>ETA: {tracking.etaMinutes} min</p>
              <p>Address: {tracking.deliveryAddress}</p>
              <div className="status-points">
                {tracking.route.map((pt, i) => (
                  <span
                    key={`${pt.lat}-${pt.lng}`}
                    className="dot"
                    style={{ opacity: i <= tracking.currentStep ? 1 : 0.35 }}
                  >
                    {i + 1}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p>Loading tracking...</p>
          )}
        </article>

        <article className="card">
          <h3>Delivery Boy Details</h3>
          {tracking?.rider ? (
            <>
              <p>Name: {tracking.rider.name}</p>
              <p>Phone: {tracking.rider.phone}</p>
              <p>Vehicle: {tracking.rider.vehicleNo}</p>
            </>
          ) : (
            <p>Waiting for rider assignment...</p>
          )}
        </article>
      </section>

      <section className="card map-card">
        <h3>Live Map</h3>
        {mapSrc ? (
          <iframe
            title="Delivery map"
            src={mapSrc}
            className="map-frame"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <p>Map loading...</p>
        )}
      </section>

      <section className="card">
        <h3>Monthly Expense ({expense?.month || "..."})</h3>
        {expense ? (
          <>
            <p>
              Total Spent: <strong>${expense.totalAmount.toFixed(2)}</strong>
            </p>
            <p>Total Orders: {expense.totalOrders}</p>
            <div className="expense-list">
              {expense.byItem.map((item) => (
                <div key={item.name} className="expense-row">
                  <span>{item.name}</span>
                  <strong>${item.amount.toFixed(2)}</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p>Loading expense summary...</p>
        )}
      </section>
    </Shell>
  );
}

export default function App() {
  const [session, setSession] = useState(null);

  return (
    <Routes>
      <Route path="/" element={<LoginPage setSession={setSession} />} />
      <Route path="/login" element={<LoginPage setSession={setSession} />} />
      <Route path="/discover" element={<DiscoverPage />} />
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/restaurant/:id" element={<RestaurantPage />} />
      <Route path="/checkout" element={<CheckoutPage session={session} />} />
      <Route path="/track" element={<TrackPage session={session} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
