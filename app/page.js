"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, getCountFromServer, getDocs, limit, query, where } from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import "./page.css";

/* ───────────────────────── static data ───────────────────────── */
const HERO_IMAGES = [
  "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1600&q=75",
  "https://images.unsplash.com/photo-1567684014761-b65e2e59b9eb?auto=format&fit=crop&w=1600&q=75",
];

const MARQUEE_ITEMS = [
  { i: "⚡", t: <><strong>Zero</strong> Brokerage on Rentofer</> },
  { i: "🆓", t: <><strong>Free</strong> for Tenants &amp; Owners</> },
  { i: "🛡️", t: <><strong>Reviewed</strong> Before Going Live</> },
  { i: "🔑", t: <><strong>Owner</strong> or <strong>Agent</strong> Clearly Shown</> },
  { i: "📞", t: <><strong>Direct</strong> WhatsApp &amp; Call</> },
  { i: "🎥", t: <><strong>Photos</strong> &amp; Videos of Every Home</> },
  { i: "🏢", t: <><strong>Homes</strong> &amp; Commercial Spaces</> },
];

const CITIES = [
  { flag: "🌆", name: "Hyderabad" },
  { flag: "🌇", name: "Bangalore" },
  { flag: "🏙️", name: "Mumbai" },
  { flag: "🏛️", name: "Delhi NCR" },
  { flag: "🌃", name: "Chennai" },
  { flag: "🏞️", name: "Pune" },
  { flag: "🌉", name: "Kolkata" },
  { flag: "🏬", name: "Noida" },
  { flag: "🕌", name: "Ahmedabad" },
];

const RENT_TYPES = ["Apartment", "Independent House", "Villa", "Studio", "Builder Floor", "PG / Hostel"];
const COM_TYPES = ["Office", "Retail", "Coworking", "Warehouse", "Industrial", "Showroom"];
const BHKS = ["1 RK / Studio", "1 BHK", "2 BHK", "3 BHK", "4 BHK", "4+ BHK"];
const BUDGETS = [
  { v: 10000, l: "Up to ₹10,000" },
  { v: 20000, l: "Up to ₹20,000" },
  { v: 30000, l: "Up to ₹30,000" },
  { v: 50000, l: "Up to ₹50,000" },
  { v: 100000, l: "Up to ₹1,00,000" },
];

const CATEGORIES = [
  { name: "Flats & Apartments", icon: "🏡", tab: "rent", type: "Apartment", cg: "rgba(37,99,235,.05)" },
  { name: "Independent Houses", icon: "🏠", tab: "rent", type: "Independent House", cg: "rgba(16,185,129,.05)" },
  { name: "PG & Hostels", icon: "🛏️", tab: "rent", type: "PG / Hostel", cg: "rgba(37,99,235,.04)" },
  { name: "Villas", icon: "🏰", tab: "rent", type: "Villa", cg: "rgba(16,185,129,.04)" },
  { name: "Offices", icon: "🖥️", tab: "commercial", type: "Office", cg: "rgba(37,99,235,.03)" },
  { name: "Shops & Showrooms", icon: "🏪", tab: "commercial", type: "Retail", cg: "rgba(16,185,129,.03)" },
];

const FAQS = [
  { q: "Is Rentofer free?", a: "Yes. Searching, contacting owners and agents, and listing a property are all free. Rentofer does not charge brokerage." },
  { q: "Are the listings checked?", a: "Every listing is reviewed by our team before it appears on the site. We still recommend that you visit the property in person and check the documents before paying anything." },
  { q: "What is the difference between Owner and Agent listings?", a: "Each listing shows whether it was posted by the property owner or by an agent acting for the owner, so you know who you are talking to. Agents may charge their own fees, so ask before you proceed." },
  { q: "How do I contact the owner?", a: "Open a listing and use the WhatsApp or Call button. Phone numbers are partly hidden on the page to protect owners from spam." },
  { q: "How do I list my property?", a: "Sign in, choose Post Property, and fill in three short steps with photos and optional videos. Your listing goes live after review." },
];

const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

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

function mapResidential(d) {
  const img = d.coverImage || (Array.isArray(d.images) && d.images[0]) || "";
  return {
    id: d.id,
    kind: "rent",
    href: `/property-detail?id=${encodeURIComponent(d.id)}`,
    title: d.title || "Untitled property",
    price: Number(d.price) || 0,
    monthly: Number(d.price) || 0,
    per: "month",
    city: d.city || "",
    place: [d.locality, d.city].filter(Boolean).join(", "),
    type: d.type || "",
    bhk: d.bhk || "",
    chips: [d.bhk, d.furnishing].filter(Boolean),
    img,
    role: String(d.postedAs || d.owner?.role || "").toLowerCase() === "agent" ? "Agent" : "Owner",
    hasVideo: Array.isArray(d.videos) && d.videos.length > 0,
    created: toMs(d.createdAt),
  };
}

function mapCommercial(d) {
  const img = d.coverPhoto || (Array.isArray(d.photos) && d.photos[0]) || "";
  const price = Number(d.price) || 0;
  const sqft = Number(String(d.sqft || "").replace(/,/g, "")) || 0;
  const perSqft = /sq/i.test(d.per || "");
  return {
    id: d.id,
    kind: "commercial",
    href: `/commercial-detail?id=${encodeURIComponent(d.id)}`,
    title: d.name || "Untitled space",
    price,
    monthly: perSqft ? price * sqft : price,
    per: perSqft ? "sq.ft / month" : "month",
    city: d.city || "",
    place: [d.area, d.city].filter(Boolean).join(", "),
    type: d.type || "",
    bhk: "",
    chips: [d.type, sqft ? `${sqft.toLocaleString("en-IN")} sq.ft` : ""].filter(Boolean),
    img,
    role: String(d.postedAs || d.owner?.role || "").toLowerCase() === "agent" ? "Agent" : "Owner",
    hasVideo: false,
    created: toMs(d.createdAt),
  };
}

