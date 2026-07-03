import React, { useState, useEffect, useRef, useCallback } from "react";

// ─── CSS Variables & Global Styles injected once ─────────────────────────────
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
:root {
  --green-900: #1b4332; --green-800: #2d6a4f; --green-700: #40916c;
  --green-600: #52b788; --green-500: #74c69d; --green-400: #95d5b2;
  --green-300: #b7e4c7; --green-100: #d8f3dc; --green-50: #f0faf4;
  --cream: #fefcf3; --text-dark: #1a2e1a; --text-mid: #3d5a3e;
  --text-light: #6b8f6b; --surface: #ffffff; --border: #e2f0e3;
  --shadow-sm: 0 1px 4px rgba(27,67,50,0.08);
  --shadow-md: 0 4px 16px rgba(27,67,50,0.12);
  --shadow-lg: 0 8px 32px rgba(27,67,50,0.16);
  --radius-sm: 8px; --radius-md: 16px; --radius-lg: 24px;
  --font-display: 'Playfair Display', Georgia, serif;
  --font-body: 'DM Sans', system-ui, sans-serif;
  --nav-height: 64px; --bottom-nav-height: 68px;
  --sidebar-width: 240px;
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-tap-highlight-color: transparent; }
body { font-family: var(--font-body); background: var(--cream); color: var(--text-dark); overflow-x: hidden; }
.grh-shell-vh { min-height: 100vh; min-height: 100dvh; }
/* ── Desktop: sidebar layout ── */
@media (min-width: 1024px) {
  :root { --sidebar-width: 240px; }
  .grh-shell { display: grid; grid-template-columns: var(--sidebar-width) 1fr; grid-template-rows: var(--nav-height) 1fr; min-height: 100vh; min-height: 100dvh; }
  .grh-topbar { grid-column: 1 / -1; grid-row: 1; }
  .grh-sidebar { grid-column: 1; grid-row: 2; position: sticky; top: var(--nav-height); height: calc(100vh - var(--nav-height)); height: calc(100dvh - var(--nav-height)); overflow-y: auto; border-right: 1px solid var(--border); background: white; }
  .grh-main { grid-column: 2; grid-row: 2; min-width: 0; background: #f4f8f4; }
  .grh-bottom-nav { display: none !important; }
  .plant-grid-inner { grid-template-columns: repeat(3, 1fr) !important; }
}
@media (min-width: 1280px) {
  :root { --sidebar-width: 260px; }
  .plant-grid-inner { grid-template-columns: repeat(4, 1fr) !important; }
}
@media (max-width: 1023px) {
  .grh-sidebar { display: none !important; }
  .grh-shell { display: block; }
  .grh-main { padding-bottom: var(--bottom-nav-height); }
}
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
@keyframes toastIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
@keyframes toastOut { to { opacity: 0; transform: translateY(20px); } }
@keyframes bubbleIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
@keyframes typing { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-8px); } }

