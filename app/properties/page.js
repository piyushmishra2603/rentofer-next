"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import "./page.css";

/* ───────────────────────── constants ───────────────────────── */
const BUDGET_MAX = 300000; // slider end = "no limit"
const PAGE_SIZE = 18;

const CITIES = ["Hyderabad", "Bangalore", "Mumbai", "Delhi NCR", "Chennai", "Pune", "Kolkata", "Noida", "Ahmedabad", "Gurgaon", "Kochi", "Jaipur", "Chandigarh", "Indore", "Vizag"];

const CATS = [
  { id: "all", label: "🏘️ All" },
  { id: "flat", label: "🏡 Flats & Houses" },
  { id: "pg", label: "🛏️ PG & Hostels" },
  { id: "villa", label: "🏰 Villas" },
  { id: "commercial", label: "🏢 Commercial" },
];

const EMOJI = { flat: "🏡", pg: "🛏️", villa: "🏰", commercial: "🏢" };
const BG = {
  flat: "linear-gradient(145deg,#e8ede4,#d4dcc8)",
  pg: "linear-gradient(145deg,#e8e4dc,#dcd4c8)",
  villa: "linear-gradient(145deg,#e8ece4,#d4dcc8)",
  commercial: "linear-gradient(145deg,#e4e0d8,#ccc4b8)",
};

const BHKS = ["1 RK / Studio", "1 BHK", "2 BHK", "3 BHK", "4 BHK", "4+ BHK"];
const FURNS = ["Unfurnished", "Semi-Furnished", "Fully Furnished", "Premium Furnished", "Bare Shell"];
const TENANTS = ["Family", "Working Professional", "Student", "Bachelors", "Women Only"];
const AMENS = [
  { id: "parking", label: "🅿️ Parking", keys: ["parking"] },
  { id: "power", label: "⚡ Power Backup", keys: ["power backup"] },
  { id: "lift", label: "🛗 Lift / Elevator", keys: ["lift", "elevator"] },
  { id: "security", label: "🔒 Security", keys: ["security"] },
  { id: "ac", label: "❄️ Air Conditioning", keys: ["air cond", "central ac"] },
  { id: "wifi", label: "📶 WiFi / Internet", keys: ["wifi", "internet"] },
  { id: "gym", label: "🏋️ Gym", keys: ["gym"] },
  { id: "pets", label: "🐾 Pet Friendly", keys: ["pet"] },
];

const WA_SVG = (
  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
);

const EXTRA_CSS = `
.properties-page .pp-filter-btn{display:none;align-items:center;gap:6px;padding:8px 14px;border-radius:10px;border:1.5px solid var(--div2);background:var(--white);color:var(--ink2);font:700 13px 'Nunito',sans-serif;cursor:pointer}
.properties-page .pp-close-filters{display:none}
@media(max-width:1100px){
  .properties-page .pp-filter-btn{display:inline-flex}
  .properties-page .filter-sidebar.mob-open{display:flex!important;position:fixed;top:66px;left:0;right:0;bottom:0;z-index:850;background:var(--cream);overflow-y:auto;padding:16px 16px 96px}
  .properties-page .filter-sidebar.mob-open .filter-sticky{position:static}
  .properties-page .pp-close-filters{display:block;position:fixed;left:16px;right:16px;bottom:16px;z-index:860;padding:14px;border-radius:12px;border:0;background:var(--terra);color:#fff;font:800 15px 'Nunito',sans-serif;box-shadow:0 10px 30px rgba(196,92,60,.4)}
}
.properties-page .pp-badge-owner{background:rgba(45,122,90,.18);color:#1f7a4f;border:1px solid rgba(45,122,90,.3)}
.properties-page .pp-badge-agent{background:rgba(37,99,235,.14);color:#1d4ed8;border:1px solid rgba(37,99,235,.28)}
.properties-page .pp-more{display:flex;justify-content:center;margin:30px 0 0;grid-column:1/-1}
.properties-page .pp-more button{padding:13px 32px;border-radius:12px;border:1.5px solid var(--terra-b);background:var(--terra-d);color:var(--terra);font:800 14px 'Nunito',sans-serif;cursor:pointer}
.properties-page .pp-cmp-bg{position:fixed;inset:0;z-index:1500;background:rgba(26,20,16,.55);display:flex;align-items:center;justify-content:center;padding:16px}
.properties-page .pp-cmp{background:#fff;border-radius:18px;max-width:900px;width:100%;max-height:90vh;overflow:auto;padding:22px}
.properties-page .pp-cmp table{width:100%;border-collapse:collapse;font-size:13.5px}
.properties-page .pp-cmp th,.properties-page .pp-cmp td{padding:10px 8px;border-bottom:1px solid var(--div);text-align:left;vertical-align:top}
.properties-page .pp-cmp th{width:120px;color:var(--t3);font-weight:700}
.properties-page .pp-skel{height:380px;border-radius:18px;background:linear-gradient(90deg,var(--cream2),var(--cream),var(--cream2));background-size:200% 100%;animation:ppsk 1.2s infinite}
@keyframes ppsk{to{background-position:-200% 0}}
`;