/* ───────────────────────── extra styles (scoped) ───────────────────────── */
const STYLES = `
.home-page .lx-search{max-width:1000px;margin:26px auto 0;background:rgba(255,255,255,.97);border-radius:22px;padding:14px;box-shadow:0 26px 60px -18px rgba(2,6,23,.55);text-align:left;position:relative;z-index:5}
.home-page .lx-tabs{display:flex;gap:6px;margin:0 0 12px 4px}
.home-page .lx-tab{border:0;cursor:pointer;padding:9px 18px;border-radius:999px;font-weight:700;font-size:13px;background:#eef2ff;color:#334155;transition:.15s}
.home-page .lx-tab.on{background:#2563eb;color:#fff;box-shadow:0 8px 18px -8px rgba(37,99,235,.8)}
.home-page .lx-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr auto;gap:10px}
.home-page .lx-f{display:flex;align-items:center;gap:8px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:0 12px;min-height:50px;transition:.15s}
.home-page .lx-f:focus-within{border-color:#2563eb;background:#fff;box-shadow:0 0 0 4px rgba(37,99,235,.12)}
.home-page .lx-f input,.home-page .lx-f select{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#0f172a;font-size:14px;font-weight:600;padding:12px 0;font-family:inherit}
.home-page .lx-go{border:0;cursor:pointer;border-radius:14px;padding:0 26px;min-height:50px;font-weight:800;font-size:15px;color:#fff;background:linear-gradient(135deg,#2563eb,#1d4ed8);box-shadow:0 12px 24px -10px rgba(37,99,235,.9);transition:transform .15s}
.home-page .lx-go:hover{transform:translateY(-2px)}
.home-page .lx-sec{padding:70px 0 20px}
.home-page .lx-head{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:22px}
.home-page .lx-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px}
.home-page .lx-card{display:block;text-decoration:none;color:inherit;background:#fff;border-radius:20px;overflow:hidden;border:1px solid rgba(15,23,42,.08);box-shadow:0 10px 30px -18px rgba(15,23,42,.35);transition:transform .22s,box-shadow .22s}
.home-page .lx-card:hover{transform:translateY(-6px);box-shadow:0 24px 44px -20px rgba(37,99,235,.45)}
.home-page .lx-img{position:relative;aspect-ratio:4/3;background:linear-gradient(135deg,#dbeafe,#e0e7ff);display:flex;align-items:center;justify-content:center;font-size:48px;background-size:cover;background-position:center}
.home-page .lx-role{position:absolute;left:10px;top:10px;padding:5px 11px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.03em;background:rgba(255,255,255,.95);color:#15803d}
.home-page .lx-role.agent{color:#2563eb}
.home-page .lx-vid{position:absolute;right:10px;bottom:10px;padding:5px 10px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(15,23,42,.75);color:#fff}
.home-page .lx-body{padding:14px 16px 16px}
.home-page .lx-price{font-size:21px;font-weight:800;color:#0f172a}
.home-page .lx-price small{font-size:12px;font-weight:600;color:#64748b}
.home-page .lx-title{font-size:14.5px;font-weight:700;margin:4px 0 4px;color:#1e293b;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.home-page .lx-loc{font-size:12.5px;color:#64748b;margin-bottom:10px}
.home-page .lx-chips{display:flex;flex-wrap:wrap;gap:6px}
.home-page .lx-chip{font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:999px;background:#eff6ff;color:#1d4ed8}
.home-page .lx-skel{height:300px;border-radius:20px;background:linear-gradient(90deg,#eef2f7,#f8fafc,#eef2f7);background-size:200% 100%;animation:lxs 1.2s infinite}
@keyframes lxs{to{background-position:-200% 0}}
.home-page .lx-empty{grid-column:1/-1;text-align:center;padding:44px 20px;border-radius:20px;background:#f8fafc;border:1.5px dashed #cbd5e1;color:#475569}
.home-page .lx-empty b{display:block;font-size:18px;color:#0f172a;margin-bottom:6px}
.home-page .lx-more{display:inline-flex;margin-top:20px;font-weight:800;color:#2563eb;text-decoration:none}
.home-page .lx-guide{display:block;text-decoration:none;color:inherit;padding:26px;border-radius:20px;background:#fff;border:1px solid rgba(15,23,42,.08);box-shadow:0 10px 30px -18px rgba(15,23,42,.35);transition:transform .2s}
.home-page .lx-guide:hover{transform:translateY(-5px)}
.home-page .lx-guide .g-ic{font-size:34px}
.home-page .lx-guide .g-t{font-size:19px;font-weight:800;margin:10px 0 6px;color:#0f172a}
.home-page .lx-guide .g-d{font-size:14px;color:#475569;line-height:1.6}
.home-page .lx-bhk .lx-tab{padding:8px 14px}
.home-page .lx-guides{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}

/* ===== mobile & tablet fit (added) ===== */
.home-page{max-width:100vw;overflow-x:clip}
.home-page img,.home-page svg{max-width:100%}
.home-page .lx-cards>*{min-width:0}
.home-page .lx-title,.home-page .lx-loc{overflow-wrap:anywhere}
@media(max-width:1100px){
  .home-page .nav-links{display:none!important}
  .home-page .mob-btn{display:flex!important}
  .home-page .mob-menu{max-height:calc(100vh - 66px);overflow-y:auto;-webkit-overflow-scrolling:touch}
  .home-page .cur-dot,.home-page .cur-ring{display:none!important}
}
@media(max-width:900px){
  .home-page .hero{height:auto!important;min-height:0!important;overflow:hidden;padding:96px 16px 0!important;display:block!important}
  .home-page .h-title{font-size:clamp(34px,10vw,56px)!important;line-height:1.08!important}
  .home-page .h-sub-serif{font-size:clamp(16px,4.6vw,22px)!important}
  .home-page .h-desc{font-size:14px!important;max-width:100%!important;padding:0 2px}
  .home-page .hero-ctas{flex-wrap:wrap!important;gap:10px!important;justify-content:center;margin-top:18px}
  .home-page .hero-ctas>*{flex:1 1 100%;text-align:center;justify-content:center}
  .home-page .trust-float{position:static!important;display:grid!important;grid-template-columns:1fr 1fr;gap:8px;margin:18px 0 0!important;transform:none!important;width:100%}
  .home-page .tf-card{position:static!important;transform:none!important;animation:none!important;width:auto!important;font-size:12px}
  .home-page .h-stats{position:static!important;transform:none!important;margin:18px -16px 0!important;width:auto!important}
  .home-page .stats-inner{display:grid!important;grid-template-columns:repeat(3,1fr);gap:6px!important;padding:14px 10px!important}
  .home-page .hst{padding:4px!important;min-width:0}
  .home-page .hst-v{font-size:clamp(20px,6vw,28px)!important}
  .home-page .hst-l{font-size:10.5px!important}
  .home-page .h-fade{display:none}
  .home-page .wrap{padding-left:16px!important;padding-right:16px!important}
  .home-page .how-spine{display:none!important}
  .home-page .how-grid,.home-page .feat-grid,.home-page .own-inner{grid-template-columns:1fr!important}
  .home-page .fc.wide{grid-column:auto!important}
  .home-page .own-inner{padding:26px 18px!important;gap:28px!important}
  .home-page .own-ctas{flex-direction:column}
  .home-page .own-ctas>*{text-align:center;justify-content:center}
  .home-page .cat-grid{grid-template-columns:1fr 1fr!important;gap:10px!important}
  .home-page .city-grid{grid-template-columns:1fr 1fr 1fr!important;gap:10px!important}
  .home-page .fg{grid-template-columns:1fr 1fr!important;gap:26px!important}
  .home-page .foot-bot{flex-direction:column;text-align:center;gap:10px}
  .home-page .mock{max-width:100%;overflow:hidden}
  .home-page .lx-sec{padding:44px 0 12px}
  .home-page .sh2{font-size:clamp(26px,7.4vw,38px)!important}
}
@media(max-width:560px){
  .home-page .nav{padding:0 14px!important}
  .home-page .nav-right .nb{padding:8px 10px!important;font-size:12px!important}
  .home-page .nav-right .nb-gh{display:none!important}
  .home-page .nav-user-pill span{display:none}
  .home-page .lx-search{margin:20px 0 0!important;padding:12px!important}
  .home-page .lx-tabs{margin-left:0;overflow-x:auto;scrollbar-width:none}
  .home-page .lx-tab{white-space:nowrap;flex:0 0 auto}
  .home-page .lx-cards{grid-template-columns:1fr!important}
  .home-page .city-grid{grid-template-columns:1fr 1fr!important}
  .home-page .fg{grid-template-columns:1fr!important}
  .home-page .faq-q{font-size:14.5px!important;padding:16px 14px!important;text-align:left}
  .home-page .fab{right:14px!important;bottom:14px!important}
  .home-page .fab-lbl{display:none}
  .home-page .bt-top{right:14px!important;bottom:76px!important}
  .home-page .con-box{width:calc(100vw - 28px)!important;max-width:420px;padding:24px 18px!important}
  .home-page .mi{padding:0 16px}
}
/* ===== hero buttons: solid gold, always readable (added) ===== */
.home-page .hero-ctas .h-btn-main,.home-page .hero-ctas .h-btn-sec{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:linear-gradient(135deg,#ffd24a 0%,#f5b301 55%,#e0a000 100%)!important;color:#1f1500!important;-webkit-text-fill-color:#1f1500!important;opacity:1!important;font-weight:800!important;text-decoration:none!important;border:1.5px solid #b98300!important;border-radius:14px;padding:14px 26px;box-shadow:0 12px 26px -10px rgba(224,160,0,.85),inset 0 1px 0 rgba(255,255,255,.55);text-shadow:none!important;backdrop-filter:none!important;transition:transform .15s,box-shadow .15s,filter .15s}
.home-page .hero-ctas .h-btn-main:hover,.home-page .hero-ctas .h-btn-sec:hover{transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 16px 30px -10px rgba(224,160,0,.95),inset 0 1px 0 rgba(255,255,255,.6)}
.home-page .hero-ctas .h-btn-main:active,.home-page .hero-ctas .h-btn-sec:active{transform:translateY(0)}
.home-page .hero-ctas .h-btn-main *,.home-page .hero-ctas .h-btn-sec *{color:#1f1500!important;-webkit-text-fill-color:#1f1500!important}
@media(max-width:900px){.home-page .lx-grid{grid-template-columns:1fr 1fr}.home-page .lx-go{grid-column:1/-1}}
@media(max-width:560px){.home-page .lx-grid{grid-template-columns:1fr}.home-page .lx-search{margin-left:12px;margin-right:12px;border-radius:18px}}
`;