/* ── App Banner Popup ── */
@keyframes bannerSlideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@keyframes bannerFadeOut { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(30px); } }
.app-banner-overlay { position: fixed; inset: 0; z-index: 9000; display: flex; align-items: flex-end; justify-content: center; pointer-events: none; }
.app-banner-overlay.visible { pointer-events: all; background: rgba(0,0,0,0.45); backdrop-filter: blur(3px); }
.app-banner-card { width: 100%; max-width: 480px; background: white; border-radius: 24px 24px 0 0; padding: 8px 0 0; box-shadow: 0 -8px 40px rgba(27,67,50,0.22); animation: bannerSlideUp .38s cubic-bezier(.22,.68,0,1.2) both; }
.app-banner-card.dismissing { animation: bannerFadeOut .28s ease forwards; }
.app-banner-handle { width: 40px; height: 4px; background: #ddd; border-radius: 4px; margin: 0 auto 20px; }
`;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getCart() {
  try {
    const raw = JSON.parse(localStorage.getItem("grh_cart") || "[]");
    if (!Array.isArray(raw)) return [];
    // Drop any legacy/corrupted entries without a usable id (defends against
    // older cart data saved before id-validation was added)
    const clean = raw.filter(i => i && i.id);
    if (clean.length !== raw.length) saveCart(clean);
    return clean;
  } catch { return []; }
}
function saveCart(c) { localStorage.setItem("grh_cart", JSON.stringify(c)); }
function cartCount(cart) { return cart.reduce((s, i) => s + (i.qty || 1), 0); }
function calcTotals(cart) {
  const subtotal = cart.reduce((s, i) => s + i.price * (i.qty || 1), 0);
  const delivery = subtotal >= 499 ? 0 : 49;
  return { subtotal, delivery, total: subtotal + delivery };
}
function catEmoji(cat) {
  return { Indoor: "🪴", Outdoor: "🌳", Seeds: "🌱", Pots: "🏺" }[cat] || "🌿";
}

// ─── Demo image fallbacks (shown when /uploads/ image doesn't exist) ──────────
const DEMO_IMAGES = {
  "peace-lily.jpg":       "https://images.unsplash.com/photo-1593691509543-c55fb32d8de5?w=400&q=80",
  "money-plant.jpg":      "https://images.unsplash.com/photo-1632207691143-643e2a9a9361?w=400&q=80",
  "snake-plant.jpg":      "https://images.unsplash.com/photo-1614594975525-e45190c55d0b?w=400&q=80",
  "rose.jpg":             "https://images.unsplash.com/photo-1490750967868-88df5691cc32?w=400&q=80",
  "tulsi.jpg":            "https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400&q=80",
  "marigold.jpg":         "https://images.unsplash.com/photo-1598133893773-de3574464ef0?w=400&q=80",
  "tomato-seeds.jpg":     "https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=400&q=80",
  "sunflower-seeds.jpg":  "https://images.unsplash.com/photo-1597848212624-a19eb35e2651?w=400&q=80",
  "coriander-seeds.jpg":  "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=400&q=80",
  "terracotta-pot.jpg":   "https://images.unsplash.com/photo-1622547748225-3fc4abd2cca0?w=400&q=80",
  "ceramic-pot.jpg":      "https://images.unsplash.com/photo-1600411833196-7c1f6b1a8b90?w=400&q=80",
  "hanging-basket.jpg":   "https://images.unsplash.com/photo-1598880940371-c756e015fef1?w=400&q=80",
  "aloe-vera.jpg":        "https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?w=400&q=80",
  "lavender.jpg":         "https://images.unsplash.com/photo-1499002238440-d264edd596ec?w=400&q=80",
  "fiddle-leaf.jpg":      "https://images.unsplash.com/photo-1632207692245-0bb6c19b3671?w=400&q=80",
};
function plantImgSrc(image) {
  if (!image || image === "default-plant.jpg") return null;
  return `/uploads/${image}`;
}
function PlantImg({ image, alt, style }) {
  const [failed, setFailed] = useState(false);
  const fallback = DEMO_IMAGES[image];
  const src = (!failed && image && image !== "default-plant.jpg")
    ? `/uploads/${image}`
    : null;
  if (src && !failed) {
    return <img src={src} alt={alt} style={style} loading="lazy"
      onError={() => setFailed(true)} />;
  }
  if (fallback) {
    return <img src={fallback} alt={alt} style={style} loading="lazy" />;
  }
  return null;
}



// ─── Toast ────────────────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((msg, type = "") => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);
  return { toasts, show };
}

function ToastContainer({ toasts }) {
  return (
    <div style={{
      position: "fixed", bottom: "calc(var(--bottom-nav-height) + 16px)", left: "50%",
      transform: "translateX(-50%)", zIndex: 300, display: "flex", flexDirection: "column",
      gap: 8, alignItems: "center", width: "90%", maxWidth: 360, pointerEvents: "none"
    }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          background: t.type === "success" ? "var(--green-700)" : t.type === "error" ? "#ef4444" : "var(--text-dark)",
          color: "white", padding: "12px 20px", borderRadius: "var(--radius-md)",
          fontSize: 14, fontWeight: 500, textAlign: "center",
          boxShadow: "var(--shadow-lg)", width: "100%",
          animation: "toastIn .3s ease"
        }}>{t.msg}</div>
      ))}
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar({ page, setPage, cartBadge, userName }) {
  const titles = { home: null, cart: "My Cart", checkout: "Checkout", login: null, profile: "My Profile", identify: null, chat: null };
  const showBack = ["cart", "checkout", "identify", "chat", "login"].includes(page);
  const backTo = { cart: "home", checkout: "cart", identify: "home", chat: "home", login: "home" };

  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 100,
      background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)",
      borderBottom: "1px solid var(--border)", height: "var(--nav-height)",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 20px", boxShadow: "var(--shadow-sm)"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
        {showBack && (
          <button onClick={() => setPage(backTo[page] || "home")} style={{
            width: 36, height: 36, borderRadius: 10, background: "var(--green-50)",
            border: "none", cursor: "pointer", display: "flex", alignItems: "center",
            justifyContent: "center", color: "var(--green-800)", fontSize: 18
          }}>←</button>
        )}
        {(!showBack || page === "profile") ? (
          page === "profile" ? (
            <span style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "var(--green-800)" }}>My Profile</span>
          ) : (
            <a onClick={() => setPage("home")} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", cursor: "pointer" }}>
              <div style={{
                width: 36, height: 36,
                background: "linear-gradient(135deg, var(--green-800), var(--green-600))",
                borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
              }}>🌿</div>
              <span style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "var(--green-800)" }}>GreenRootHub</span>
            </a>
          )
        ) : (
          <span style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "var(--text-dark)" }}>
            {titles[page]}
          </span>
        )}
      </div>
      {page === "home" && (
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => setPage("profile")} style={{ background: "none", border: "none", cursor: "pointer", padding: 8, borderRadius: 10, fontSize: 20 }}>
            {userName ? <span style={{ fontWeight: 700, fontSize: 16, color: "var(--green-800)" }}>{userName.charAt(0).toUpperCase()}</span> : "👤"}
          </button>
          <button onClick={() => setPage("cart")} style={{ background: "none", border: "none", cursor: "pointer", padding: 8, borderRadius: 10, fontSize: 20, position: "relative" }}>
            🛒
            {cartBadge > 0 && (
              <span style={{
                position: "absolute", top: 2, right: 2,
                background: "var(--green-600)", color: "white",
                borderRadius: "50%", width: 18, height: 18, fontSize: 10, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid white"
              }}>{cartBadge}</span>
            )}
          </button>
        </div>
      )}
      {page === "cart" && (
        <span className="chip" style={{
          display: "inline-block", padding: "4px 12px", borderRadius: 50,
          fontSize: 12, fontWeight: 600, background: "var(--green-100)", color: "var(--green-700)"
        }}>{cartBadge} item{cartBadge !== 1 ? "s" : ""}</span>
      )}
    </nav>
  );
}

// ─── Bottom Nav ───────────────────────────────────────────────────────────────
function BottomNav({ page, setPage, cartBadge }) {
  const items = [
    { key: "home", icon: "🏠", label: "Home" },
    { key: "identify", icon: "🔬", label: "Identify" },
    { key: "chat", icon: "🤖", label: "Chat" },
    { key: "cart", icon: "🛒", label: "Cart" },
    { key: "profile", icon: "👤", label: "Profile" },
  ];
  return (
    <nav style={{
      background: "rgba(255,255,255,0.98)", backdropFilter: "blur(16px)",
      borderTop: "1px solid var(--border)", height: "var(--bottom-nav-height)",
      display: "flex", alignItems: "center", justifyContent: "space-around",
      padding: "0 8px", boxShadow: "0 -4px 20px rgba(27,67,50,0.08)"
    }}>
      {items.map(item => (
        <button key={item.key} onClick={() => setPage(item.key)} style={{
          display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
          padding: "8px 16px", borderRadius: "var(--radius-sm)", border: "none",
          background: "none", cursor: "pointer", fontSize: 11, fontWeight: 500,
          color: page === item.key ? "var(--green-700)" : "var(--text-light)",
          minWidth: 52, position: "relative"
        }}>
          <span style={{ fontSize: 22, transform: page === item.key ? "scale(1.15)" : "scale(1)", transition: "transform .2s" }}>
            {item.icon}
          </span>
          {item.label}
          {item.key === "cart" && cartBadge > 0 && (
            <span style={{
              position: "absolute", top: 2, right: 10,
              background: "var(--green-600)", color: "white",
              borderRadius: "50%", width: 16, height: 16, fontSize: 9, fontWeight: 700,
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>{cartBadge}</span>
          )}
        </button>
      ))}
    </nav>
  );
}

// ─── Desktop Sidebar (≥1024px) ───────────────────────────────────────────────
function DesktopSidebar({ page, setPage, cartBadge }) {
  const items = [
    { key: "home",     icon: "🏠", label: "Home" },
    { key: "identify", icon: "🔬", label: "Identify Plant" },
    { key: "chat",     icon: "🤖", label: "Plant AI Chat" },
    { key: "cart",     icon: "🛒", label: "My Cart" },
    { key: "profile",  icon: "👤", label: "My Profile" },
  ];
  return (
    <aside className="grh-sidebar">
      <div style={{ padding: "24px 12px 16px" }}>
        {/* Brand */}
        <div
          onClick={() => setPage("home")}
          style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", marginBottom: 20, cursor: "pointer" }}
        >
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, var(--green-800), var(--green-600))",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0
          }}>🌿</div>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, color: "var(--green-800)", lineHeight: 1.2 }}>
            GreenRoot<br />Hub
          </span>
        </div>

        {/* Nav items */}
        {items.map(item => {
          const active = page === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setPage(item.key)}
              style={{
                display: "flex", alignItems: "center", gap: 12,
                width: "100%", padding: "11px 14px", borderRadius: "var(--radius-sm)",
                border: "none", cursor: "pointer", textAlign: "left", fontSize: 14,
                fontFamily: "var(--font-body)", fontWeight: active ? 600 : 400,
                background: active ? "var(--green-50)" : "none",
                color: active ? "var(--green-800)" : "var(--text-mid)",
                transition: "all .15s", marginBottom: 2, position: "relative"
              }}
            >
              <span style={{ fontSize: 20, width: 24, textAlign: "center", flexShrink: 0 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.key === "cart" && cartBadge > 0 && (
                <span style={{
                  background: "var(--green-600)", color: "white", borderRadius: 50,
                  minWidth: 20, height: 20, fontSize: 11, fontWeight: 700,
                  display: "flex", alignItems: "center", justifyContent: "center", padding: "0 5px"
                }}>{cartBadge}</span>
              )}
              {active && (
                <span style={{
                  position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)",
                  width: 3, height: 20, background: "var(--green-700)", borderRadius: "0 3px 3px 0"
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom tagline */}
      <div style={{ margin: "auto 12px 20px", padding: "16px", background: "var(--green-50)", borderRadius: "var(--radius-sm)", border: "1px solid var(--green-100)" }}>
        <div style={{ fontSize: 20, marginBottom: 6 }}>🌱</div>
        <p style={{ fontSize: 12, color: "var(--text-mid)", lineHeight: 1.5 }}>
          Free delivery on orders above <strong>₹499</strong>
        </p>
      </div>
    </aside>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({ show, onClose, children, center = false }) {
  useEffect(() => {
    document.body.style.overflow = show ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [show]);
  if (!show) return null;
  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: center ? "center" : "flex-end",
      justifyContent: "center", padding: center ? 20 : 0
    }}>
      <div style={{
        background: "white", width: "100%", maxWidth: 480,
        borderRadius: center ? "var(--radius-lg)" : "var(--radius-lg) var(--radius-lg) 0 0",
        padding: 24, maxHeight: "90vh", overflowY: "auto",
        animation: "slideUp .3s ease"
      }}>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: "var(--border)", margin: "0 auto 20px" }} />
        {children}
      </div>
    </div>
  );
}

// ─── HOME PAGE ────────────────────────────────────────────────────────────────
function HomePage({ onAddToCart, setPage }) {
  const [plants, setPlants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("");
  const [selectedPlant, setSelectedPlant] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const searchTimer = useRef(null);
  const listRequestId = useRef(0);
  const detailRequestId = useRef(0);

  const loadPlants = useCallback(async (cat, q, s) => {
    const reqId = ++listRequestId.current;
    setLoading(true);
    let url = `/api/plants?sort=${s || ""}`;
    if (cat !== "All") url += `&category=${encodeURIComponent(cat)}`;
    if (q) url += `&search=${encodeURIComponent(q)}`;
    try {
      const res = await fetch(url);
      const data = await res.json();
      if (reqId !== listRequestId.current) return; // a newer request has since superseded this one
      setPlants(data.plants || []);
    } catch {
      if (reqId !== listRequestId.current) return;
      setPlants(null);
    } finally {
      if (reqId === listRequestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => { loadPlants(category, search, sort); }, [category, sort]);

  const handleSearch = (val) => {
    setSearch(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => loadPlants(category, val, sort), 380);
  };

  const showDetail = async (id) => {
    const reqId = ++detailRequestId.current;
    setSelectedPlant({ loading: true });
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/plants/${id}`);
      const data = await res.json();
      if (reqId !== detailRequestId.current) return; // a newer click has since superseded this one
      setSelectedPlant(data.plant);
    } catch {
      if (reqId !== detailRequestId.current) return;
      setSelectedPlant(null);
    } finally {
      if (reqId === detailRequestId.current) setDetailLoading(false);
    }
  };

  const categories = [
    { label: "🌿 All", value: "All" }, { label: "🪴 Indoor", value: "Indoor" },
    { label: "🌳 Outdoor", value: "Outdoor" }, { label: "🌱 Seeds", value: "Seeds" },
    { label: "🏺 Pots", value: "Pots" }
  ];

  return (
    <div>
      {/* Hero */}
      <section style={{
        background: "linear-gradient(160deg, var(--green-900) 0%, var(--green-700) 60%, var(--green-500) 100%)",
        padding: "48px 20px 56px", position: "relative", overflow: "hidden"
      }}>
        <div style={{ position: "relative", zIndex: 1 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)",
            border: "1px solid rgba(255,255,255,0.25)", color: "white",
            padding: "6px 14px", borderRadius: 50, fontSize: 12, fontWeight: 500, marginBottom: 16
          }}>🌱 Free delivery above ₹499</div>
          <h1 style={{ fontFamily: "var(--font-display)", color: "white", fontSize: 32, lineHeight: 1.2, marginBottom: 12 }}>
            Grow Your <span style={{ color: "var(--green-300)" }}>Green World</span> at Home
          </h1>
          <p style={{ color: "rgba(255,255,255,0.8)", fontSize: 15, marginBottom: 24 }}>
            Premium plants, seeds & pots delivered to your door — with AI-powered care guidance.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button onClick={() => document.getElementById("plants-section")?.scrollIntoView({ behavior: "smooth" })}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 20px", borderRadius: "var(--radius-sm)", background: "white", color: "var(--green-800)", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 14, boxShadow: "var(--shadow-md)" }}>
              🛍️ Shop Plants
            </button>
            <button onClick={() => setPage("identify")}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 20px", borderRadius: "var(--radius-sm)", background: "rgba(255,255,255,0.15)", color: "white", border: "1.5px solid rgba(255,255,255,0.4)", cursor: "pointer", fontWeight: 600, fontSize: 14, backdropFilter: "blur(8px)" }}>
              🔬 Identify Plant
            </button>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, padding: "0 20px 20px", marginTop: 0 }}>
        {[
          { icon: "🔬", title: "Identify My Plant", desc: "Upload a photo, get instant AI ID + care tips", page: "identify" },
          { icon: "🤖", title: "Plant Care AI", desc: "24/7 gardening assistant, always free", page: "chat" },
        ].map(f => (
          <div key={f.page} onClick={() => setPage(f.page)} style={{
            background: "white", borderRadius: "var(--radius-md)", padding: "20px 16px", textAlign: "center",
            boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)", cursor: "pointer",
            transition: "all .2s", marginTop: 20
          }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>{f.icon}</div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--text-dark)", marginBottom: 4 }}>{f.title}</h3>
            <p style={{ fontSize: 12, color: "var(--text-light)" }}>{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Plants section */}
      <section style={{ padding: "28px 20px" }} id="plants-section">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>Our Collection</h2>
          <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 50, fontSize: 12, fontWeight: 600, background: "var(--green-100)", color: "var(--green-700)" }}>
            {loading ? "Loading..." : `${plants?.length || 0} plant${plants?.length !== 1 ? "s" : ""}`}
          </span>
        </div>

        {/* Search */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "white", border: "1.5px solid var(--border)", borderRadius: "var(--radius-md)", padding: "10px 16px", boxShadow: "var(--shadow-sm)", marginBottom: 20 }}>
          <span style={{ color: "var(--text-light)", fontSize: 18 }}>🔍</span>
          <input value={search} onChange={e => handleSearch(e.target.value)} placeholder="Search plants, seeds, pots..."
            style={{ border: "none", outline: "none", flex: 1, fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-dark)", background: "transparent" }} />
          {search && <button onClick={() => handleSearch("")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-light)", fontSize: 18 }}>✕</button>}
        </div>

        {/* Categories */}
        <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 0 4px", marginBottom: 20, scrollbarWidth: "none" }}>
          {categories.map(c => (
            <button key={c.value} onClick={() => setCategory(c.value)} style={{
              display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 50,
              border: `1.5px solid ${category === c.value ? "var(--green-800)" : "var(--border)"}`,
              background: category === c.value ? "var(--green-800)" : "white",
              color: category === c.value ? "white" : "var(--text-mid)",
              fontSize: 13, fontWeight: 500, whiteSpace: "nowrap", cursor: "pointer", flexShrink: 0
            }}>{c.label}</button>
          ))}
        </div>

        {/* Sort */}
        <div style={{ marginBottom: 16 }}>
          <select value={sort} onChange={e => setSort(e.target.value)} style={{
            padding: "8px 12px", fontSize: 13, border: "1.5px solid var(--border)", borderRadius: "var(--radius-sm)",
            fontFamily: "var(--font-body)", background: "white", cursor: "pointer", outline: "none"
          }}>
            <option value="">Default order</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        {/* Plant Grid */}
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 48 }}>
            <div style={{ width: 36, height: 36, border: "3px solid var(--green-200)", borderTopColor: "var(--green-600)", borderRadius: "50%", animation: "spin .8s linear infinite" }} />
          </div>
        ) : !plants ? (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>😢</div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 20 }}>Failed to load</h3>
            <button onClick={() => loadPlants(category, search, sort)} style={{ marginTop: 16, padding: "8px 20px", background: "var(--green-700)", color: "white", border: "none", borderRadius: "var(--radius-sm)", cursor: "pointer", fontWeight: 600 }}>Retry</button>
          </div>
        ) : plants.length === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>🌵</div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: 20, marginBottom: 8 }}>No plants found</h3>
            <p style={{ color: "var(--text-light)", fontSize: 14 }}>Try a different category or search term</p>
          </div>
        ) : (
          <div className="plant-grid-inner" style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 16 }}>
            {plants.map(p => (
              <PlantCard key={p._id} plant={p} onView={showDetail} onAddToCart={onAddToCart} />
            ))}
          </div>
        )}
      </section>

      {/* Why Us */}
      <div style={{ background: "var(--green-800)", padding: "32px 20px 36px", textAlign: "center" }}>
        <h3 style={{ fontFamily: "var(--font-display)", color: "white", fontSize: 22, marginBottom: 6 }}>Why GreenRootHub?</h3>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, marginBottom: 24 }}>Fresh plants · AI-powered care · Fast delivery across India</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, maxWidth: 360, margin: "0 auto" }}>
          {[["500+", "Happy Customers"], ["50+", "Plant Varieties"], ["AI", "Plant Assistant"]].map(([n, l]) => (
            <div key={l} style={{ color: "white", textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "var(--font-display)" }}>{n}</div>
              <div style={{ fontSize: 11, opacity: 0.65, marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Plant Detail Modal */}
      <Modal show={!!selectedPlant} onClose={() => setSelectedPlant(null)}>
        {selectedPlant?.loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 32 }}>
            <div style={{ width: 36, height: 36, border: "3px solid var(--green-200)", borderTopColor: "var(--green-600)", borderRadius: "50%", animation: "spin .8s linear infinite" }} />
          </div>
        ) : selectedPlant && (
          <PlantDetail plant={selectedPlant} onAddToCart={onAddToCart} onClose={() => setSelectedPlant(null)} />
        )}
      </Modal>
    </div>
  );
}