/* ───────────────────────── helpers ───────────────────────── */
const inr = (n) => Number(n || 0).toLocaleString("en-IN");

function toMs(ts) {
  try {
    if (!ts) return 0;
    if (ts.toMillis) return ts.toMillis();
    if (ts.seconds) return ts.seconds * 1000;
    const t = new Date(ts).getTime();
    return isNaN(t) ? 0 : t;
  } catch {
    return 0;
  }
}
const isRecent = (ms, days = 7) => ms > 0 && Date.now() - ms < days * 86400000;
const isRentedStatus = (s) => ["rented", "leased"].includes(String(s || "").toLowerCase());

function catOfType(type) {
  const t = String(type || "").toLowerCase();
  if (t.includes("pg") || t.includes("hostel")) return "pg";
  if (t.includes("villa")) return "villa";
  return "flat";
}

function waNumber(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 10) d = "91" + d;
  else if (d.startsWith("0")) d = "91" + d.slice(1);
  return d;
}

function mapResidential(d) {
  const created = toMs(d.createdAt);
  const img = d.coverImage || (Array.isArray(d.images) && d.images[0]) || "";
  return {
    id: d.id,
    kind: "rent",
    cat: catOfType(d.type),
    typeLabel: d.type || "Property",
    title: d.title || "Untitled property",
    city: d.city || "",
    area: d.locality || "",
    price: Number(d.price) || 0,
    monthly: Number(d.price) || 0,
    per: "month",
    deposit: Number(d.deposit) || 0,
    bhk: d.bhk || "",
    size: d.area || null,
    floor: d.floor || "",
    furnish: d.furnishing || "",
    amenities: Array.isArray(d.amenities) ? d.amenities : [],
    tenants: Array.isArray(d.preferredTenants) ? d.preferredTenants : [],
    role: String(d.postedAs || d.owner?.role || "").toLowerCase() === "agent" ? "Agent" : "Owner",
    hasVideo: Array.isArray(d.videos) && d.videos.length > 0,
    views: Number(d.views) || 0,
    created,
    img,
    phone: d.owner?.phone || "",
    whatsapp: d.owner?.whatsapp || d.owner?.phone || "",
    rented: isRentedStatus(d.status),
  };
}