export default function HomePage() {
  const router = useRouter();

  /* ── auth ── */
  const [authUser, setAuthUser] = useState(undefined);
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => setAuthUser(user || null));
    return () => unsub();
  }, []);

  /* ── toast ── */
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  function showToast(msg) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  }

  async function doLogout() {
    try {
      await signOut(auth);
      showToast("👋 Signed out successfully.");
    } catch {
      showToast("⚠️ Could not sign out. Please try again.");
    }
  }

  /* ── live data: counts + latest listings ── */
  const [countRent, setCountRent] = useState(null);
  const [countCom, setCountCom] = useState(null);
  const [rentItems, setRentItems] = useState(null); // null = loading
  const [comItems, setComItems] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getCountFromServer(query(collection(db, "properties"), where("approved", "==", true)))
      .then((s) => !cancelled && setCountRent(s.data().count))
      .catch(() => {});
    getCountFromServer(query(collection(db, "commercialProperties"), where("approved", "==", true)))
      .then((s) => !cancelled && setCountCom(s.data().count))
      .catch(() => {});

    getDocs(query(collection(db, "properties"), where("approved", "==", true), limit(60)))
      .then((snap) => {
        if (cancelled) return;
        const rows = snap.docs.filter((d) => !["rented", "leased"].includes(String(d.data().status || "").toLowerCase())).map((d) => mapResidential({ id: d.id, ...d.data() }));
        rows.sort((a, b) => b.created - a.created);
        setRentItems(rows);
      })
      .catch(() => !cancelled && setRentItems([]));
    getDocs(query(collection(db, "commercialProperties"), where("approved", "==", true), limit(40)))
      .then((snap) => {
        if (cancelled) return;
        const rows = snap.docs.map((d) => mapCommercial({ id: d.id, ...d.data() }));
        rows.sort((a, b) => b.created - a.created);
        setComItems(rows);
      })
      .catch(() => !cancelled && setComItems([]));
    return () => { cancelled = true; };
  }, []);

  /* ── search state (filters the live listings below) ── */
  const [tab, setTab] = useState("rent");
  const [fCity, setFCity] = useState("");
  const [fQ, setFQ] = useState("");
  const [fType, setFType] = useState("");
  const [fBudget, setFBudget] = useState("");
  const [fBhk, setFBhk] = useState("");
  const listingsRef = useRef(null);

  function switchTab(t) {
    setTab(t);
    setFType("");
    setFBhk("");
  }

  const items = tab === "rent" ? rentItems : comItems;
  const shown = useMemo(() => {
    if (!items) return null;
    const q = fQ.trim().toLowerCase();
    return items.filter((p) => {
      if (fCity && p.city !== fCity) return false;
      if (fType && p.type !== fType) return false;
      if (fBhk && p.bhk !== fBhk) return false;
      if (fBudget && p.monthly > Number(fBudget)) return false;
      if (q && !`${p.title} ${p.place} ${p.type}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, fCity, fQ, fType, fBhk, fBudget]);

  const filtersActive = !!(fCity || fQ.trim() || fType || fBhk || fBudget);

  function browseHref() {
    const base = tab === "rent" ? "/properties" : "/commercial";
    const p = new URLSearchParams();
    if (fCity) p.set("city", fCity);
    if (fQ.trim()) p.set("q", fQ.trim());
    if (fType && tab === "rent") p.set("type", fType);
    if (fBudget) p.set("budget", fBudget);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  }

  function onSearch(e) {
    e?.preventDefault();
    listingsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pickCategory(c) {
    setTab(c.tab);
    setFType(c.type);
    setFBhk("");
    listingsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function pickCity(name) {
    setFCity(name);
    listingsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function clearFilters() {
    setFCity(""); setFQ(""); setFType(""); setFBudget(""); setFBhk("");
  }

  /* ── hero slideshow ── */
  const [heroIdx, setHeroIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setHeroIdx((i) => (i + 1) % HERO_IMAGES.length), 6000);
    return () => clearInterval(t);
  }, []);

  /* ── scroll effects ── */
  const [scrollPct, setScrollPct] = useState(0);
  const [navSolid, setNavSolid] = useState(false);
  const [howDrawn, setHowDrawn] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const howSecRef = useRef(null);

  useEffect(() => {
    function onScroll() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(h > 0 ? (window.scrollY / h) * 100 : 0);
      setNavSolid(window.scrollY > 40);
      setShowBackTop(window.scrollY > 600);
      if (howSecRef.current && !howDrawn) {
        const top = howSecRef.current.getBoundingClientRect().top;
        if (top < window.innerHeight * 0.7) setHowDrawn(true);
      }
    }
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [howDrawn]);

  /* ── scroll reveal ── */
  const revRefs = useRef([]);
  revRefs.current = [];
  const addRevRef = (el) => {
    if (el && !revRefs.current.includes(el)) revRefs.current.push(el);
  };
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revRefs.current.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  /* ── custom cursor (desktop only) ── */
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const pageRef = useRef(null);
  const [pointerFine, setPointerFine] = useState(false);
  useEffect(() => {
    setPointerFine(window.matchMedia("(pointer:fine)").matches);
  }, []);
  useEffect(() => {
    if (!pointerFine) return;
    let mx = 0, my = 0, rx = 0, ry = 0, raf;
    const onMove = (e) => { mx = e.clientX; my = e.clientY; };
    window.addEventListener("mousemove", onMove);
    function tick() {
      if (dotRef.current) { dotRef.current.style.left = mx + "px"; dotRef.current.style.top = my + "px"; }
      rx += (mx - rx) * 0.12;
      ry += (my - ry) * 0.12;
      if (ringRef.current) { ringRef.current.style.left = rx + "px"; ringRef.current.style.top = ry + "px"; }
      raf = requestAnimationFrame(tick);
    }
    tick();
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [pointerFine]);

  /* ── consent ── */
  const [consentAccepted, setConsentAccepted] = useState(true);
  useEffect(() => {
    try {
      if (!localStorage.getItem("sra_v5")) setConsentAccepted(false);
    } catch {}
  }, []);
  function acceptConsent() {
    setConsentAccepted(true);
    try { localStorage.setItem("sra_v5", "1"); } catch {}
  }

  const [mobOpen, setMobOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(null);

  const fmt = (n) => (n === null ? "—" : n.toLocaleString("en-IN"));
  const types = tab === "rent" ? RENT_TYPES : COM_TYPES;

  return (
    <div className="home-page" ref={pageRef}>
      <style>{STYLES}</style>

      <div className="progress-bar" style={{ width: `${scrollPct}%` }} />

      {pointerFine && (
        <>
          <div className="cur-dot" ref={dotRef} />
          <div className="cur-ring" ref={ringRef} />
        </>
      )}

      <div className="amb"><div className="orb o1" /><div className="orb o2" /><div className="orb o3" /></div>
      <div className="grid-bg" />

      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}

      {/* MOBILE MENU */}
      <div className={`mob-menu ${mobOpen ? "open" : ""}`}>
        <Link className="mob-link" href="/properties" onClick={() => setMobOpen(false)}>🏠 Homes for Rent</Link>
        <Link className="mob-link" href="/commercial" onClick={() => setMobOpen(false)}>🏢 Commercial Spaces</Link>
        <Link className="mob-link" href="/tenant-guide" onClick={() => setMobOpen(false)}>📘 Tenant Guide</Link>
        <Link className="mob-link" href="/owner-guide" onClick={() => setMobOpen(false)}>📗 Owner Guide</Link>
        <hr style={{ border: "none", borderTop: "1px solid rgba(15,23,42,.08)", margin: "6px 0" }} />
        {!authUser ? (
          <div>
            <Link className="nb nb-gh" href="/login" style={{ textDecoration: "none", justifyContent: "center", display: "flex" }} onClick={() => setMobOpen(false)}>Sign In</Link>
            <Link className="nb nb-gold" href="/post-property" style={{ textDecoration: "none", justifyContent: "center", display: "flex", marginTop: 7 }} onClick={() => setMobOpen(false)}>+ List Your Property Free</Link>
          </div>
        ) : (
          <div>
            <Link className="nb nb-gold" href="/profile" style={{ textDecoration: "none", justifyContent: "center", display: "flex" }} onClick={() => setMobOpen(false)}>📋 My Dashboard</Link>
            <button className="nb nb-logout" onClick={doLogout} style={{ width: "100%", justifyContent: "center", marginTop: 7, borderRadius: 8, padding: 11 }}>🚪 Sign Out</button>
          </div>
        )}
      </div>

      {/* CONSENT */}
      {!consentAccepted && (
        <div className="con-ov">
          <div className="con-box">
            <span className="con-ic">🏡</span>
            <div className="con-t">Welcome to Rentofer</div>
            <div className="con-p">Before you start, please accept our Privacy Policy and Terms of Service. We use cookies to keep the site working and to remember your preferences.</div>
            <button className="con-btn" onClick={acceptConsent}>✓ Accept &amp; Continue</button>
            <div className="con-note">By continuing you agree to our <Link href="/privacy">Privacy Policy</Link> &amp; <Link href="/terms">Terms of Service</Link></div>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav className={`nav ${navSolid ? "solid" : ""}`}>
        <Link href="/" className="nav-brand">
          <div className="nav-gem"><img src="/logo.png" alt="Rentofer" height="32" /></div>
          <div className="nav-wordmark">
            <div style={{ display: "flex", alignItems: "baseline", gap: 1 }}>
              <span className="nw-sr">Rentofer</span>
            </div>
          </div>
        </Link>

        <div className="nav-links">
          <Link className="nav-a" href="/properties">Homes for Rent</Link>
          <Link className="nav-a" href="/commercial">Commercial</Link>
          <Link className="nav-a" href="/tenant-guide">Tenant Guide</Link>
          <Link className="nav-a" href="/post-property">List Property <span className="nav-badge">FREE</span></Link>
        </div>

        <div className="nav-right">
          {!authUser ? (
            <>
              <Link className="nb nb-gh" href="/login" style={{ textDecoration: "none" }}>Sign In</Link>
              <Link className="nb nb-gold" href="/post-property" style={{ textDecoration: "none" }}>+ List Property</Link>
            </>
          ) : (
            <>
              <div className="nav-user-pill">
                <div className="nav-av" onClick={() => router.push("/profile")} title="My Dashboard" style={{ width: 28, height: 28, fontSize: 13, borderWidth: 1.5, cursor: "pointer" }}>
                  {(authUser.displayName || authUser.email || "U")[0].toUpperCase()}
                </div>
                <span>{authUser.displayName || (authUser.email ? authUser.email.split("@")[0] : "User")}</span>
              </div>
              <button className="nb nb-logout" onClick={doLogout}>
                <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                Logout
              </button>
            </>
          )}
          <button className="mob-btn" onClick={() => setMobOpen((o) => !o)} aria-label="Toggle menu" style={{ display: undefined }}>
            {mobOpen ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-slides" aria-hidden="true">
          {HERO_IMAGES.map((url, i) => (
            <div key={url} className={`hero-slide ${i === heroIdx ? "active" : ""}`} style={{ backgroundImage: `url('${url}')` }} />
          ))}
        </div>
        <div className="hero-overlay" />
        <div className="hero-bg" />
        <div className="hero-spark" />

        <div className="h-eye"><span className="live-dot" />Free for tenants &amp; owners · Zero brokerage</div>

        <h1 className="h-title">Find Your<br /><em>Perfect Rental</em></h1>
        <div className="h-sub-serif">Homes that feel like home.</div>

        <p className="h-desc">Search flats, houses, PGs and commercial spaces. Every listing is reviewed before it goes live, and you contact the owner or agent directly.</p>

        <form className="lx-search" onSubmit={onSearch}>
          <div className="lx-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "rent"} className={`lx-tab ${tab === "rent" ? "on" : ""}`} onClick={() => switchTab("rent")}>🏠 Rent a Home</button>
            <button type="button" role="tab" aria-selected={tab === "commercial"} className={`lx-tab ${tab === "commercial" ? "on" : ""}`} onClick={() => switchTab("commercial")}>🏢 Commercial</button>
          </div>
          <div className="lx-grid">
            <label className="lx-f"><span aria-hidden="true">📍</span>
              <input type="text" placeholder="Locality, area or landmark" aria-label="Locality" value={fQ} onChange={(e) => setFQ(e.target.value)} />
            </label>
            <label className="lx-f"><span aria-hidden="true">🏙️</span>
              <select aria-label="City" value={fCity} onChange={(e) => setFCity(e.target.value)}>
                <option value="">Any city</option>
                {CITIES.map((c) => <option key={c.name}>{c.name}</option>)}
              </select>
            </label>
            <label className="lx-f"><span aria-hidden="true">🏷️</span>
              <select aria-label="Property type" value={fType} onChange={(e) => setFType(e.target.value)}>
                <option value="">Any type</option>
                {types.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="lx-f"><span aria-hidden="true">💰</span>
              <select aria-label="Budget" value={fBudget} onChange={(e) => setFBudget(e.target.value)}>
                <option value="">Any budget</option>
                {BUDGETS.map((b) => <option key={b.v} value={b.v}>{b.l}</option>)}
              </select>
            </label>
            <button type="submit" className="lx-go">🔍 Search</button>
          </div>
        </form>

        <div className="hero-ctas">
          <Link className="h-btn-main" href="/properties">🏠 Browse All Rentals</Link>
          <Link className="h-btn-sec" href="/commercial">🏢 Commercial Spaces</Link>
          <Link className="h-btn-sec" href="/post-property">✦ List Property Free</Link>
        </div>

        <div className="trust-float">
          <div className="tf-card"><span className="tf-ic">⚡</span> Zero Brokerage</div>
          <div className="tf-card"><span className="tf-ic">🛡️</span> Reviewed Listings</div>
          <div className="tf-card"><span className="tf-ic">🔑</span> Owner / Agent Labels</div>
          <div className="tf-card"><span className="tf-ic">📞</span> Direct Contact</div>
        </div>

        <div className="h-stats">
          <div className="stats-inner">
            <div className="hst"><div className="hst-v">{fmt(countRent)}</div><div className="hst-l">Homes Listed</div></div>
            <div className="hst"><div className="hst-v">{fmt(countCom)}</div><div className="hst-l">Commercial Spaces</div></div>
            <div className="hst"><div className="hst-v">₹0</div><div className="hst-l">Brokerage Fee</div></div>
          </div>
        </div>

        <div className="h-fade" />
      </section>

      {/* MARQUEE */}
      <div className="mbar-wrap">
        <div className="mtrack">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((m, i) => (
            <div className="mi" key={i}><span className="mi-ic">{m.i}</span><span className="mi-tx">{m.t}</span></div>
          ))}
        </div>
      </div>

      {/* LIVE LISTINGS */}
      <section className="lx-sec" id="listings" ref={listingsRef} style={{ scrollMarginTop: 80 }}>
        <div className="wrap">
          <div className="lx-head">
            <div>
              <div className="eyebrow">{filtersActive ? "Your Search" : "Just Added"}</div>
              <h2 className="sh2" style={{ marginBottom: 0 }}>
                {filtersActive ? <>Matching <em>Listings</em></> : <>Latest <em>{tab === "rent" ? "Homes" : "Commercial Spaces"}</em></>}
              </h2>
            </div>
            {filtersActive && (
              <button type="button" className="nb nb-gh" onClick={clearFilters} style={{ cursor: "pointer" }}>✕ Clear filters</button>
            )}
          </div>

          {tab === "rent" && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }} className="lx-bhk">
              {BHKS.map((b) => (
                <button type="button" key={b} className={`lx-tab ${fBhk === b ? "on" : ""}`} onClick={() => setFBhk(fBhk === b ? "" : b)}>{b}</button>
              ))}
            </div>
          )}

          <div className="lx-cards">
            {shown === null && [0, 1, 2, 3].map((i) => <div className="lx-skel" key={i} />)}

            {shown && shown.length === 0 && (
              <div className="lx-empty">
                <b>{filtersActive ? "No listings match these filters yet" : "No listings here yet"}</b>
                {filtersActive ? "Try a different city, budget or type." : "Be the first to list one — it takes a few minutes and it's free."}
                <div style={{ marginTop: 14 }}>
                  {filtersActive ? (
                    <button type="button" className="nb nb-gh" onClick={clearFilters} style={{ cursor: "pointer" }}>Clear filters</button>
                  ) : (
                    <Link className="nb nb-gold" href={tab === "rent" ? "/post-property" : "/post-commercial"} style={{ textDecoration: "none" }}>+ List a Property</Link>
                  )}
                </div>
              </div>
            )}

            {shown && shown.slice(0, 9).map((p) => (
              <Link className="lx-card" href={p.href} key={p.kind + p.id}>
                <div className="lx-img" style={p.img ? { backgroundImage: `url('${p.img}')` } : undefined}>
                  {!p.img && (p.kind === "rent" ? "🏠" : "🏢")}
                  <span className={`lx-role ${p.role === "Agent" ? "agent" : ""}`}>{p.role === "Agent" ? "🤝 Agent" : "🔑 Owner"}</span>
                  {p.hasVideo && <span className="lx-vid">▶ Video</span>}
                </div>
                <div className="lx-body">
                  <div className="lx-price">{inr(p.price)} <small>/ {p.per}</small></div>
                  <div className="lx-title">{p.title}</div>
                  <div className="lx-loc">📍 {p.place || "—"}</div>
                  <div className="lx-chips">{p.chips.map((c) => <span className="lx-chip" key={c}>{c}</span>)}</div>
                </div>
              </Link>
            ))}
          </div>

          {shown && shown.length > 0 && (
            <Link className="lx-more" href={browseHref()}>
              {shown.length > 9 ? `See all ${shown.length} matching listings →` : "Open the full search page →"}
            </Link>
          )}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="cats-sec">
        <div className="wrap">
          <div className="rv" ref={addRevRef}>
            <div className="eyebrow">Explore By Type</div>
            <h2 className="sh2">Every Kind of Space,<br /><em>One Place</em></h2>
          </div>
          <div className="cat-grid rv d1" ref={addRevRef}>
            {CATEGORIES.map((c) => (
              <a className="cat-card" href="#listings" onClick={(e) => { e.preventDefault(); pickCategory(c); }} style={{ "--cg": c.cg }} key={c.name}>
                <span className="cat-ic">{c.icon}</span><div className="cat-nm">{c.name}</div><div className="cat-ct">See listings</div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="how-sec" ref={howSecRef}>
        <div className="how-spine"><div className={`how-spine-fill ${howDrawn ? "drawn" : ""}`} /></div>
        <div className="wrap">
          <div className="rv" style={{ textAlign: "center" }} ref={addRevRef}>
            <div className="eyebrow" style={{ justifyContent: "center" }}>The Process</div>
            <h2 className="sh2" style={{ textAlign: "center" }}>Your Home in<br /><em>Three Simple Steps</em></h2>
          </div>
          <div className="how-grid rv d1" ref={addRevRef}>
            <div className="how-step">
              <div className="how-n">01</div>
              <div className="how-ib">🔍</div>
              <div className="how-t">Search &amp; Compare</div>
              <div className="how-d">Pick a city, budget and type. Look through photos and videos, and see clearly whether a listing is from an owner or an agent.</div>
            </div>
            <div className="how-step">
              <div className="how-n">02</div>
              <div className="how-ib">📞</div>
              <div className="how-t">Contact Directly</div>
              <div className="how-d">Message the owner or agent on WhatsApp, or call them. There is no middleman fee on Rentofer.</div>
            </div>
            <div className="how-step">
              <div className="how-n">03</div>
              <div className="how-ib">🏡</div>
              <div className="how-t">Visit &amp; Decide</div>
              <div className="how-d">See the property in person, check the documents, and get the rental agreement in writing before you pay any deposit.</div>
            </div>
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="feat-sec">
        <div className="wrap">
          <div className="rv" ref={addRevRef}>
            <div className="eyebrow">Why Rentofer</div>
            <h2 className="sh2">Simple, Honest,<br /><em>Built For Renters</em></h2>
          </div>
          <div className="feat-grid rv d1" ref={addRevRef}>
            <div className="fc" style={{ "--fcc": "var(--gold)", "--fcb": "var(--gold-b)", "--fcbg": "rgba(37,99,235,.025)" }}>
              <div className="fc-ic">🛡️</div>
              <div className="fc-t">Reviewed Before Going Live</div>
              <div className="fc-d">Our team looks at every listing before it appears on the site, so incomplete or suspicious posts are held back.</div>
            </div>
            <div className="fc" style={{ "--fcc": "var(--teal)", "--fcb": "var(--teal-b)", "--fcbg": "rgba(16,185,129,.025)" }}>
              <div className="fc-ic">🔑</div>
              <div className="fc-t">Owner or Agent — Clearly Shown</div>
              <div className="fc-d">Every listing says who posted it, so you always know whether you are speaking to the owner or to an agent.</div>
            </div>
            <div className="fc wide" style={{ "--fcc": "var(--gold)", "--fcb": "var(--gold-b)", "--fcbg": "rgba(37,99,235,.02)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 36 }}>
                <div>
                  <div className="fc-ic">⚡</div>
                  <div className="fc-t">Zero Brokerage</div>
                  <div className="fc-d">Rentofer is free for tenants and owners. We do not take any commission on rent or deposits.</div>
                  <div className="fc-ns"><div><div className="fn-v">₹0</div><div className="fn-l">Platform fee</div></div></div>
                </div>
                <div>
                  <div className="fc-ic">🎥</div>
                  <div className="fc-t">Photos &amp; Videos</div>
                  <div className="fc-d">Listings can carry up to 20 photos and several videos, so you can see the home properly before you visit.</div>
                  <div className="fc-ns"><div><div className="fn-v">20</div><div className="fn-l">Photos per listing</div></div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CITIES */}
      <section className="city-sec">
        <div className="wrap">
          <div className="rv" ref={addRevRef}>
            <div className="eyebrow">Browse By City</div>
            <h2 className="sh2">Start With Your <em>City</em></h2>
          </div>
          <div className="city-grid rv d1" ref={addRevRef}>
            {CITIES.map((c) => (
              <a className="cc" href="#listings" onClick={(e) => { e.preventDefault(); pickCity(c.name); }} key={c.name}>
                <span className="cc-flag">{c.flag}</span><div className="cc-nm">{c.name}</div><div className="cc-ct">Explore →</div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* OWNER CTA */}
      <section className="own-sec">
        <div className="wrap">
          <div className="own-inner rv" ref={addRevRef}>
            <div>
              <div className="eyebrow" style={{ marginBottom: 16 }}>For Owners &amp; Agents</div>
              <h2 className="own-h2">List Your Property,<br />Reach <em>Genuine</em> Tenants</h2>
              <p className="own-p">Post your home or commercial space in a few minutes. Tenants contact you straight on WhatsApp or phone — no commission, no middleman.</p>
              <div className="own-perks">
                <div className="perk"><div className="perk-dot">✅</div>Free listing — no upfront cost</div>
                <div className="perk"><div className="perk-dot">📸</div>Up to 20 photos and videos per listing</div>
                <div className="perk"><div className="perk-dot">🔑</div>Post as an owner or as an agent</div>
                <div className="perk"><div className="perk-dot">📊</div>Dashboard to edit details and change your cover photo</div>
                <div className="perk"><div className="perk-dot">📞</div>Direct tenant contact</div>
              </div>
              <div className="own-ctas">
                <Link className="cta-main" href="/post-property">🏠 List a Home Free</Link>
                <Link className="cta-sec" href="/post-commercial">🏢 List a Commercial Space</Link>
              </div>
            </div>
            <div className="mock">
              <div className="mock-bar">
                <div className="md md1" /><div className="md md2" /><div className="md md3" />
                <div className="mock-url">rentofer.com/post-property</div>
              </div>
              <div className="mock-body">
                <div className="mock-stats">
                  <div className="ms"><div className="msv" style={{ color: "var(--gold)" }}>3</div><div className="msl">Easy steps</div></div>
                  <div className="ms"><div className="msv" style={{ color: "var(--teal)" }}>₹0</div><div className="msl">To list</div></div>
                  <div className="ms"><div className="msv" style={{ color: "var(--gold-lt)" }}>20</div><div className="msl">Photos</div></div>
                </div>
                <div>
                  <div className="mrow"><div className="mrn">1 · Basic details</div><span className="mrs mrs-new">Start</span><div className="mrt" /></div>
                  <div className="mrow"><div className="mrn">2 · Amenities &amp; contact</div><span className="mrs mrs-ok">Next</span><div className="mrt" /></div>
                  <div className="mrow"><div className="mrn">3 · Photos, videos &amp; review</div><span className="mrs mrs-ok">Submit</span><div className="mrt" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GUIDES */}
      <section className="lx-sec" style={{ paddingBottom: 60 }}>
        <div className="wrap">
          <div className="rv" ref={addRevRef}>
            <div className="eyebrow">Guides</div>
            <h2 className="sh2">Rent <em>Smarter</em></h2>
          </div>
          <div className="lx-guides rv d1" ref={addRevRef}>
            <Link className="lx-guide" href="/tenant-guide">
              <div className="g-ic">📘</div><div className="g-t">Tenant Guide</div>
              <div className="g-d">What to check before you rent, how deposits and agreements work, and how to budget for your move.</div>
            </Link>
            <Link className="lx-guide" href="/owner-guide">
              <div className="g-ic">📗</div><div className="g-t">Owner Guide</div>
              <div className="g-d">How to write a good listing, take better photos and find the right tenant.</div>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="faq-sec">
        <div className="wrap">
          <div className="rv" style={{ textAlign: "center" }} ref={addRevRef}>
            <div className="eyebrow" style={{ justifyContent: "center" }}>Got Questions?</div>
            <h2 className="sh2" style={{ textAlign: "center" }}>Frequently Asked <em>Questions</em></h2>
          </div>
          <div className="faq-list rv d1" ref={addRevRef}>
            {FAQS.map((f, i) => (
              <div className={`faq-item ${faqOpen === i ? "open" : ""}`} key={f.q}>
                <button className="faq-q" onClick={() => setFaqOpen((cur) => (cur === i ? null : i))}>
                  {f.q}<span className="faq-q-ic">+</span>
                </button>
                <div className="faq-a" style={{ maxHeight: faqOpen === i ? 300 : 0 }}>
                  <div className="faq-a-in">{f.a}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer>
        <div className="wrap">
          <div className="fg">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 16 }}>
                <div className="nav-gem" style={{ width: 30, height: 30, fontSize: 14 }}>💎</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 1 }}><span className="nw-sr" style={{ fontSize: 17, color: "#fff" }}>Rentofer</span></div>
              </div>
              <p className="fb-desc">Free rental listings for homes, PGs and commercial spaces. Zero brokerage, direct contact with owners and agents.</p>
            </div>
            <div>
              <div className="ffc-t">For Tenants</div>
              <Link className="fl" href="/properties">→ Homes for Rent</Link>
              <Link className="fl" href="/commercial">→ Commercial Spaces</Link>
              <Link className="fl" href="/tenant-guide">→ Tenant Guide</Link>
            </div>
            <div>
              <div className="ffc-t">For Owners &amp; Agents</div>
              <Link className="fl" href="/post-property">→ List a Home</Link>
              <Link className="fl" href="/post-commercial">→ List a Commercial Space</Link>
              <Link className="fl" href="/owner-guide">→ Owner Guide</Link>
              <Link className="fl" href="/profile">→ My Dashboard</Link>
            </div>
            <div>
              <div className="ffc-t">Company</div>
              <Link className="fl" href="/privacy">→ Privacy Policy</Link>
              <Link className="fl" href="/terms">→ Terms of Service</Link>
              <Link className="fl" href="/login">→ Sign In</Link>
            </div>
          </div>
          <div className="foot-bot">
            <div className="foot-copy">
              © 2026 Rentofer. All rights reserved.<br />
              <Link href="/privacy">Privacy Policy</Link> · <Link href="/terms">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>

      <Link className="fab" href="/post-property"><span>➕</span><span className="fab-lbl">List Property</span></Link>

      <button className={`bt-top ${showBackTop ? "show" : ""}`} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top">↑</button>
    </div>
  );
}