function PlantCard({ plant: p, onView, onAddToCart }) {
  return (
    <div onClick={() => onView(p._id)} style={{
      background: "white", borderRadius: "var(--radius-md)", overflow: "hidden",
      boxShadow: "var(--shadow-sm)", cursor: "pointer", border: "1px solid var(--border)",
      transition: "all .3s"
    }}>
      <div style={{
        width: "100%", aspectRatio: "4/3",
        background: "linear-gradient(135deg, var(--green-100), var(--green-50))",
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative", overflow: "hidden"
      }}>
        {(p.image && p.image !== "default-plant.jpg")
          ? <PlantImg image={p.image} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : null}
        {(!p.image || p.image === "default-plant.jpg") &&
          <span style={{ fontSize: 52 }}>{catEmoji(p.category)}</span>}
        <span style={{
          position: "absolute", top: 8, left: 8, background: "var(--green-700)", color: "white",
          padding: "3px 10px", borderRadius: 50, fontSize: 11, fontWeight: 600
        }}>{p.category}</span>
      </div>
      <div style={{ padding: 12 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text-dark)", marginBottom: 4 }}>{p.name}</div>
        <div style={{ fontSize: 12, color: "var(--text-light)", lineHeight: 1.4, marginBottom: 10,
          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden"
        }}>{p.description || "A beautiful addition to your collection."}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700, color: "var(--green-800)" }}>
            ₹{p.price}<span style={{ fontFamily: "var(--font-body)", fontSize: 12, color: "var(--text-light)", fontWeight: 400 }}>/{(p.unit||"per plant").replace("per ","")}</span>
          </div>
          {p.stock > 0
            ? <button onClick={e => { e.stopPropagation(); onAddToCart(p); }} style={{
                width: 36, height: 36, borderRadius: 10, background: "var(--green-700)", color: "white",
                border: "none", fontSize: 18, cursor: "pointer", display: "flex",
                alignItems: "center", justifyContent: "center", transition: "all .2s"
              }}>+</button>
            : <span style={{ fontSize: 11, color: "#dc2626", fontWeight: 600 }}>Out of<br />stock</span>}
        </div>
      </div>
    </div>
  );
}