function mapCommercial(d) {
  const created = toMs(d.createdAt);
  const img = d.coverPhoto || (Array.isArray(d.photos) && d.photos[0]) || "";
  const price = Number(d.price) || 0;
  const sqft = Number(String(d.sqft || "").replace(/,/g, "")) || 0;
  const perSqft = /sq/i.test(d.per || "");
  return {
    id: d.id,
    kind: "commercial",
    cat: "commercial",
    typeLabel: d.type || "Commercial",
    title: d.name || "Untitled space",
    city: d.city || "",
    area: d.area || "",
    price,
    monthly: perSqft ? price * sqft : price,
    per: perSqft ? "sq.ft / month" : "month",
    deposit: Number(d.deposit) || 0,
    bhk: "",
    size: sqft || null,
    floor: d.floor && d.floor !== "—" ? d.floor : "",
    furnish: d.furnishing === "Shell" ? "Bare Shell" : d.furnishing || (d.furnished ? "Furnished" : "Bare Shell"),
    amenities: Array.isArray(d.amenities) ? d.amenities : Array.isArray(d.tags) ? d.tags : [],
    tenants: [],
    role: String(d.postedAs || d.owner?.role || "").toLowerCase() === "agent" ? "Agent" : "Owner",
    hasVideo: false,
    views: Number(d.views) || 0,
    created,
    img,
    phone: d.owner?.phone || d.phone || "",
    whatsapp: d.owner?.whatsapp || d.owner?.phone || d.phone || "",
    rented: isRentedStatus(d.status) || d.available === false,
  };
}

function readSaved() {
  try { return JSON.parse(localStorage.getItem("sr_watchlist") || "[]"); } catch { return []; }
}

/* ───────────────────────── page ───────────────────────── */
export default function PropertiesPage() {
  const router = useRouter();

  const [items, setItems] = useState(null); // null = loading
  const [loadError, setLoadError] = useState(false);

  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [cat, setCat] = useState("all");
  const [budget, setBudget] = useState(BUDGET_MAX);
  const [bhks, setBhks] = useState([]);
  const [furns, setFurns] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [amens, setAmens] = useState([]);
  const [onlyNew, setOnlyNew] = useState(false);
  const [onlyVideo, setOnlyVideo] = useState(false);
  const [ownerOnly, setOwnerOnly] = useState(false);
  const [sort, setSort] = useState("new");
  const [view, setView] = useState("grid");
  const [shown, setShown] = useState(PAGE_SIZE);

  const [saved, setSaved] = useState([]);
  const [compare, setCompare] = useState([]);
  const [showCompare, setShowCompare] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobOpen, setMobOpen] = useState(false);
  const [navSolid, setNavSolid] = useState(false);
  const [toast, setToast] = useState(null);

  function flash(msg) {
    setToast(msg);
    clearTimeout(flash.t);
    flash.t = setTimeout(() => setToast(null), 3200);
  }

  /* initial filters from the link (home page search etc.) */
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("q")) setQ(sp.get("q"));
      const c = sp.get("city");
      if (c) setCity(c);
      const t = sp.get("type");
      if (t) setCat(catOfType(t));
      const b = Number(sp.get("budget"));
      if (b > 0) setBudget(Math.min(b, BUDGET_MAX));
      const k = sp.get("cat");
      if (k && CATS.some((x) => x.id === k)) setCat(k);
    } catch {}
    setSaved(readSaved());
  }, []);

  /* live listings */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [res, com] = await Promise.all([
          getDocs(query(collection(db, "properties"), where("approved", "==", true), limit(200))),
          getDocs(query(collection(db, "commercialProperties"), where("approved", "==", true), limit(100))).catch(() => null),
        ]);
        const rows = [];
        res.forEach((d) => rows.push(mapResidential({ id: d.id, ...d.data() })));
        if (com) com.forEach((d) => rows.push(mapCommercial({ id: d.id, ...d.data() })));
        if (!cancelled) setItems(rows.filter((r) => !r.rented));
      } catch (e) {
        console.error("Could not load listings:", e);
        if (!cancelled) { setLoadError(true); setItems([]); }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const onScroll = () => setNavSolid(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* whenever a filter changes, start again from the first page */
  useEffect(() => { setShown(PAGE_SIZE); }, [q, city, cat, budget, bhks, furns, tenants, amens, onlyNew, onlyVideo, ownerOnly, sort]);

  /* ── filtering ── */
  const filtered = useMemo(() => {
    if (!items) return [];
    const needle = q.trim().toLowerCase();
    let data = items.filter((p) => {
      if (cat !== "all" && p.cat !== cat) return false;
      if (city && p.city !== city) return false;
      if (needle && !`${p.title} ${p.area} ${p.city} ${p.typeLabel}`.toLowerCase().includes(needle)) return false;
      if (budget < BUDGET_MAX && p.monthly > budget) return false;
      if (bhks.length && !bhks.includes(p.bhk)) return false;
      if (furns.length && !furns.includes(p.furnish)) return false;
      if (tenants.length && !tenants.some((t) => p.tenants.some((x) => x.toLowerCase().includes(t.toLowerCase())))) return false;
      if (amens.length) {
        const hay = p.amenities.join(" | ").toLowerCase();
        for (const id of amens) {
          const a = AMENS.find((x) => x.id === id);
          if (!a.keys.some((k) => hay.includes(k))) return false;
        }
      }
      if (onlyNew && !isRecent(p.created)) return false;
      if (onlyVideo && !p.hasVideo) return false;
      if (ownerOnly && p.role !== "Owner") return false;
      return true;
    });
    data = [...data];
    if (sort === "price_asc") data.sort((a, b) => a.monthly - b.monthly);
    else if (sort === "price_desc") data.sort((a, b) => b.monthly - a.monthly);
    else if (sort === "views") data.sort((a, b) => b.views - a.views);
    else data.sort((a, b) => b.created - a.created);
    return data;
  }, [items, q, city, cat, budget, bhks, furns, tenants, amens, onlyNew, onlyVideo, ownerOnly, sort]);

  /* real counts for tabs and checkboxes */
  const counts = useMemo(() => {
    const c = { all: 0, flat: 0, pg: 0, villa: 0, commercial: 0, bhk: {}, furn: {}, tenant: {} };
    (items || []).forEach((p) => {
      c.all++; c[p.cat]++;
      if (p.bhk) c.bhk[p.bhk] = (c.bhk[p.bhk] || 0) + 1;
      if (p.furnish) c.furn[p.furnish] = (c.furn[p.furnish] || 0) + 1;
      p.tenants.forEach((t) => TENANTS.forEach((n) => { if (t.toLowerCase().includes(n.toLowerCase())) c.tenant[n] = (c.tenant[n] || 0) + 1; }));
    });
    return c;
  }, [items]);

  const cityCount = useMemo(() => new Set((items || []).map((p) => p.city).filter(Boolean)).size, [items]);

  const activeFilters = !!(q.trim() || city || cat !== "all" || budget < BUDGET_MAX || bhks.length || furns.length || tenants.length || amens.length || onlyNew || onlyVideo || ownerOnly);

  function resetAll() {
    setQ(""); setCity(""); setCat("all"); setBudget(BUDGET_MAX);
    setBhks([]); setFurns([]); setTenants([]); setAmens([]);
    setOnlyNew(false); setOnlyVideo(false); setOwnerOnly(false); setSort("new");
  }

  const toggleIn = (list, setList, v) => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function toggleSave(e, id) {
    e.stopPropagation();
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem("sr_watchlist", JSON.stringify(next)); } catch {}
    flash(next.includes(id) ? "❤️ Saved on this device" : "💔 Removed from saved");
  }

  function toggleCompare(e, id) {
    e.stopPropagation();
    if (compare.includes(id)) { setCompare(compare.filter((x) => x !== id)); return; }
    if (compare.length >= 3) { flash("⚠️ You can compare up to 3 properties"); return; }
    setCompare([...compare, id]);
  }

  const detailHref = (p) => (p.kind === "commercial" ? `/commercial-detail?id=${encodeURIComponent(p.id)}` : `/property-detail?id=${encodeURIComponent(p.id)}`);
  const cmpItems = compare.map((id) => (items || []).find((p) => p.id === id)).filter(Boolean);

  const Check = ({ on, label, count, onClick }) => (
    <div className={`fcheck ${on ? "on" : ""}`} onClick={onClick}>
      <div className="fcheck-box">{on ? "✓" : ""}</div>
      <span className="fcheck-lbl">{label}</span>
      {count !== undefined && <span className="fcheck-count">{count}</span>}
    </div>
  );
  const Toggle = ({ on, label, onClick }) => (
    <div className={`ftoggle ${on ? "on" : ""}`} onClick={onClick}>
      <span className="ftoggle-lbl">{label}</span><div className="ftoggle-sw" />
    </div>
  );

  const pct = ((budget - 2000) / (BUDGET_MAX - 2000)) * 100;
  const budgetLabel = budget >= BUDGET_MAX ? "Any budget" : "₹" + inr(budget);

  return (
    <div className="properties-page">
      <style>{EXTRA_CSS}</style>
      <div className="bg-texture" />

      {toast && <div className="toast" style={{ display: "block" }}>{toast}</div>}

      {/* COMPARE BAR */}
      <div className={`compare-bar ${compare.length ? "show" : ""}`}>
        <div style={{ fontFamily: "'DM Serif Display',serif", fontSize: 16, color: "var(--ink)", flexShrink: 0 }}>Compare</div>
        <div className="cb-slots">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`cb-slot ${cmpItems[i] ? "filled" : ""}`}>{cmpItems[i] ? cmpItems[i].title.slice(0, 26) + (cmpItems[i].title.length > 26 ? "…" : "") : "+ Add property"}</div>
          ))}
        </div>
        <button className="cb-compare-btn" onClick={() => (cmpItems.length >= 2 ? setShowCompare(true) : flash("Add at least 2 properties to compare"))}>Compare Now →</button>
        <button className="cb-close" onClick={() => setCompare([])}>✕ Clear</button>
      </div>

      {showCompare && (
        <div className="pp-cmp-bg" onClick={(e) => e.target === e.currentTarget && setShowCompare(false)}>
          <div className="pp-cmp">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontFamily: "'DM Serif Display',serif", fontSize: 22 }}>Compare properties</div>
              <button className="cb-close" onClick={() => setShowCompare(false)}>✕ Close</button>
            </div>
            <table>
              <tbody>
                <tr><th /> {cmpItems.map((p) => <td key={p.id}><b>{p.title}</b></td>)}</tr>
                <tr><th>Rent</th>{cmpItems.map((p) => <td key={p.id}>₹{inr(p.price)} / {p.per}</td>)}</tr>
                <tr><th>Type</th>{cmpItems.map((p) => <td key={p.id}>{p.typeLabel}</td>)}</tr>
                <tr><th>Size</th>{cmpItems.map((p) => <td key={p.id}>{[p.bhk, p.size ? p.size + " sq.ft" : ""].filter(Boolean).join(" · ") || "—"}</td>)}</tr>
                <tr><th>Furnishing</th>{cmpItems.map((p) => <td key={p.id}>{p.furnish || "—"}</td>)}</tr>
                <tr><th>Deposit</th>{cmpItems.map((p) => <td key={p.id}>{p.deposit ? "₹" + inr(p.deposit) : "—"}</td>)}</tr>
                <tr><th>Location</th>{cmpItems.map((p) => <td key={p.id}>{[p.area, p.city].filter(Boolean).join(", ") || "—"}</td>)}</tr>
                <tr><th>Posted by</th>{cmpItems.map((p) => <td key={p.id}>{p.role}</td>)}</tr>
                <tr><th /> {cmpItems.map((p) => <td key={p.id}><Link className="btn-view" href={detailHref(p)}>View →</Link></td>)}</tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MOBILE DRAWER */}
      <div className={`mob-drawer ${mobOpen ? "open" : ""}`}>
        <Link className="mob-l" href="/" onClick={() => setMobOpen(false)}>🏠 Home</Link>
        <Link className="mob-l" href="/properties" style={{ color: "var(--terra)" }} onClick={() => setMobOpen(false)}>🏘️ Homes for Rent</Link>
        <Link className="mob-l" href="/commercial" onClick={() => setMobOpen(false)}>🏢 Commercial</Link>
        <Link className="mob-l" href="/tenant-guide" onClick={() => setMobOpen(false)}>📘 Tenant Guide</Link>
        <Link className="mob-l" href="/owner-guide" onClick={() => setMobOpen(false)}>📗 Owner Guide</Link>
        <hr style={{ border: "none", borderTop: "1.5px solid var(--div)", margin: "8px 0" }} />
        <Link className="nb nb-out" href="/login" style={{ textDecoration: "none", justifyContent: "center" }}>Sign In</Link>
        <Link className="nb nb-terra" href="/post-property" style={{ textDecoration: "none", justifyContent: "center", marginTop: 8 }}>+ List Property</Link>
      </div>

      {/* NAV */}
      <nav className={`nav ${navSolid ? "solid" : ""}`}>
        <Link href="/" className="brand">
          <div className="bgem">💎</div>
          <span className="bname">Rentofer</span>
        </Link>
        <div className="nav-links">
          <Link className="nl" href="/">Home</Link>
          <Link className="nl on" href="/properties">Homes for Rent</Link>
          <Link className="nl" href="/commercial">Commercial</Link>
          <Link className="nl" href="/tenant-guide">Tenant Guide</Link>
          <Link className="nl" href="/owner-guide">Owner Guide</Link>
        </div>
        <div className="nav-r">
          <Link className="nb nb-out" href="/login" style={{ textDecoration: "none" }}>Sign In</Link>
          <Link className="nb nb-terra" href="/post-property" style={{ textDecoration: "none" }}>+ List Property</Link>
          <button className="mob-btn" onClick={() => setMobOpen((o) => !o)}>{mobOpen ? "✕" : "☰"}</button>
        </div>
      </nav>

      {/* HERO + SEARCH */}
      <div className="page-hero">
        <div className="ph-inner">
          <div className="ph-top">
            <div className="ph-left">
              <div className="ph-eyebrow">Reviewed Listings · India</div>
              <h1 className="ph-title">Find Your<br /><em>Perfect Space</em></h1>
              <p className="ph-sub">Flats · Houses · PGs · Villas · Commercial — all in one place. Zero brokerage.</p>
            </div>
            <div className="ph-stats-row">
              <div className="phs"><div className="phs-v">{items ? items.length : "—"}</div><div className="phs-l">Listings</div></div>
              <div className="phs"><div className="phs-v">₹0</div><div className="phs-l">Brokerage</div></div>
              <div className="phs"><div className="phs-v">{items ? cityCount : "—"}</div><div className="phs-l">Cities</div></div>
            </div>
          </div>

          <div className="search-bar">
            <div className="sf">
              <span className="sf-ic">🔍</span>
              <input type="text" placeholder="Search area, locality, city, landmark…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="sf-sep" />
            <div className="sf" style={{ maxWidth: 190 }}>
              <span className="sf-ic">🏙️</span>
              <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City">
                <option value="">Any City</option>
                {CITIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <button className="search-go" onClick={() => window.scrollTo({ top: 360, behavior: "smooth" })}>Search</button>
          </div>

          <div className="cat-tabs" id="catTabs">
            {CATS.map((c) => (
              <button key={c.id} className={`cat-tab ${cat === c.id ? "on" : ""}`} onClick={() => setCat(c.id)}>
                {c.label} <span className="ct-count">{items ? counts[c.id] : 0}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="main-layout">
        {/* FILTERS */}
        <aside className={`filter-sidebar ${filtersOpen ? "mob-open" : ""}`}>
          <div className="filter-sticky">
            <div className="filter-card">
              <div className="fc-head">
                <div className="fc-title">Filters</div>
                <button className="fc-reset" onClick={resetAll}>Reset All</button>
              </div>

              <div className="filter-group">
                <div className="filter-label">Monthly Budget</div>
                <div className="range-row"><span>₹2,000</span><span className="range-val">{budgetLabel}</span></div>
                <input type="range" className="frange" min={2000} max={BUDGET_MAX} step={1000} value={budget} style={{ "--range-pct": pct + "%" }} onChange={(e) => setBudget(Number(e.target.value))} />
              </div>

              <div className="filter-group">
                <div className="filter-label">BHK / Rooms</div>
                {BHKS.map((b) => <Check key={b} on={bhks.includes(b)} label={b} count={counts.bhk[b] || 0} onClick={() => toggleIn(bhks, setBhks, b)} />)}
              </div>

              <div className="filter-group">
                <div className="filter-label">Furnishing</div>
                {FURNS.filter((f) => counts.furn[f]).map((f) => <Check key={f} on={furns.includes(f)} label={f} count={counts.furn[f]} onClick={() => toggleIn(furns, setFurns, f)} />)}
                {!Object.keys(counts.furn).length && <div style={{ fontSize: 12, color: "var(--t3)" }}>Appears once listings are available.</div>}
              </div>

              <div className="filter-group">
                <div className="filter-label">Preferred Tenants</div>
                {TENANTS.map((t) => <Check key={t} on={tenants.includes(t)} label={t} count={counts.tenant[t] || 0} onClick={() => toggleIn(tenants, setTenants, t)} />)}
              </div>
            </div>

            <div className="filter-card">
              <div className="fc-head"><div className="fc-title">Must-Have Amenities</div></div>
              {AMENS.map((a) => <Toggle key={a.id} on={amens.includes(a.id)} label={a.label} onClick={() => toggleIn(amens, setAmens, a.id)} />)}
            </div>

            <div className="filter-card" style={{ background: "linear-gradient(135deg,rgba(196,92,60,.06),rgba(196,92,60,.02))" }}>
              <div className="fc-head"><div className="fc-title">Quick Filters</div></div>
              <Toggle on={onlyNew} label="✨ New in the last 7 days" onClick={() => setOnlyNew(!onlyNew)} />
              <Toggle on={onlyVideo} label="🎥 Has a video" onClick={() => setOnlyVideo(!onlyVideo)} />
              <Toggle on={ownerOnly} label="🔑 Posted by owner only" onClick={() => setOwnerOnly(!ownerOnly)} />
            </div>
          </div>
          <button className="pp-close-filters" onClick={() => setFiltersOpen(false)}>Show {filtered.length} results</button>
        </aside>

        {/* RESULTS */}
        <div>
          <div className="sort-bar">
            <div className="sort-count"><em>{items ? filtered.length : "…"}</em> {filtered.length === 1 ? "property" : "properties"} found</div>
            <div className="sort-controls">
              <button className="pp-filter-btn" onClick={() => setFiltersOpen(true)}>⚙️ Filters{activeFilters ? " •" : ""}</button>
              <select className="fsel" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="new">Sort: Newest first</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="views">Most viewed</option>
              </select>
              <div className="view-toggle">
                <button className={`vbtn ${view === "grid" ? "on" : ""}`} onClick={() => setView("grid")} title="Grid">⊞</button>
                <button className={`vbtn ${view === "list" ? "on" : ""}`} onClick={() => setView("list")} title="List">☰</button>
              </div>
            </div>
          </div>

          <div className={`cards-grid ${view === "list" ? "list-view" : ""}`}>
            {items === null && [0, 1, 2, 3, 4, 5].map((i) => <div className="pp-skel" key={i} />)}

            {items && filtered.length === 0 && (
              <div className="empty-state">
                <span className="es-ic">{loadError ? "⚠️" : "🏠"}</span>
                <div className="es-t">{loadError ? "Could not load listings" : activeFilters ? "No properties match your filters" : "No listings yet"}</div>
                <div className="es-d">
                  {loadError ? "Please check your connection and refresh the page." : activeFilters ? "Try removing a filter or searching with different words." : "Be the first to list a property — it's free."}
                </div>
                <div style={{ marginTop: 18 }}>
                  {activeFilters ? (
                    <button className="nb nb-out" onClick={resetAll} style={{ cursor: "pointer" }}>Reset filters</button>
                  ) : !loadError ? (
                    <Link className="nb nb-terra" href="/post-property" style={{ textDecoration: "none" }}>+ List a Property</Link>
                  ) : null}
                </div>
              </div>
            )}

            {filtered.slice(0, shown).map((p, i) => {
              const isSaved = saved.includes(p.id);
              const inCmp = compare.includes(p.id);
              const wa = waNumber(p.whatsapp);
              const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hi! I'm interested in "${p.title}" listed on Rentofer. Could you please share more details?`)}` : "";
              return (
                <div className="pcard" key={p.kind + p.id} style={{ animationDelay: `${Math.min(i, 8) * 0.05}s` }} onClick={() => router.push(detailHref(p))}>
                  <div className="pcard-img" style={{ background: BG[p.cat] }}>
                    {p.img ? <img className="pcard-photo" src={p.img} alt={p.title} loading="lazy" /> : <div className="pcard-emoji">{EMOJI[p.cat]}</div>}
                    <div className="pcard-img-ov" />
                    <div className="pcard-badges">
                      <span className={`pbdg ${p.role === "Agent" ? "pp-badge-agent" : "pp-badge-owner"}`}>{p.role === "Agent" ? "🤝 AGENT" : "🔑 OWNER"}</span>
                      {isRecent(p.created) && <span className="pbdg pb-n">✨ NEW</span>}
                      {p.hasVideo && <span className="pbdg pb-f">▶ VIDEO</span>}
                    </div>
                    <div className={`pcard-save ${isSaved ? "saved" : ""}`} onClick={(e) => toggleSave(e, p.id)} title="Save">{isSaved ? "❤️" : "🤍"}</div>
                    <div className="pcard-img-foot"><div className="pif-views">👁 {p.views} views</div></div>
                  </div>

                  <div className="pcard-body">
                    <div className="pcard-type-row">
                      <span className="pcard-type">{p.typeLabel}</span>
                      <span className="pcard-avail">Available</span>
                    </div>
                    <div className="pcard-title">{p.title}</div>
                    <div className="pcard-loc">📍 {[p.area, p.city].filter(Boolean).join(", ") || "—"}</div>
                    <div className="pcard-specs">
                      {p.bhk && <div className="pspec"><span className="pspec-ic">🛏️</span>{p.bhk}</div>}
                      {p.size && <div className="pspec"><span className="pspec-ic">📐</span>{p.size} sqft</div>}
                      {p.floor && <div className="pspec"><span className="pspec-ic">🏢</span>{p.floor}</div>}
                      {p.furnish && <div className="pspec"><span className="pspec-ic">🪑</span>{p.furnish}</div>}
                    </div>
                    <div className="pcard-amens">{p.amenities.slice(0, 4).map((a) => <span className="pa" key={a}>{a}</span>)}</div>

                    <div className="pcard-footer">
                      <div className="pcard-price"><span className="cur">₹</span>{inr(p.price)}<span className="per">/ {p.per}</span></div>
                      <div className="pcard-actions">
                        <button className="btn-call" title="Compare" onClick={(e) => toggleCompare(e, p.id)} style={inCmp ? { background: "var(--terra-d)", borderColor: "var(--terra-b)", color: "var(--terra)" } : undefined}>⊞</button>
                        {waHref && (
                          <a className="btn-wa" href={waHref} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{WA_SVG} WhatsApp</a>
                        )}
                        <Link className="btn-view" href={detailHref(p)} onClick={(e) => e.stopPropagation()}>View →</Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {filtered.length > shown && (
              <div className="pp-more"><button onClick={() => setShown((n) => n + PAGE_SIZE)}>Show more ({filtered.length - shown} left)</button></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