function PlantDetail({ plant: p, onAddToCart, onClose }) {
  const stockClass = p.stock > 10 ? { bg: "var(--green-100)", color: "var(--green-700)" }
    : p.stock > 0 ? { bg: "#fef3c7", color: "#d97706" }
    : { bg: "#fee2e2", color: "#dc2626" };
  const stockText = p.stock > 10 ? "✅ In Stock" : p.stock > 0 ? `⚠️ Only ${p.stock} left` : "❌ Out of Stock";
  return (
    <div>
      <div style={{ width: "100%", aspectRatio: "4/3", background: "var(--green-100)", position: "relative", marginTop: -24, marginLeft: -24, marginRight: -24, width: "calc(100% + 48px)" }}>
        {(p.image && p.image !== "default-plant.jpg")
          ? <PlantImg image={p.image} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontSize: 80 }}>{catEmoji(p.category)}</div>}
      </div>
      <div style={{ padding: "20px 0 0" }}>
        <div style={{ color: "var(--green-600)", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>{p.category}</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, marginBottom: 8 }}>{p.name}</h2>
        <div style={{ fontSize: 24, fontWeight: 700, color: "var(--green-800)", marginBottom: 16 }}>
          ₹{p.price}<span style={{ fontSize: 13, color: "var(--text-light)", fontWeight: 400 }}>/{(p.unit||"per plant").replace("per ","")}</span>
        </div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 50, fontSize: 12, fontWeight: 600, marginBottom: 16, background: stockClass.bg, color: stockClass.color }}>{stockText}</span>
        {p.description && <p style={{ color: "var(--text-mid)", fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>{p.description}</p>}
        {p.care_info && (
          <div style={{ background: "var(--green-50)", borderRadius: "var(--radius-md)", padding: 16, border: "1px solid var(--green-100)", marginBottom: 20 }}>
            <div style={{ fontWeight: 700, color: "var(--green-800)", fontSize: 14, marginBottom: 8 }}>🌿 Care Instructions</div>
            <div style={{ color: "var(--text-mid)", fontSize: 13, lineHeight: 1.7 }}>{p.care_info}</div>
          </div>
        )}
        <div style={{ display: "flex", gap: 10 }}>
          {p.stock > 0
            ? <button onClick={() => { onAddToCart(p); onClose(); }} style={{ flex: 1, padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15 }}>🛒 Add to Cart</button>
            : <button disabled style={{ flex: 1, padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", fontSize: 15, opacity: .4 }}>Out of Stock</button>}
          <button onClick={onClose} style={{ padding: "14px 18px", borderRadius: "var(--radius-md)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer" }}>✕</button>
        </div>
      </div>
    </div>
  );
}

// ─── CART PAGE ────────────────────────────────────────────────────────────────
function CartPage({ cart, setCart, setPage, showToast }) {
  const { subtotal, delivery, total } = calcTotals(cart);

  const changeQty = (idx, delta) => {
    const newCart = [...cart];
    const newQty = (newCart[idx].qty || 1) + delta;
    if (newQty < 1) {
      const removed = newCart.splice(idx, 1)[0];
      showToast(`${removed.name} removed`, "");
    } else {
      newCart[idx] = { ...newCart[idx], qty: newQty };
    }
    setCart(newCart);
    saveCart(newCart);
  };

  const removeItem = (idx) => {
    const newCart = [...cart];
    const removed = newCart.splice(idx, 1)[0];
    setCart(newCart);
    saveCart(newCart);
    showToast(`${removed.name} removed`, "");
  };

  const proceedToCheckout = async () => {
    try {
      const res = await fetch("/api/auth/profile");
      const data = await res.json();
      if (data.loggedIn && data.user) { setPage("checkout"); }
      else { setPage("login"); }
    } catch { setPage("login"); }
  };

  if (!cart.length) return (
    <div style={{ paddingBottom: "var(--bottom-nav-height)" }}>
      <div style={{ padding: "60px 20px", textAlign: "center", maxWidth: 520, margin: "0 auto" }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🛒</div>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: 20, marginBottom: 8 }}>Your cart is empty</h3>
        <p style={{ color: "var(--text-light)", fontSize: 14, marginBottom: 24 }}>Add some beautiful plants and get growing!</p>
        <button onClick={() => setPage("home")} style={{ padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15 }}>🌿 Browse Plants</button>
      </div>
    </div>
  );

  return (
    <div style={{ paddingBottom: "var(--bottom-nav-height)" }}>
      <div style={{ padding: 20, maxWidth: 640, margin: "0 auto" }}>
        {/* Items */}
        {cart.map((item, idx) => (
          <div key={idx} style={{ display: "flex", gap: 14, alignItems: "center", background: "white", borderRadius: "var(--radius-md)", padding: 14, marginBottom: 12, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)" }}>
            <div style={{ width: 64, height: 64, borderRadius: "var(--radius-sm)", background: "var(--green-50)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
              {item.image && item.image !== "default-plant.jpg"
                ? <PlantImg image={item.image} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "var(--radius-sm)" }} />
                : "🌿"}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{item.name}</div>
              <div style={{ fontSize: 10, color: "var(--text-light)", marginBottom: 4 }}>SKU: {String(item.id).slice(-8)}</div>
              <div style={{ color: "var(--green-700)", fontWeight: 600, fontSize: 15 }}>₹{item.price} each</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
                <button onClick={() => changeQty(idx, -1)} style={{ width: 28, height: 28, borderRadius: 8, border: "1.5px solid var(--border)", background: "white", cursor: "pointer", fontSize: 16, fontWeight: 600, color: "var(--green-700)" }}>−</button>
                <span style={{ fontWeight: 600, fontSize: 15, minWidth: 24, textAlign: "center" }}>{item.qty || 1}</span>
                <button onClick={() => changeQty(idx, 1)} style={{ width: 28, height: 28, borderRadius: 8, border: "1.5px solid var(--border)", background: "white", cursor: "pointer", fontSize: 16, fontWeight: 600, color: "var(--green-700)" }}>+</button>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
              <div style={{ fontWeight: 700, color: "var(--green-800)", fontSize: 16 }}>₹{(item.price * (item.qty || 1)).toFixed(0)}</div>
              <button onClick={() => removeItem(idx)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: 6, borderRadius: 8, fontSize: 18 }}>🗑</button>
            </div>
          </div>
        ))}

        {/* Summary */}
        <div style={{ background: "white", borderRadius: "var(--radius-md)", padding: 20, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)", marginTop: 16 }}>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 16 }}>Order Summary</h3>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 14 }}>
            <span>Subtotal ({cart.length} {cart.length === 1 ? "item" : "items"})</span>
            <span>₹{subtotal.toFixed(0)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 14 }}>
            <span>Delivery</span>
            <span style={{ color: delivery === 0 ? "var(--green-600)" : undefined }}>{delivery === 0 ? "🎉 FREE" : `₹${delivery}`}</span>
          </div>
          {subtotal < 499 && (
            <div style={{ fontSize: 12, color: "var(--text-light)", marginBottom: 8, background: "var(--green-50)", padding: "8px 12px", borderRadius: 8 }}>
              🌿 Add <strong>₹{(499 - subtotal).toFixed(0)}</strong> more for free delivery!
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 18, color: "var(--green-800)", borderTop: "1px solid var(--border)", paddingTop: 12, marginTop: 4 }}>
            <span>Total to Pay</span>
            <span>₹{total.toFixed(0)}</span>
          </div>
          <button onClick={proceedToCheckout} style={{ width: "100%", marginTop: 16, padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15 }}>
            Proceed to Checkout →
          </button>
          <button onClick={() => setPage("home")} style={{ width: "100%", marginTop: 10, padding: "12px 20px", borderRadius: "var(--radius-sm)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
            🌿 Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── CHECKOUT PAGE ────────────────────────────────────────────────────────────
const INDIAN_STATES = ["Andhra Pradesh","Assam","Bihar","Chhattisgarh","Delhi","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal"];

function CheckoutPage({ cart, setCart, setPage, showToast }) {
  const [step, setStep] = useState(1);
  const [placing, setPlacing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", street: "", area: "", city: "", state: "", pin: "" });

  useEffect(() => {
    fetch("/api/auth/profile").then(r => r.json()).then(d => {
      if (d.loggedIn && d.user) setForm(f => ({ ...f, name: d.user.name || "", email: d.user.email || "", phone: d.user.phone || "" }));
    }).catch(() => {});
  }, []);

  const { subtotal, delivery, total } = calcTotals(cart);

  const goToReview = () => {
    if (!form.name || !form.email || !form.phone || !form.street || !form.city || !form.state || !form.pin) return showToast("Please fill all required fields", "error");
    if (!/^\d{6}$/.test(form.pin)) return showToast("Enter valid 6-digit pincode", "error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return showToast("Enter valid email", "error");
    setStep(2);
    window.scrollTo(0, 0);
  };

  const placeOrder = async () => {
    setPlacing(true);
    const payload = {
      customer_name: form.name, customer_email: form.email, customer_phone: form.phone,
      address: { street: form.street, area: form.area, city: form.city, state: form.state, pincode: form.pin },
      total_amount: total, items: cart.map(i => ({ plant_id: i.id, quantity: i.qty || 1, price: i.price }))
    };
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.success) {
        setOrderId(data.order_id);
        saveCart([]); setCart([]);
        setShowSuccess(true);
      } else { showToast(data.message || "Failed to place order", "error"); }
    } catch { showToast("Network error. Please try again.", "error"); }
    finally { setPlacing(false); }
  };

  const inp = (id, label, type = "text", placeholder = "", extra = {}) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-mid)", marginBottom: 6 }}>{label}</label>
      <input type={type} value={form[id]} onChange={e => setForm(f => ({ ...f, [id]: e.target.value }))} placeholder={placeholder}
        style={{ width: "100%", padding: "12px 16px", border: "1.5px solid var(--border)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-body)", fontSize: 14, color: "var(--text-dark)", background: "white", outline: "none" }}
        {...extra} />
    </div>
  );

  return (
    <div style={{ paddingBottom: "var(--bottom-nav-height)" }}>
      <div style={{ padding: "16px 20px 0", maxWidth: 640, margin: "0 auto" }}>
        <div style={{ height: 4, background: "var(--border)", borderRadius: 2, marginBottom: 20 }}>
          <div style={{ height: "100%", background: "var(--green-600)", borderRadius: 2, width: step === 1 ? "50%" : "100%", transition: "width .3s" }} />
        </div>
      </div>

      {step === 1 && (
        <div style={{ padding: "0 20px 100px", maxWidth: 640, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 20 }}>📦 Delivery Address</h2>
          {inp("name", "Full Name *", "text", "Your full name")}
          {inp("email", "Email Address *", "email", "your@email.com")}
          {inp("phone", "Phone Number *", "tel", "+91 98765 43210")}
          {inp("street", "Street Address *", "text", "House no., street name")}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {inp("area", "Area / Locality", "text", "Area / Colony")}
            {inp("city", "City *", "text", "City")}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-mid)", marginBottom: 6 }}>State *</label>
              <select value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} style={{ width: "100%", padding: "12px 16px", border: "1.5px solid var(--border)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-body)", fontSize: 14, background: "white", outline: "none" }}>
                <option value="">Select State</option>
                {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            {inp("pin", "Pincode *", "text", "6-digit pincode", { maxLength: 6, inputMode: "numeric" })}
          </div>
          <button onClick={goToReview} style={{ width: "100%", padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15 }}>Review Order →</button>
        </div>
      )}

      {step === 2 && (
        <div style={{ padding: "0 20px 100px", maxWidth: 640, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 20 }}>📋 Review &amp; Place Order</h2>
          <div style={{ background: "var(--green-50)", border: "1px solid var(--green-100)", borderRadius: "var(--radius-md)", padding: 14, marginBottom: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, color: "var(--green-800)" }}>Order Summary</div>
            {cart.map((i, idx) => (
              <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                <span>{i.name} × {i.qty || 1}</span><span>₹{(i.price * (i.qty || 1)).toFixed(0)}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--text-light)", marginBottom: 4 }}>
              <span>Delivery</span><span>{delivery === 0 ? "FREE 🎉" : `₹${delivery}`}</span>
            </div>
            <div style={{ borderTop: "1px solid var(--green-200)", marginTop: 10, paddingTop: 10, display: "flex", justifyContent: "space-between", fontWeight: 800, color: "var(--green-800)" }}>
              <span>Total</span><span>₹{total.toFixed(0)}</span>
            </div>
          </div>

          <div style={{
            border: "2px solid var(--green-600)", background: "var(--green-50)",
            borderRadius: "var(--radius-md)", padding: "16px 14px", marginBottom: 20,
            display: "flex", alignItems: "center", gap: 14
          }}>
            <div style={{ fontSize: 32 }}>💵</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: "var(--green-800)" }}>Cash on Delivery</div>
              <div style={{ fontSize: 12, color: "var(--text-light)" }}>Pay in cash when your order is delivered</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => { setStep(1); window.scrollTo(0, 0); }} style={{ padding: "14px 20px", borderRadius: "var(--radius-md)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer" }}>←</button>
            <button onClick={placeOrder} disabled={placing} style={{ flex: 1, padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15, opacity: placing ? .7 : 1 }}>
              {placing ? "Placing order..." : "🌿 Place Order (COD)"}
            </button>
          </div>
        </div>
      )}

      {/* Success Modal */}
      <Modal show={showSuccess} onClose={() => {}} center>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, color: "var(--green-800)", marginBottom: 8 }}>Order Placed!</h2>
          <p style={{ color: "var(--text-mid)", fontSize: 14, marginBottom: 8 }}>
            Your order has been placed and is <strong>pending confirmation</strong>. We'll notify you once it's confirmed.
          </p>
          {orderId && <p style={{ fontWeight: 700, color: "var(--green-600)", fontSize: 16, marginBottom: 20 }}>Order ID: #{orderId}</p>}
          <button onClick={() => setPage("home")} style={{ width: "100%", padding: "12px 20px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, marginBottom: 10 }}>Continue Shopping 🌿</button>
          <button onClick={() => setPage("profile")} style={{ width: "100%", padding: "12px 20px", borderRadius: "var(--radius-md)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer", fontWeight: 600 }}>View My Orders</button>
        </div>
      </Modal>
    </div>
  );
}

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
function LoginPage({ setPage, showToast }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [sending, setSending] = useState(false); const [verifying, setVerifying] = useState(false);
  const [timer, setTimer] = useState(0);
  const timerRef = useRef(null);
  const inputRefs = useRef([]);

  const startTimer = () => {
    let s = 60; setTimer(s);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => { s--; setTimer(s); if (s <= 0) clearInterval(timerRef.current); }, 1000);
  };

  // Accepts 10-digit Indian mobile numbers, optionally prefixed with +91/91/0
  const isValidPhone = (val) => {
    if (!val) return false;
    const digits = val.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    return /^[6-9]\d{9}$/.test(digits);
  };

  const sendOTP = async () => {
    if (!name.trim()) return showToast("Please enter your name", "error");
    if (!email) return showToast("Please enter your email", "error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showToast("Invalid email address", "error");
    if (!phone.trim()) return showToast("Mobile number is required", "error");
    if (!isValidPhone(phone)) return showToast("Enter a valid 10-digit mobile number", "error");
    setSending(true);
    try {
      const res = await fetch("/api/auth/send-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, phone }) });
      const data = await res.json();
      if (data.success) { setStep(2); startTimer(); if (data.dev_otp) showToast(`Dev OTP: ${data.dev_otp}`, "success"); else showToast("OTP sent to your email!", "success"); }
      else showToast(data.message || "Failed to send OTP", "error");
    } catch { showToast("Network error. Please try again.", "error"); }
    finally { setSending(false); }
  };

  const verifyOTP = async () => {
    const code = otp.join("");
    if (code.length !== 6) return showToast("Enter complete 6-digit OTP", "error");
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, otp: code, name, phone }) });
      const data = await res.json();
      if (data.success) { showToast("Login successful! 🎉", "success"); setTimeout(() => setPage("home"), 800); }
      else { showToast(data.message || "Invalid OTP", "error"); setOtp(["", "", "", "", "", ""]); inputRefs.current[0]?.focus(); }
    } catch { showToast("Network error", "error"); }
    finally { setVerifying(false); }
  };

  const handleOtpInput = (idx, val) => {
    const v = val.toString().slice(-1);
    const newOtp = [...otp]; newOtp[idx] = v; setOtp(newOtp);
    if (v && idx < 5) inputRefs.current[idx + 1]?.focus();
    if (idx === 5 && v) setTimeout(verifyOTP, 100);
  };

  const handleOtpKey = (idx, e) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) inputRefs.current[idx - 1]?.focus();
  };

  return (
    <div style={{ paddingBottom: "var(--bottom-nav-height)", minHeight: "calc(100vh - var(--nav-height))", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px 20px" }}>
      <div style={{ background: "white", borderRadius: "var(--radius-lg)", padding: "32px 24px", width: "100%", maxWidth: 420, boxShadow: "var(--shadow-lg)", border: "1px solid var(--border)" }}>
        {step === 1 ? (
          <>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 48 }}>🌿</div>
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, color: "var(--green-800)", margin: "8px 0 4px" }}>Welcome Back</h2>
              <p style={{ color: "var(--text-light)", fontSize: 14 }}>Sign in or create your account</p>
            </div>
            {[["Your Name *", name, setName, "text", "Enter your name"], ["Email Address *", email, setEmail, "email", "Enter your e-mail"], ["Mobile Number *", phone, setPhone, "tel", "Enter your Phone Number"]].map(([label, val, setter, type, ph]) => (
              <div key={label} style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text-mid)", marginBottom: 6 }}>{label}</label>
                <input type={type} value={val} onChange={e => setter(e.target.value)} placeholder={ph}
                  {...(label.startsWith("Mobile") ? { maxLength: 10, inputMode: "numeric" } : {})}
                  style={{ width: "100%", padding: "12px 16px", border: "1.5px solid var(--border)", borderRadius: "var(--radius-sm)", fontFamily: "var(--font-body)", fontSize: 14, outline: "none" }} />
              </div>
            ))}
            <button onClick={sendOTP} disabled={sending} style={{ width: "100%", padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15, opacity: sending ? .7 : 1 }}>
              {sending ? "Sending..." : "Send OTP 📧"}
            </button>
            <p style={{ textAlign: "center", marginTop: 16, fontSize: 12, color: "var(--text-light)" }}>We'll send a 6-digit code to your email. No password needed!</p>
          </>
        ) : (
          <>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ fontSize: 48 }}>📧</div>
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, color: "var(--green-800)", margin: "8px 0 4px" }}>Check Your Email</h2>
              <p style={{ color: "var(--text-light)", fontSize: 14 }}>Code sent to {email}</p>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", margin: "16px 0" }}>
              {otp.map((digit, idx) => (
                <input key={idx} ref={el => inputRefs.current[idx] = el} type="number" value={digit} onChange={e => handleOtpInput(idx, e.target.value)} onKeyDown={e => handleOtpKey(idx, e)} maxLength={1} inputMode="numeric"
                  style={{ width: 48, height: 56, border: "2px solid var(--border)", borderRadius: "var(--radius-sm)", textAlign: "center", fontSize: 22, fontWeight: 700, color: "var(--green-800)", outline: "none", fontFamily: "var(--font-body)" }} />
              ))}
            </div>
            <button onClick={verifyOTP} disabled={verifying} style={{ width: "100%", padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15, opacity: verifying ? .7 : 1 }}>
              {verifying ? "Verifying..." : "Verify & Login ✓"}
            </button>
            <p style={{ textAlign: "center", marginTop: 12, fontSize: 13, color: "var(--text-light)" }}>
              Didn't receive? {timer > 0 ? `Resend in ${timer}s` : <button onClick={sendOTP} style={{ background: "none", border: "none", color: "var(--green-600)", cursor: "pointer", fontWeight: 600 }}>Resend OTP</button>}
            </p>
            <button onClick={() => setStep(1)} style={{ background: "none", border: "none", color: "var(--text-light)", cursor: "pointer", width: "100%", textAlign: "center", marginTop: 8, fontSize: 13 }}>← Change email</button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── CHAT PAGE ────────────────────────────────────────────────────────────────
function ChatPage({ showToast }) {
  const [messages, setMessages] = useState([{ id: 0, text: "👋 Hi! I'm your **GreenRootHub Plant Care Assistant**.\n\nAsk me anything about 🌱 plants, 🪴 gardening, watering, pest control, or our products!\n\n*I'm here to help your plants thrive.*", sender: "bot" }]);
  const [input, setInput] = useState(""); const [typing, setTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [history, setHistory] = useState([]);
  const messagesEnd = useRef(null);

  const scrollBottom = () => setTimeout(() => messagesEnd.current?.scrollIntoView({ behavior: "smooth" }), 50);

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || typing) return;
    setInput(""); setShowSuggestions(false);
    const userMsg = { id: Date.now(), text: msg, sender: "user" };
    setMessages(m => [...m, userMsg]);
    const newHistory = [...history, { role: "user", content: msg }];
    setHistory(newHistory);
    setTyping(true); scrollBottom();
    try {
      const res = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: msg, context: newHistory.slice(-6) }) });
      const data = await res.json();
      setTyping(false);
      if (data.success) {
        setMessages(m => [...m, { id: Date.now(), text: data.reply, sender: "bot" }]);
        setHistory(h => [...h, { role: "assistant", content: data.reply }]);
      } else { setMessages(m => [...m, { id: Date.now(), text: "Sorry, I had trouble responding. Please try again! 🌱", sender: "bot" }]); }
    } catch { setTyping(false); setMessages(m => [...m, { id: Date.now(), text: "Oops! Something went wrong. Check your connection and try again.", sender: "bot" }]); }
    scrollBottom();
  };

  const formatText = (text) => text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");

  const suggestions = ["💧 Watering tips", "🪴 Money Plant care", "🟡 Yellow leaves", "🐛 Pest control", "🏠 Indoor plants", "🛍️ Products"];

  return (
    <div style={{
      display: "flex", flexDirection: "column",
      height: "calc(100vh - var(--nav-height) - var(--bottom-nav-height))",
      maxHeight: "calc(100dvh - var(--nav-height) - var(--bottom-nav-height))"
    }}>
      <div style={{ background: "var(--green-800)", color: "white", padding: "14px 20px", display: "flex", alignItems: "center", gap: 12, justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--green-600)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🤖</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Plant Care Assistant</div>
            <div style={{ fontSize: 12, opacity: .75 }}>🟢 Online · AI-powered</div>
          </div>
        </div>
        <button onClick={() => { if (confirm("Clear chat history?")) { setMessages([{ id: 0, text: "👋 Hi! I'm your **GreenRootHub Plant Care Assistant**.\n\nAsk me anything!", sender: "bot" }]); setShowSuggestions(true); setHistory([]); } }} style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,.7)", fontSize: 18 }}>🗑</button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12, background: "var(--cream)" }}>
        {messages.map(m => (
          <div key={m.id} style={{ maxWidth: "80%", padding: "12px 16px", borderRadius: 18, fontSize: 14, lineHeight: 1.5, animation: "bubbleIn .3s ease",
            background: m.sender === "user" ? "var(--green-700)" : "white",
            color: m.sender === "user" ? "white" : "var(--text-dark)",
            alignSelf: m.sender === "user" ? "flex-end" : "flex-start",
            borderBottomRightRadius: m.sender === "user" ? 4 : 18,
            borderBottomLeftRadius: m.sender === "bot" ? 4 : 18,
            boxShadow: m.sender === "bot" ? "var(--shadow-sm)" : undefined,
            border: m.sender === "bot" ? "1px solid var(--border)" : undefined
          }} dangerouslySetInnerHTML={{ __html: formatText(m.text) }} />
        ))}
        {showSuggestions && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "4px 0" }}>
            {suggestions.map(s => (
              <button key={s} onClick={() => sendMessage(s.replace(/^[^\s]+ /, ""))} style={{ padding: "8px 16px", borderRadius: 50, border: "1.5px solid var(--border)", background: "white", color: "var(--text-mid)", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>{s}</button>
            ))}
          </div>
        )}
        {typing && (
          <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "12px 16px", background: "white", borderRadius: 18, borderBottomLeftRadius: 4, width: "fit-content", boxShadow: "var(--shadow-sm)" }}>
            {[0, .2, .4].map((d, i) => <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--green-400)", animation: `typing 1.4s ${d}s infinite` }} />)}
          </div>
        )}
        <div ref={messagesEnd} />
      </div>

      <div style={{ background: "white", borderTop: "1px solid var(--border)", padding: "12px 16px", display: "flex", gap: 10, alignItems: "center" }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
          placeholder="Ask about plants or gardening..." maxLength={300}
          style={{ flex: 1, border: "1.5px solid var(--border)", borderRadius: 24, padding: "10px 16px", fontFamily: "var(--font-body)", fontSize: 14, outline: "none" }} />
        <button onClick={() => sendMessage()} disabled={typing} style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--green-700)", color: "white", border: "none", fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>➤</button>
      </div>
    </div>
  );
}

// ─── IDENTIFY PAGE ────────────────────────────────────────────────────────────
function IdentifyPage({ setPage, showToast }) {
  const [screen, setScreen] = useState("upload"); // upload | analyzing | result | fallback | estimate
  const [result, setResult] = useState(null);
  const [fallbackData, setFallbackData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [estimate, setEstimate] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [analyzeText, setAnalyzeText] = useState("Analyzing plant 🌱");
  const fileRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast("Image too large. Max 5MB.", "error"); return; }
    const reader = new FileReader();
    reader.onload = e => setPreviewUrl(e.target.result);
    reader.readAsDataURL(file);
    setScreen("analyzing");
    uploadAndIdentify(file);
  };

  const uploadAndIdentify = async (file) => {
    const texts = ["Analyzing plant 🌱", "Scanning leaf patterns...", "Checking plant database...", "Almost there!"];
    let idx = 0;
    const interval = setInterval(() => { idx = (idx + 1) % texts.length; setAnalyzeText(texts[idx]); }, 1500);
    const formData = new FormData(); formData.append("image", file);
    try {
      const res = await fetch("/api/ai/identify", { method: "POST", body: formData });
      clearInterval(interval);
      const data = await res.json();
      if (data.success && !data.fallback) { setResult(data); setScreen("result"); }
      else if (data.fallback && data.questions) { setFallbackData(data.questions); setAnswers({}); setScreen("fallback"); }
      else { showToast("Could not identify plant. Try another photo.", "error"); setScreen("upload"); }
    } catch { clearInterval(interval); showToast("Network error. Please try again.", "error"); setScreen("upload"); }
  };

  const tryExample = (type) => {
    const examples = {
      leaf: { plant_name: "Peace Lily", scientific_name: "Spathiphyllum wallisii", confidence: 88, care_tips: "Water once a week. Keep in indirect light. Mist leaves occasionally for humidity.", description: "Peace Lily is a popular houseplant known for its white flowers and glossy green leaves" },
      flower: { plant_name: "Marigold", scientific_name: "Tagetes", confidence: 92, care_tips: "Water regularly but avoid waterlogging. Needs full sun (6+ hours). Deadhead spent flowers.", description: "Marigolds are vibrant orange-yellow flowers that repel pests and attract pollinators" },
      succulent: { plant_name: "Aloe Vera", scientific_name: "Aloe barbadensis", confidence: 95, care_tips: "Water every 2–3 weeks. Needs bright indirect light. Well-draining cactus soil essential.", description: "Aloe Vera is a succulent plant with thick fleshy leaves containing medicinal gel" }
    };
    setPreviewUrl(null); setScreen("analyzing");
    setTimeout(() => { setResult(examples[type]); setScreen("result"); }, 2000);
  };

  const submitAnswers = async () => {
    if (fallbackData && fallbackData.some(q => !answers[q.id])) { showToast("Please answer all questions", "error"); return; }
    try {
      const res = await fetch("/api/ai/estimate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers }) });
      const data = await res.json();
      setEstimate(data); setScreen("estimate");
    } catch { showToast("Failed to estimate. Please try again.", "error"); }
  };

  const reset = () => { setScreen("upload"); setResult(null); setPreviewUrl(null); if (fileRef.current) fileRef.current.value = ""; };

  return (
    <div style={{ paddingBottom: "var(--bottom-nav-height)" }}>
      <div style={{ background: "linear-gradient(135deg, var(--green-900), var(--green-700))", padding: "32px 20px", textAlign: "center", color: "white" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔬</div>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 24, marginBottom: 8 }}>Plant Identification</h1>
        <p style={{ fontSize: 14, opacity: .85 }}>Upload a clear photo of your plant's leaf or flower.<br />Our AI will identify it and give you care tips!</p>
      </div>

      {screen === "upload" && (
        <div>
          <div onClick={() => fileRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type.startsWith("image/")) handleFile(f); }}
            style={{ border: "2px dashed var(--green-400)", borderRadius: "var(--radius-lg)", padding: "40px 20px", textAlign: "center", background: "var(--green-50)", cursor: "pointer", margin: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📸</div>
            <h3 style={{ fontSize: 16, color: "var(--green-800)", marginBottom: 6 }}>Upload Plant Photo</h3>
            <p style={{ fontSize: 13, color: "var(--text-light)" }}>Tap to select or drag & drop<br />JPEG, PNG, WebP · Max 5MB</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFile(e.target.files[0])} />

          <div style={{ padding: "0 20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
              <span style={{ fontSize: 12, color: "var(--text-light)" }}>or try an example</span>
              <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 20 }}>
              {[["🍃", "leaf", "Green Leaf"], ["🌸", "flower", "Flower"], ["🌵", "succulent", "Succulent"]].map(([icon, type, label]) => (
                <div key={type} onClick={() => tryExample(type)} style={{ background: "white", borderRadius: "var(--radius-md)", padding: 12, textAlign: "center", boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)", cursor: "pointer" }}>
                  <div style={{ fontSize: 28 }}>{icon}</div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginTop: 4 }}>{label}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "var(--green-50)", borderRadius: "var(--radius-md)", padding: 16, border: "1px solid var(--green-100)" }}>
              <div style={{ fontWeight: 700, color: "var(--green-800)", fontSize: 13, marginBottom: 8 }}>📸 Photo Tips</div>
              <div style={{ fontSize: 12, color: "var(--text-mid)", lineHeight: 1.8 }}>
                ✅ Capture a single leaf clearly<br />✅ Good lighting, no shadows<br />✅ Focus on the plant, not background<br />❌ Avoid blurry or far-away shots
              </div>
            </div>
          </div>
        </div>
      )}

      {screen === "analyzing" && (
        <div style={{ textAlign: "center", padding: "48px 20px" }}>
          <div style={{ width: 80, height: 80, border: "4px solid var(--green-100)", borderTopColor: "var(--green-600)", borderRadius: "50%", animation: "spin .8s linear infinite", margin: "0 auto 24px" }} />
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--green-800)", marginBottom: 8 }}>{analyzeText}</h3>
          <p style={{ color: "var(--text-light)", fontSize: 13 }}>Using free AI mode · Please wait...</p>
          {previewUrl && <img src={previewUrl} alt="Preview" style={{ width: 120, height: 120, objectFit: "cover", borderRadius: "var(--radius-md)", marginTop: 20, border: "2px solid rgba(255,255,255,.3)" }} />}
        </div>
      )}

      {screen === "result" && result && (
        <div>
          <div style={{ background: "white", borderRadius: "var(--radius-md)", padding: 20, margin: 16, boxShadow: "var(--shadow-md)", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{ fontSize: 48 }}>🌿</div>
              <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "var(--green-800)", marginBottom: 2 }}>{result.plant_name}</h2>
                {result.scientific_name && result.scientific_name !== result.plant_name && <div style={{ fontSize: 13, color: "var(--text-light)", fontStyle: "italic" }}>{result.scientific_name}</div>}
              </div>
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-mid)" }}>Identification Confidence</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: result.confidence >= 80 ? "var(--green-600)" : result.confidence >= 60 ? "#d97706" : "#ef4444" }}>{result.confidence}%</span>
              </div>
              <div style={{ background: "var(--green-100)", borderRadius: 50, height: 8, overflow: "hidden" }}>
                <div style={{ height: "100%", borderRadius: 50, width: `${result.confidence}%`, background: "linear-gradient(90deg, var(--green-600), var(--green-400))", transition: "width .6s ease" }} />
              </div>
            </div>
            {result.description && <p style={{ color: "var(--text-mid)", fontSize: 14, lineHeight: 1.7, marginBottom: 16 }}>{result.description}</p>}
            <div style={{ background: "var(--green-50)", borderRadius: "var(--radius-md)", padding: 16, border: "1px solid var(--green-100)", marginBottom: 16 }}>
              <div style={{ fontWeight: 700, color: "var(--green-800)", fontSize: 14, marginBottom: 8 }}>🌱 Care Tips</div>
              <div style={{ color: "var(--text-mid)", fontSize: 13, lineHeight: 1.7 }}>{result.care_tips}</div>
            </div>
            <div style={{ background: "var(--green-50)", borderRadius: "var(--radius-sm)", padding: 12, textAlign: "center", border: "1px solid var(--green-100)" }}>
              <div style={{ fontSize: 13, color: "var(--green-800)", marginBottom: 8 }}>🛍️ Find similar plants in our store!</div>
              <button onClick={() => setPage("home")} style={{ padding: "8px 14px", borderRadius: "var(--radius-sm)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>Shop {result.plant_name}</button>
            </div>
          </div>
          <div style={{ padding: "0 20px 20px" }}>
            <button onClick={reset} style={{ width: "100%", padding: "12px 20px", borderRadius: "var(--radius-sm)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>🔄 Identify Another Plant</button>
          </div>
        </div>
      )}

      {screen === "fallback" && fallbackData && (
        <div style={{ padding: 20 }}>
          <div style={{ background: "var(--green-50)", borderRadius: "var(--radius-md)", padding: 16, marginBottom: 20, textAlign: "center", border: "1px solid var(--green-100)" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🌿</div>
            <h3 style={{ color: "var(--green-800)", fontSize: 16, marginBottom: 4 }}>Let's figure it out together!</h3>
            <p style={{ fontSize: 13, color: "var(--text-light)" }}>Answer a few questions and we'll estimate your plant type</p>
          </div>
          {fallbackData.map((q, qi) => (
            <div key={q.id} style={{ background: "white", borderRadius: "var(--radius-md)", padding: 16, marginBottom: 12, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)" }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text-dark)", marginBottom: 12 }}>{qi + 1}. {q.question}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {q.options.map(opt => (
                  <label key={opt} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", padding: "8px 12px", border: `1.5px solid ${answers[q.id] === opt ? "var(--green-600)" : "var(--border)"}`, borderRadius: "var(--radius-sm)", background: answers[q.id] === opt ? "var(--green-50)" : "white" }}>
                    <input type="radio" name={`q_${q.id}`} value={opt} checked={answers[q.id] === opt} onChange={() => setAnswers(a => ({ ...a, [q.id]: opt }))} style={{ accentColor: "var(--green-600)" }} />
                    <span style={{ fontSize: 13 }}>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button onClick={submitAnswers} style={{ width: "100%", padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15, marginBottom: 10 }}>🔍 Estimate Plant Type</button>
          <button onClick={reset} style={{ width: "100%", padding: "12px 20px", borderRadius: "var(--radius-sm)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>Try Another Photo</button>
        </div>
      )}

      {screen === "estimate" && estimate && (
        <div style={{ padding: 20 }}>
          <div style={{ background: "white", borderRadius: "var(--radius-md)", padding: 20, boxShadow: "var(--shadow-md)", border: "1px solid var(--border)" }}>
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>🌿</div>
              <div style={{ fontSize: 11, color: "var(--green-600)", fontWeight: 600, background: "var(--green-50)", display: "inline-block", padding: "3px 12px", borderRadius: 50, marginBottom: 8 }}>AI Estimate</div>
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "var(--green-800)" }}>{estimate.primary}</h2>
              <div style={{ fontSize: 13, color: "var(--text-light)" }}>~{estimate.confidence}% match</div>
            </div>
            {estimate.suggestions?.length > 1 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-mid)", marginBottom: 8 }}>Other possibilities:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {estimate.suggestions.slice(1).map(s => <span key={s} style={{ display: "inline-block", padding: "4px 12px", borderRadius: 50, fontSize: 12, fontWeight: 600, background: "var(--green-100)", color: "var(--green-700)" }}>{s}</span>)}
                </div>
              </div>
            )}
            <div style={{ background: "var(--green-50)", borderRadius: "var(--radius-md)", padding: 16, border: "1px solid var(--green-100)", marginBottom: 16 }}>
              <div style={{ fontWeight: 700, color: "var(--green-800)", fontSize: 14, marginBottom: 8 }}>🌱 Suggested Care Tips</div>
              <div style={{ color: "var(--text-mid)", fontSize: 13, lineHeight: 1.7 }}>{estimate.care_tips}</div>
            </div>
            <div style={{ textAlign: "center", marginTop: 16 }}>
              <button onClick={() => setPage("chat")} style={{ padding: "8px 14px", borderRadius: "var(--radius-sm)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>🤖 Ask Plant AI for more help</button>
            </div>
          </div>
          <button onClick={reset} style={{ width: "100%", padding: "12px 20px", borderRadius: "var(--radius-sm)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer", fontWeight: 600, fontSize: 14, marginTop: 12 }}>🔄 Try Again with Photo</button>
        </div>
      )}
    </div>
  );
}

// ─── PROFILE PAGE ─────────────────────────────────────────────────────────────
function ProfilePage({ setPage, showToast }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState(null);
  const [showOrders, setShowOrders] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const STATUS_BADGE = {
    pending:   { bg: "#fef3c7", color: "#d97706" },
    confirmed: { bg: "var(--green-100)", color: "var(--green-700)" },
    rejected:  { bg: "#fee2e2", color: "#dc2626" },
    shipped:   { bg: "#dbeafe", color: "#2563eb" },
    delivered: { bg: "#d1fae5", color: "#065f46" },
    cancelled: { bg: "#f1f5f9", color: "#64748b" },
  };
  const STATUS_LABEL = {
    pending:   "⏳ Pending Confirmation",
    confirmed: "✅ Confirmed",
    rejected:  "❌ Rejected",
    shipped:   "🚚 Shipped",
    delivered: "🎉 Delivered",
    cancelled: "🚫 Cancelled",
  };

  useEffect(() => {
    fetch("/api/auth/profile").then(r => r.json()).then(data => {
      if (data.loggedIn && data.user) setUser(data.user);
      else setUser(null);
    }).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const loadOrders = async () => {
    try {
      const res = await fetch("/api/orders/my-orders");
      const data = await res.json();
      setOrders(data.orders || []);
    } catch { setOrders([]); }
  };

  const toggleOrders = () => { const next = !showOrders; setShowOrders(next); if (next && !orders) loadOrders(); };

  const cancelOrder = async (id) => {
    if (!confirm("Cancel this order? This cannot be undone.")) return;
    setBusyOrderId(id);
    try {
      const res = await fetch(`/api/orders/${id}/cancel`, { method: "POST" });
      const data = await res.json();
      if (data.success) { showToast("Order cancelled", "success"); loadOrders(); }
      else showToast(data.message || "Failed to cancel order", "error");
    } catch { showToast("Network error. Please try again.", "error"); }
    finally { setBusyOrderId(null); }
  };

  const requestCancellation = async (id) => {
    if (!confirm("Request cancellation for this order? An admin will need to approve it.")) return;
    setBusyOrderId(id);
    try {
      const res = await fetch(`/api/orders/${id}/request-cancellation`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const data = await res.json();
      if (data.success) { showToast("Cancellation requested", "success"); loadOrders(); }
      else showToast(data.message || "Failed to request cancellation", "error");
    } catch { showToast("Network error. Please try again.", "error"); }
    finally { setBusyOrderId(null); }
  };

  const doLogout = async () => {
    if (!confirm("Are you sure you want to logout?")) return;
    try { await fetch("/api/auth/logout", { method: "POST" }); } catch {}
    showToast("Logged out"); setTimeout(() => setPage("home"), 600);
  };

  if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: 48 }}><div style={{ width: 36, height: 36, border: "3px solid var(--green-200)", borderTopColor: "var(--green-600)", borderRadius: "50%", animation: "spin .8s linear infinite" }} /></div>;

  if (!user) return (
    <div style={{ paddingBottom: "var(--bottom-nav-height)" }}>
      <div style={{ padding: "72px 20px", textAlign: "center" }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>🌿</div>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: 20, marginBottom: 8 }}>Welcome to GreenRootHub</h3>
        <p style={{ color: "var(--text-light)", fontSize: 14, marginBottom: 24 }}>Login to track your orders and save your details.</p>
        <button onClick={() => setPage("login")} style={{ padding: "14px 28px", borderRadius: "var(--radius-md)", background: "var(--green-700)", color: "white", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 15 }}>Login / Sign Up</button>
      </div>
    </div>
  );

  const menuItem = (icon, label, onClick) => (
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", background: "white", borderBottom: "1px solid var(--border)", cursor: "pointer" }}>
      <span style={{ fontSize: 22, width: 24, textAlign: "center" }}>{icon}</span>
      <span style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>{label}</span>
      <span style={{ color: "var(--text-light)", fontSize: 18 }}>›</span>
    </div>
  );

  return (
    <div style={{ paddingBottom: "var(--bottom-nav-height)" }}>
      <div style={{ background: "linear-gradient(135deg, var(--green-800), var(--green-600))", padding: "32px 20px", textAlign: "center", color: "white" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: "rgba(255,255,255,.25)", backdropFilter: "blur(8px)", border: "3px solid rgba(255,255,255,.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, margin: "0 auto 16px" }}>
          {(user.name || "G").charAt(0).toUpperCase()}
        </div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{user.name || "Plant Lover"}</div>
        <div style={{ fontSize: 14, opacity: .8 }}>{user.email}</div>
        {user.phone && <div style={{ fontSize: 12, opacity: .7, marginTop: 2 }}>📱 {user.phone}</div>}
      </div>

      <div style={{ background: "white", marginBottom: 8, borderBottom: "1px solid var(--border)" }}>
        <div onClick={toggleOrders} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", cursor: "pointer" }}>
          <span style={{ fontSize: 22, width: 24, textAlign: "center" }}>📦</span>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>My Orders</span>
          <span style={{ color: "var(--text-light)", fontSize: 18 }}>{showOrders ? "⌄" : "›"}</span>
        </div>
      </div>

      {showOrders && (
        <div style={{ background: "var(--cream)", padding: "16px 20px", borderBottom: "8px solid var(--border)" }}>
          {!orders ? (
            <div style={{ display: "flex", justifyContent: "center", padding: 24 }}><div style={{ width: 28, height: 28, border: "3px solid var(--green-200)", borderTopColor: "var(--green-600)", borderRadius: "50%", animation: "spin .8s linear infinite" }} /></div>
          ) : orders.length === 0 ? (
            <div style={{ textAlign: "center", padding: "28px 0" }}>
              <div style={{ fontSize: 48, marginBottom: 8 }}>📦</div>
              <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 8 }}>No orders yet</h3>
              <button onClick={() => setPage("home")} style={{ padding: "8px 14px", background: "var(--green-700)", color: "white", border: "none", borderRadius: "var(--radius-sm)", cursor: "pointer", fontWeight: 600, fontSize: 13 }}>Shop Now</button>
            </div>
          ) : orders.map(o => {
            const badge = STATUS_BADGE[o.status] || STATUS_BADGE.pending;
            const isBusy = busyOrderId === o._id;
            return (
              <div key={o._id} style={{ background: "white", borderRadius: "var(--radius-md)", padding: 16, marginBottom: 12, boxShadow: "var(--shadow-sm)", border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--text-light)" }}>Order #{String(o._id).slice(-8)} · {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                    <div style={{ fontWeight: 700, fontSize: 16, color: "var(--text-dark)", marginTop: 2 }}>₹{o.total_amount}</div>
                  </div>
                  <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 50, fontSize: 11, fontWeight: 700, textTransform: "uppercase", background: badge.bg, color: badge.color }}>{STATUS_LABEL[o.status] || o.status}</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--text-mid)", marginBottom: 6 }}>{(o.items || []).map(i => `${i.plant_name} × ${i.quantity}`).join(" · ")}</div>
                <div style={{ fontSize: 12, color: "var(--text-light)", marginBottom: o.cancellation_requested || ["pending", "confirmed", "shipped"].includes(o.status) ? 10 : 0 }}>💵 Cash on Delivery</div>

                {o.cancellation_requested ? (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#fef3c7", color: "#d97706", padding: "5px 12px", borderRadius: 50, fontSize: 11, fontWeight: 700 }}>⏳ Cancellation Requested · Awaiting admin approval</div>
                ) : o.status === "pending" ? (
                  <button onClick={() => cancelOrder(o._id)} disabled={isBusy} style={{ padding: "7px 14px", borderRadius: "var(--radius-sm)", background: "transparent", color: "#dc2626", border: "1.5px solid #fca5a5", cursor: "pointer", fontWeight: 600, fontSize: 12, opacity: isBusy ? .6 : 1 }}>
                    {isBusy ? "Cancelling…" : "✕ Cancel Order"}
                  </button>
                ) : ["confirmed", "shipped"].includes(o.status) ? (
                  <button onClick={() => requestCancellation(o._id)} disabled={isBusy} style={{ padding: "7px 14px", borderRadius: "var(--radius-sm)", background: "transparent", color: "var(--green-700)", border: "1.5px solid var(--green-600)", cursor: "pointer", fontWeight: 600, fontSize: 12, opacity: isBusy ? .6 : 1 }}>
                    {isBusy ? "Requesting…" : "Request Cancellation"}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ background: "white", marginBottom: 8 }}>
        {menuItem("🛒", "My Cart", () => setPage("cart"))}
        <div onClick={() => setShowContact(!showContact)} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", cursor: "pointer" }}>
          <span style={{ fontSize: 22, width: 24, textAlign: "center" }}>📞</span>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 500 }}>Contact Us</span>
          <span style={{ color: "var(--text-light)", fontSize: 18 }}>{showContact ? "⌄" : "›"}</span>
        </div>
      </div>

      {showContact && (
        <div style={{ background: "var(--cream)", padding: "16px 20px", borderBottom: "8px solid var(--border)" }}>
          <div style={{ background: "white", borderRadius: "var(--radius-md)", padding: 20, boxShadow: "var(--shadow-sm)" }}>
            <p style={{ color: "var(--text-mid)", fontSize: 14, lineHeight: 1.8, marginBottom: 16 }}>GreenRootHub is your one-stop online nursery for premium plants, seeds, and garden supplies — connecting plant lovers with certified nurseries across India.</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
              {[["500+", "Happy Customers"], ["50+", "Plant Varieties"]].map(([n, l]) => (
                <div key={l} style={{ background: "var(--green-50)", borderRadius: "var(--radius-sm)", padding: 12, textAlign: "center" }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "var(--green-800)", fontFamily: "var(--font-display)" }}>{n}</div>
                  <div style={{ fontSize: 11, color: "var(--text-light)" }}>{l}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 13, color: "var(--text-mid)", lineHeight: 2 }}>
              📧 greenroothubnursery@gmail.com<br />📱 +91 91634 94739<br />🕐 24x7 customer support<br />🚚 Delivery in 3–7 business days
            </div>
          </div>
        </div>
      )}

      <div style={{ background: "white", marginBottom: 32 }}>
        <div onClick={doLogout} style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", cursor: "pointer" }}>
          <span style={{ fontSize: 22, width: 24, textAlign: "center" }}>🚪</span>
          <span style={{ flex: 1, fontSize: 15, fontWeight: 500, color: "#ef4444" }}>Logout</span>
        </div>
      </div>
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
// ─── App Download Banner (mobile only) ───────────────────────────────────────
const APP_BANNER_KEY = "grh_app_banner_dismissed";
function AppBannerPopup() {
  const [visible, setVisible] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // Only show on mobile (<1024px) and only if not already dismissed this session
    const mobile = window.innerWidth < 1024;
    setIsMobile(mobile);
    if (mobile && !sessionStorage.getItem(APP_BANNER_KEY)) {
      // Small delay so the page loads first
      const t = setTimeout(() => setVisible(true), 900);
      return () => clearTimeout(t);
    }
  }, []);

  const dismiss = () => {
    setDismissing(true);
    sessionStorage.setItem(APP_BANNER_KEY, "1");
    setTimeout(() => setVisible(false), 300);
  };

  const handleDownload = () => {
    // Trigger APK download — update the path to your actual APK file
    const link = document.createElement("a");
    link.href = "/downloads/GreenRootHub.apk";
    link.download = "GreenRootHub.apk";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    dismiss();
  };

  if (!isMobile || !visible) return null;

  return (
    <div className={`app-banner-overlay${visible ? " visible" : ""}`} onClick={dismiss}>
      <div
        className={`app-banner-card${dismissing ? " dismissing" : ""}`}
        onClick={e => e.stopPropagation()}
      >
        <div className="app-banner-handle" />
        <div style={{ padding: "0 24px 32px" }}>
          {/* App icon + name row */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
            <div style={{
              width: 64, height: 64, borderRadius: 18, flexShrink: 0,
              background: "linear-gradient(135deg, var(--green-900) 0%, var(--green-600) 100%)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 32, boxShadow: "0 4px 16px rgba(27,67,50,0.25)"
            }}>🌿</div>
            <div>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, color: "var(--green-900)", lineHeight: 1.2 }}>
                GreenRootHub
              </div>
              <div style={{ fontSize: 13, color: "var(--text-light)", marginTop: 3 }}>
                Your pocket plant nursery 🌱
              </div>
            </div>
          </div>

          {/* Feature pills */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
            {["AI Plant ID 🔬", "Fast Delivery 🚚", "Care Tips 🤖", "Easy Orders 🛒"].map(f => (
              <span key={f} style={{
                padding: "5px 12px", borderRadius: 50, fontSize: 12, fontWeight: 500,
                background: "var(--green-50)", color: "var(--green-800)",
                border: "1px solid var(--green-100)"
              }}>{f}</span>
            ))}
          </div>

          {/* CTA buttons */}
          <button
            onClick={handleDownload}
            style={{
              width: "100%", padding: "15px", borderRadius: "var(--radius-sm)",
              background: "linear-gradient(135deg, var(--green-800), var(--green-600))",
              color: "white", border: "none", cursor: "pointer",
              fontSize: 15, fontWeight: 700, fontFamily: "var(--font-body)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              boxShadow: "0 4px 16px rgba(27,67,50,0.30)", marginBottom: 12,
              transition: "opacity .15s"
            }}
          >
            <span style={{ fontSize: 20 }}>📲</span> Download App
          </button>

          <button
            onClick={dismiss}
            style={{
              width: "100%", padding: "14px", borderRadius: "var(--radius-sm)",
              background: "var(--green-50)", color: "var(--green-800)",
              border: "1.5px solid var(--green-100)", cursor: "pointer",
              fontSize: 14, fontWeight: 600, fontFamily: "var(--font-body)"
            }}
          >
            Continue in Web
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState("home");
  const [cart, setCart] = useState(getCart);
  const [userName, setUserName] = useState(null);
  const { toasts, show: showToast } = useToast();

  // Inject global CSS once
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = GLOBAL_CSS;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  // Check auth on mount
  useEffect(() => {
    fetch("/api/auth/profile").then(r => r.json()).then(d => {
      if (d.loggedIn && d.user) setUserName(d.user.name || null);
    }).catch(() => {});
  }, [page]);

  const addToCart = useCallback((plant) => {
    const pid = plant.id || plant._id;
    if (!pid) { showToast("Couldn't add this plant — missing ID", "error"); return; }
    setCart(prev => {
      const existing = prev.find(i => i.id === pid);
      const newCart = existing
        ? prev.map(i => i.id === pid ? { ...i, qty: (i.qty || 1) + 1 } : i)
        : [...prev, { id: pid, name: plant.name, price: plant.price, image: plant.image || "", qty: 1 }];
      saveCart(newCart);
      return newCart;
    });
    showToast(`${plant.name} added to cart 🛒`, "success");
  }, [showToast]);

  const badge = cartCount(cart);

  const renderPage = () => {
    switch (page) {
      case "home": return <HomePage onAddToCart={addToCart} setPage={setPage} />;
      case "cart": return <CartPage cart={cart} setCart={setCart} setPage={setPage} showToast={showToast} />;
      case "checkout": return <CheckoutPage cart={cart} setCart={setCart} setPage={setPage} showToast={showToast} />;
      case "login": return <LoginPage setPage={setPage} showToast={showToast} />;
      case "profile": return <ProfilePage setPage={setPage} showToast={showToast} />;
      case "chat": return <ChatPage showToast={showToast} />;
      case "identify": return <IdentifyPage setPage={setPage} showToast={showToast} />;
      default: return <HomePage onAddToCart={addToCart} setPage={setPage} />;
    }
  };

  return (
    <div className="grh-shell grh-shell-vh" style={{ fontFamily: "var(--font-body)", background: "var(--cream)", minHeight: "100vh" }}>
      {/* Top navbar — spans full width on desktop via CSS grid */}
      <div className="grh-topbar">
        <Navbar page={page} setPage={setPage} cartBadge={badge} userName={userName} />
      </div>

      {/* Left sidebar — visible only on desktop (≥1024px) */}
      <DesktopSidebar page={page} setPage={setPage} cartBadge={badge} />

      {/* Main content area */}
      <main className="grh-main">{renderPage()}</main>

      {/* Bottom nav — visible only on mobile (<1024px) */}
      <div className="grh-bottom-nav" style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100 }}>
        <BottomNav page={page} setPage={setPage} cartBadge={badge} />
      </div>

      <ToastContainer toasts={toasts} />
      <AppBannerPopup />
    </div>
  );
}
