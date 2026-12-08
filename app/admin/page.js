"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import "./page.css";

/* Only these accounts can open the panel. Real protection comes from your Firestore rules (see firestore-rules-admin.txt). */
const ADMIN_EMAILS = ["piyushmishra1903@gmail.com"];

const SOURCES = [
  { coll: "properties", kind: "flat", label: "Flat / PG" },
  { coll: "commercialProperties", kind: "commercial", label: "Commercial" },
  { coll: "services", kind: "service", label: "Service" },
  { coll: "service_providers", kind: "service", label: "Service" },
];
const KIND_LABEL = { flat: "Flats & PGs", commercial: "Commercial", service: "Services" };
const KIND_ICON = { flat: "🏠", commercial: "🏢", service: "🔧" };

const inr = (n) => Number(n || 0).toLocaleString("en-IN");
const short = (n) => (n >= 10000000 ? (n / 10000000).toFixed(1) + "Cr" : n >= 100000 ? (n / 100000).toFixed(1) + "L" : n >= 1000 ? (n / 1000).toFixed(1) + "K" : String(n));

function ago(ms) {
  if (!ms) return "just now";
  const s = Math.max(1, Math.floor((Date.now() - ms) / 1000));
  if (s < 60) return s + "s ago";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h ago";
  const d = Math.floor(h / 24);
  return d < 30 ? d + "d ago" : new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function normalize(src, id, d) {
  const st = String(d.status || "").toLowerCase();
  let status = "pending";
  if (["rejected", "removed", "hidden", "suspended"].includes(st)) status = "rejected";
  else if (d.approved === true) status = "live";
  const photos = (Array.isArray(d.images) && d.images.length ? d.images : Array.isArray(d.photos) && d.photos.length ? d.photos : [d.coverImage || d.coverPhoto || d.photo || d.logo].filter(Boolean)).filter(Boolean);
  const place = src.kind === "flat" ? d.locality : d.area;
  return {
    key: src.coll + "/" + id,
    id,
    coll: src.coll,
    kind: src.kind,
    title: d.title || d.name || d.businessName || "Untitled",
    type: d.type || d.category || "",
    city: d.city || "",
    place: typeof place === "string" ? place : "",
    price: Number(d.price ?? d.priceFrom ?? d.startingPrice ?? 0) || 0,
    ownerName: d.owner?.name || d.ownerName || d.businessName || "—",
    phone: d.owner?.phone || d.phone || "",
    whatsapp: d.owner?.whatsapp || d.whatsapp || d.owner?.phone || d.phone || "",
    email: d.owner?.email || d.email || "",
    ownerUid: d.ownerUid || d.owner?.uid || d.uid || "",
    status,
    verified: !!(d.verified ?? d.isVerified),
    verifyField: "isVerified" in d && !("verified" in d) ? "isVerified" : "verified",
    views: Number(d.views) || 0,
    enquiries: Number(d.enquiries) || 0,
    photos,
    description: d.description || "",
    amenities: Array.isArray(d.amenities) ? d.amenities : Array.isArray(d.tags) ? d.tags : [],
    deposit: Number(d.deposit) || 0,
    rejectReason: d.rejectReason || "",
    createdMs: d.createdAt?.toMillis?.() || 0,
    updatedMs: d.reviewedAt?.toMillis?.() || d.updatedAt?.toMillis?.() || d.createdAt?.toMillis?.() || 0,
  };
}

/* ── small UI helpers ── */
function Tilt({ children, className = "", max = 9, onClick }) {
  const ref = useRef(null);
  const move = (e) => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover:hover)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateZ(6px)`;
    el.style.setProperty("--gx", (x + 0.5) * 100 + "%");
    el.style.setProperty("--gy", (y + 0.5) * 100 + "%");
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} className={"tilt " + className} onMouseMove={move} onMouseLeave={leave} onClick={onClick}>
      {children}
    </div>
  );
}

function Bars3D({ data, color = "cyan", empty = "No data yet" }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length || data.every((d) => d.value === 0)) return <div className="empty-mini">{empty}</div>;
  return (
    <div className="bars3d">
      {data.map((d, i) => (
        <div className="b3-col" key={d.label + i} title={`${d.label}: ${d.value}`}>
          <div className="b3-val">{d.value}</div>
          <div className="b3-stage">
            <div className={"b3 " + (d.color || color)} style={{ height: Math.max(4, (d.value / max) * 100) + "%", transitionDelay: i * 40 + "ms" }} />
          </div>
          <div className="b3-lbl">{d.label}</div>
        </div>
      ))}
    </div>
  );
}

function Pill({ status }) {
  const map = { live: "Live", pending: "Pending", rejected: "Rejected" };
  return <span className={"pill " + status}>{map[status]}</span>;
}

export default function AdminPage() {
  const [gate, setGate] = useState("checking"); // checking | signedout | denied | ok
  const [user, setUser] = useState(null);
  const [raw, setRaw] = useState({});
  const [reports, setReports] = useState([]);
  const [repFilter, setRepFilter] = useState("open");
  const [errors, setErrors] = useState({});
  const [synced, setSynced] = useState(0);
  const [tab, setTab] = useState("overview");
  const [toasts, setToasts] = useState([]);
  const [sound, setSound] = useState(false);
  const [detail, setDetail] = useState(null); // item key
  const [rejecting, setRejecting] = useState(null); // item or "bulk"
  const [reason, setReason] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [q, setQ] = useState("");
  const [fKind, setFKind] = useState("all");
  const [fStatus, setFStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [busy, setBusy] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [, tick] = useState(0);
  const soundRef = useRef(false);
  const audioRef = useRef(null);
  soundRef.current = sound;

  /* ── toasts + sound ── */
  const toast = useCallback((msg, type = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-3), { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  const beep = useCallback(() => {
    if (!soundRef.current) return;
    try {
      const ctx = audioRef.current || (audioRef.current = new (window.AudioContext || window.webkitAudioContext)());
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      o.start();
      o.stop(ctx.currentTime + 0.36);
    } catch (_) {}
  }, []);

  /* ── auth gate ── */
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setGate("signedout");
      else if (ADMIN_EMAILS.includes((u.email || "").toLowerCase())) setGate("ok");
      else setGate("denied");
    });
  }, []);

  /* ── live data ── */
  useEffect(() => {
    if (gate !== "ok") return;
    const unsubs = SOURCES.map((src) => {
      let first = true;
      return onSnapshot(
        collection(db, src.coll),
        (snap) => {
          setRaw((p) => ({ ...p, [src.coll]: snap.docs.map((d) => normalize(src, d.id, d.data())) }));
          setErrors((p) => {
            if (!p[src.coll]) return p;
            const n = { ...p };
            delete n[src.coll];
            return n;
          });
          setSynced(Date.now());
          if (!first) {
            snap.docChanges().forEach((ch) => {
              if (ch.type === "added" && !ch.doc.metadata.hasPendingWrites) {
                toast(`🆕 New ${src.label} submitted: ${normalize(src, ch.doc.id, ch.doc.data()).title}`, "new");
                beep();
              }
            });
          }
          first = false;
        },
        (err) => setErrors((p) => ({ ...p, [src.coll]: err.code || err.message }))
      );
    });
    return () => unsubs.forEach((u) => u());
  }, [gate, toast, beep]);

  /* tenant reports (listings flagged from the property page) */
  useEffect(() => {
    if (gate !== "ok") return;
    return onSnapshot(
      collection(db, "reports"),
      (snap) => {
        const rows = snap.docs.map((d) => {
          const x = d.data();
          const ms = x.createdAt?.toMillis ? x.createdAt.toMillis() : x.createdAt?.seconds ? x.createdAt.seconds * 1000 : 0;
          return { id: d.id, ...x, createdMs: ms };
        });
        rows.sort((a, b) => b.createdMs - a.createdMs);
        setReports(rows);
      },
      () => {}
    );
  }, [gate]);

  /* keep "x min ago" labels fresh */
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const items = useMemo(() => Object.values(raw).flat(), [raw]);
  const pending = useMemo(() => items.filter((i) => i.status === "pending").sort((a, b) => a.createdMs - b.createdMs), [items]);
  const openReports = useMemo(() => reports.filter((r) => (r.status || "open") === "open"), [reports]);

  useEffect(() => {
    document.title = (pending.length + openReports.length ? `(${pending.length + openReports.length}) ` : "") + "Admin — Rentofer";
  }, [pending.length, openReports.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setDetail(null);
        setRejecting(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* ── metrics ── */
  const stats = useMemo(() => {
    const by = { live: 0, pending: 0, rejected: 0 };
    let views = 0;
    const owners = new Set();
    const cities = {};
    const types = {};
    const kinds = { flat: 0, commercial: 0, service: 0 };
    items.forEach((i) => {
      by[i.status]++;
      views += i.views;
      if (i.ownerUid) owners.add(i.ownerUid);
      if (i.city) cities[i.city] = (cities[i.city] || 0) + 1;
      if (i.type) types[i.type] = (types[i.type] || 0) + 1;
      kinds[i.kind]++;
    });
    const days = [];
    for (let k = 13; k >= 0; k--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - k);
      days.push({ start: d.getTime(), label: d.getDate() + "/" + (d.getMonth() + 1), value: 0 });
    }
    items.forEach((i) => {
      const slot = [...days].reverse().find((x) => i.createdMs >= x.start);
      if (slot && i.createdMs) slot.value++;
    });
    const top = (o, n = 8) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, value]) => ({ label, value }));
    const decided = by.live + by.rejected;
    return { by, views, owners: owners.size, days, cities: top(cities), types: top(types), kinds, total: items.length, approvalRate: decided ? Math.round((by.live / decided) * 100) : 0 };
  }, [items]);

  /* ── actions ── */
  const run = useCallback(
    async (list, patchFor, doneMsg) => {
      setBusy(true);
      let ok = 0;
      let lastErr = "";
      for (const it of list) {
        try {
          await updateDoc(doc(db, it.coll, it.id), { ...patchFor(it), updatedAt: serverTimestamp(), reviewedAt: serverTimestamp(), reviewedBy: user?.email || "admin" });
          ok++;
        } catch (e) {
          lastErr = e.code || e.message;
        }
      }
      setBusy(false);
      if (ok) toast(`${doneMsg}${list.length > 1 ? ` (${ok}/${list.length})` : ""}`, "ok");
      if (ok < list.length) toast(lastErr.includes("permission") ? "⛔ Permission denied — update your Firestore rules (see firestore-rules-admin.txt)." : "⚠️ Some updates failed: " + lastErr, "err");
      setSelected(new Set());
      return ok;
    },
    [toast, user]
  );
  const approve = (list) => run(list, () => ({ approved: true, status: "active", rejectReason: "" }), "✅ Approved");
  const restore = (list) => run(list, () => ({ approved: false, status: "pending" }), "↩️ Moved back to pending");
  const reject = async (list, why) => {
    await run(list, () => ({ approved: false, status: "rejected", rejectReason: why || "" }), "🚫 Rejected");
    setRejecting(null);
    setReason("");
  };
  const shownReports = useMemo(() => reports.filter((r) => (repFilter === "all" ? true : (r.status || "open") === repFilter)), [reports, repFilter]);
  const setReportStatus = async (r, status, msg) => {
    try {
      await updateDoc(doc(db, "reports", r.id), { status, handledAt: serverTimestamp(), handledBy: user?.email || "admin" });
      toast(msg, "ok");
    } catch (e) {
      toast((e.code || "").includes("permission") ? "⛔ Permission denied — add the reports rule (firestore-rules-reports.txt)." : "⚠️ " + (e.message || "Update failed"), "err");
    }
  };
  const takeDownReported = async (r) => {
    if (!r.listingId || !r.collection) { toast("⚠️ This report has no listing attached.", "err"); return; }
    if (!window.confirm(`Take down "${r.title || "this listing"}"? It will disappear from the site.`)) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, r.collection, r.listingId), {
        approved: false,
        status: "rejected",
        rejectReason: "Removed after a report: " + (r.reason || "reported"),
        updatedAt: serverTimestamp(),
        reviewedAt: serverTimestamp(),
        reviewedBy: user?.email || "admin",
      });
      await updateDoc(doc(db, "reports", r.id), { status: "actioned", handledAt: serverTimestamp(), handledBy: user?.email || "admin" });
      toast("🚫 Listing taken down", "ok");
    } catch (e) {
      toast((e.code || "").includes("permission") ? "⛔ Permission denied — update your Firestore rules." : "⚠️ " + (e.message || "Could not take down"), "err");
    }
    setBusy(false);
  };
  const reportLink = (r) => (r.collection === "commercialProperties" ? `/commercial-detail?id=${r.listingId}` : `/property-detail?id=${r.listingId}`);

  const toggleVerify = (it) => run([it], (x) => ({ [x.verifyField]: !x.verified }), it.verified ? "Verification removed" : "✓ Marked verified");
  const remove = async (it) => {
    if (!window.confirm(`Permanently delete "${it.title}"? This cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, it.coll, it.id));
      toast("🗑️ Deleted", "ok");
      setDetail(null);
    } catch (e) {
      toast((e.code || "").includes("permission") ? "⛔ Permission denied — update your Firestore rules." : "⚠️ " + (e.message || "Delete failed"), "err");
    }
  };

  const toggleSel = (key) =>
    setSelected((s) => {
      const n = new Set(s);
      n.has(key) ? n.delete(key) : n.add(key);
      return n;
    });

  const publicLink = (it) => (it.kind === "flat" ? `/property-detail?id=${it.id}` : it.kind === "commercial" ? `/commercial-detail?id=${it.id}` : "");
  const waLink = (it) => {
    let d = String(it.whatsapp || "").replace(/\D/g, "");
    if (d.length === 10) d = "91" + d;
    return d.length >= 11 ? `https://wa.me/${d}` : "";
  };

  /* ── listings table data ── */
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    let r = items.filter((i) => (fKind === "all" || i.kind === fKind) && (fStatus === "all" || i.status === fStatus));
    if (s) r = r.filter((i) => [i.title, i.city, i.place, i.ownerName, i.phone, i.type, i.id].some((v) => String(v || "").toLowerCase().includes(s)));
    const cmp = { newest: (a, b) => b.createdMs - a.createdMs, oldest: (a, b) => a.createdMs - b.createdMs, views: (a, b) => b.views - a.views, price: (a, b) => b.price - a.price };
    return r.sort(cmp[sort]);
  }, [items, q, fKind, fStatus, sort]);


  const activity = useMemo(() => [...items].sort((a, b) => b.updatedMs - a.updatedMs).slice(0, 9), [items]);
  const det = detail ? items.find((i) => i.key === detail) : null;
  const errList = Object.entries(errors);

  /* ── gate screens ── */
  if (gate !== "ok") {
    return (
      <div className="admin-page gate">
        <div className="bg-grid3d" />
        <div className="gate-card">
          <div className="gate-gem">💎</div>
          {gate === "checking" && <div className="gate-t">Checking access…</div>}
          {gate === "signedout" && (
            <>
              <div className="gate-t">Admin sign-in required</div>
              <p>Sign in with your administrator account to continue.</p>
              <a className="btn primary" href="/login">Sign In</a>
            </>
          )}
          {gate === "denied" && (
            <>
              <div className="gate-t">Access denied</div>
              <p>{user?.email} is not an administrator account.</p>
              <div className="gate-row">
                <a className="btn ghost" href="/">Go Home</a>
                <button className="btn primary" onClick={() => signOut(auth)}>Switch account</button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const NAV = [
    { id: "overview", ic: "🧭", l: "Overview" },
    { id: "queue", ic: "📥", l: "Review Queue", n: pending.length },
    { id: "listings", ic: "🗂️", l: "All Listings", n: items.length },
    { id: "reports", ic: "🚩", l: "Reports", n: openReports.length },
    { id: "analytics", ic: "📊", l: "Analytics" },
  ];

  const ListingCard = ({ it }) => (
    <Tilt className="qcard" max={6}>
      <label className="qsel" onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={selected.has(it.key)} onChange={() => toggleSel(it.key)} />
        <span />
      </label>
      <div className="qimg" onClick={() => setDetail(it.key)}>
        {it.photos[0] ? <img src={it.photos[0]} alt="" loading="lazy" /> : <div className="qph">{KIND_ICON[it.kind]}</div>}
        <span className="kchip">{KIND_ICON[it.kind]} {it.type || KIND_LABEL[it.kind]}</span>
        <span className="age">{ago(it.createdMs)}</span>
      </div>
      <div className="qbody">
        <div className="qtitle" onClick={() => setDetail(it.key)}>{it.title}</div>
        <div className="qmeta">📍 {[it.place, it.city].filter(Boolean).join(", ") || "—"}</div>
        <div className="qmeta">👤 {it.ownerName}{it.phone ? " · " + it.phone : ""}</div>
        <div className="qprice">{it.price ? "₹" + inr(it.price) : "—"}</div>
        <div className="qact">
          <button className="btn ok" disabled={busy} onClick={() => approve([it])}>✓ Approve</button>
          <button className="btn danger" disabled={busy} onClick={() => setRejecting(it)}>✕ Reject</button>
          <button className="btn ghost" onClick={() => setDetail(it.key)}>View</button>
        </div>
      </div>
    </Tilt>
  );

  return (
    <div className="admin-page">
      <div className="bg-grid3d" />
      <div className="bg-orb o1" />
      <div className="bg-orb o2" />

      <aside className={"side" + (navOpen ? " open" : "")}>
        <div className="brand"><span className="gem">💎</span><div><b>Rentofer</b><small>ADMIN CONSOLE</small></div></div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={"nav-i" + (tab === n.id ? " on" : "")} onClick={() => { setTab(n.id); setNavOpen(false); }}>
              <span>{n.ic}</span>{n.l}
              {n.n ? <em className={n.id === "queue" ? "hot" : ""}>{n.n}</em> : null}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <a href="/" className="nav-i"><span>🌐</span>View website</a>
          <div className="me">{user?.email}</div>
          <button className="nav-i" onClick={() => signOut(auth)}><span>⎋</span>Sign out</button>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <button className="burger" onClick={() => setNavOpen((o) => !o)}>☰</button>
          <div>
            <h1>{NAV.find((n) => n.id === tab).l}</h1>
            <div className="sub">{tab === "overview" ? "Everything happening on the platform, updating live." : tab === "queue" ? "New listings waiting for your decision." : tab === "listings" ? "Search, filter and manage every listing." : tab === "reports" ? "Listings that tenants flagged as wrong, fake or already rented." : "How the platform is growing."}</div>
          </div>
          <div className="top-r">
            <button className={"chip" + (sound ? " on" : "")} onClick={() => setSound((s) => !s)} title="Play a sound when a new listing arrives">{sound ? "🔔 Sound on" : "🔕 Sound off"}</button>
            <span className={"live" + (errList.length ? " warn" : "")}><i />{errList.length ? "PARTIAL" : "LIVE"}{synced ? " · " + new Date(synced).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : ""}</span>
          </div>
        </header>

        {errList.length > 0 && (
          <div className="banner">
            ⚠️ Can't read: {errList.map(([c, e]) => `${c} (${e})`).join(", ")}. {errList.some(([, e]) => String(e).includes("permission")) ? "Add the admin rules from firestore-rules-admin.txt in Firebase → Firestore → Rules." : ""}
          </div>
        )}

        {/* ───────── OVERVIEW ───────── */}
        {tab === "overview" && (
          <>
            <section className="hero">
              <div className="hero-l">
                <div className="eyebrow">Today</div>
                <h2>{pending.length ? <>You have <em>{pending.length}</em> listing{pending.length > 1 ? "s" : ""} to review</> : <>You're all <em>caught up</em></>}</h2>
                <p>{stats.by.live} live · {stats.by.rejected} rejected · {stats.total} total across {Object.keys(raw).length ? "all collections" : "…"}</p>
                <div className="hero-btns">
                  <button className="btn primary" onClick={() => setTab("queue")}>Open review queue →</button>
                  {pending.length > 0 && <button className="btn ghost" disabled={busy} onClick={() => window.confirm(`Approve all ${pending.length} pending listings?`) && approve(pending)}>Approve all</button>}
                </div>
              </div>
              <div className="cube-scene" aria-hidden="true">
                <div className="cube">
                  <div className="face f1"><b>{stats.by.pending}</b><span>Pending</span></div>
                  <div className="face f2"><b>{stats.by.live}</b><span>Live</span></div>
                  <div className="face f3"><b>{stats.by.rejected}</b><span>Rejected</span></div>
                  <div className="face f4"><b>{stats.total}</b><span>Total</span></div>
                </div>
                <div className="cube-shadow" />
              </div>
            </section>

            <section className="kpis">
              {[
                { l: "Pending review", v: stats.by.pending, c: "amber", ic: "⏳", go: "queue" },
                { l: "Live listings", v: stats.by.live, c: "green", ic: "✅", go: "listings" },
                { l: "Total views", v: stats.views, c: "cyan", ic: "👁", go: "analytics" },
                { l: "Listing owners", v: stats.owners, c: "violet", ic: "🧑‍💼", go: "analytics" },
              ].map((k) => (
                <Tilt key={k.l} className={"kpi " + k.c} onClick={() => setTab(k.go)}>
                  <div className="kpi-ic">{k.ic}</div>
                  <div className="kpi-v">{short(k.v)}</div>
                  <div className="kpi-l">{k.l}</div>
                  <div className="glare" />
                </Tilt>
              ))}
            </section>

            <section className="grid2">
              <div className="panel">
                <div className="panel-h"><h3>Submissions · last 14 days</h3><span>{stats.days.reduce((a, d) => a + d.value, 0)} new</span></div>
                <Bars3D data={stats.days} color="cyan" empty="No submissions in the last 14 days" />
              </div>
              <div className="panel">
                <div className="panel-h"><h3>Live activity</h3><span className="dot-live" /></div>
                <div className="feed">
                  {activity.length === 0 && <div className="empty-mini">Waiting for activity…</div>}
                  {activity.map((it) => (
                    <button key={it.key} className="feed-i" onClick={() => setDetail(it.key)}>
                      <span className="feed-ic">{KIND_ICON[it.kind]}</span>
                      <span className="feed-t"><b>{it.title}</b><small>{it.status === "pending" ? "Submitted for review" : it.status === "live" ? "Approved & live" : "Rejected"} · {it.ownerName}</small></span>
                      <Pill status={it.status} /><time>{ago(it.updatedMs)}</time>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="grid3">
              {Object.keys(KIND_LABEL).map((k) => {
                const n = stats.kinds[k];
                const live = items.filter((i) => i.kind === k && i.status === "live").length;
                return (
                  <div className="panel mini" key={k}>
                    <div className="mini-top"><span>{KIND_ICON[k]}</span><b>{n}</b></div>
                    <div className="mini-l">{KIND_LABEL[k]}</div>
                    <div className="bar"><i style={{ width: n ? (live / n) * 100 + "%" : "0%" }} /></div>
                    <small>{live} live · {n - live} other</small>
                  </div>
                );
              })}
            </section>
          </>
        )}

        {/* ───────── QUEUE ───────── */}
        {tab === "queue" && (
          <>
            <div className="toolbar">
              <div className="grow">{pending.length} waiting · oldest first</div>
              {selected.size > 0 && (
                <>
                  <span className="sel-n">{selected.size} selected</span>
                  <button className="btn ok" disabled={busy} onClick={() => approve(items.filter((i) => selected.has(i.key)))}>✓ Approve selected</button>
                  <button className="btn danger" disabled={busy} onClick={() => setRejecting("bulk")}>✕ Reject selected</button>
                  <button className="btn ghost" onClick={() => setSelected(new Set())}>Clear</button>
                </>
              )}
              {selected.size === 0 && pending.length > 0 && <button className="btn ghost" onClick={() => setSelected(new Set(pending.map((p) => p.key)))}>Select all</button>}
            </div>
            {pending.length === 0 ? (
              <div className="empty"><div className="empty-ic">🎉</div><h3>Inbox zero</h3><p>No listings are waiting. New submissions will appear here instantly.</p></div>
            ) : (
              <div className="qgrid">{pending.map((it) => <Fragment key={it.key}>{ListingCard({ it })}</Fragment>)}</div>
            )}
          </>
        )}

        {/* ───────── LISTINGS ───────── */}
        {tab === "listings" && (
          <>
            <div className="toolbar">
              <input className="search" placeholder="Search title, city, owner, phone, ID…" value={q} onChange={(e) => setQ(e.target.value)} />
              <select value={fKind} onChange={(e) => setFKind(e.target.value)}>
                <option value="all">All types</option>
                {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
                <option value="all">Any status</option><option value="pending">Pending</option><option value="live">Live</option><option value="rejected">Rejected</option>
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="views">Most viewed</option><option value="price">Highest price</option>
              </select>
            </div>
            <div className="panel table-wrap">
              <table>
                <thead><tr><th>Listing</th><th>Owner</th><th>Status</th><th>Views</th><th>Added</th><th /></tr></thead>
                <tbody>
                  {filtered.slice(0, 200).map((it) => (
                    <tr key={it.key}>
                      <td>
                        <div className="tcell" onClick={() => setDetail(it.key)}>
                          <div className="thumb">{it.photos[0] ? <img src={it.photos[0]} alt="" loading="lazy" /> : KIND_ICON[it.kind]}</div>
                          <div><b>{it.title}</b><small>{KIND_ICON[it.kind]} {it.type || KIND_LABEL[it.kind]} · {[it.place, it.city].filter(Boolean).join(", ") || "—"}{it.price ? " · ₹" + inr(it.price) : ""}</small></div>
                        </div>
                      </td>
                      <td><b>{it.ownerName}</b><small>{it.phone}</small></td>
                      <td><Pill status={it.status} />{it.verified && <span className="vtag">✓ Verified</span>}</td>
                      <td>{inr(it.views)}</td>
                      <td>{ago(it.createdMs)}</td>
                      <td className="tact">
                        {it.status !== "live" && <button className="btn ok sm" disabled={busy} onClick={() => approve([it])}>Approve</button>}
                        {it.status === "live" && <button className="btn ghost sm" disabled={busy} onClick={() => toggleVerify(it)}>{it.verified ? "Unverify" : "Verify"}</button>}
                        {it.status === "live" && <button className="btn danger sm" disabled={busy} onClick={() => setRejecting(it)}>Take down</button>}
                        {it.status === "pending" && <button className="btn danger sm" disabled={busy} onClick={() => setRejecting(it)}>Reject</button>}
                        {it.status === "rejected" && <button className="btn ghost sm" disabled={busy} onClick={() => restore([it])}>Restore</button>}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && <tr><td colSpan={6}><div className="empty-mini">No listings match your filters.</div></td></tr>}
                </tbody>
              </table>
              {filtered.length > 200 && <div className="more">Showing first 200 of {filtered.length}. Narrow your search to see the rest.</div>}
            </div>
          </>
        )}

        {/* ───────── REPORTS ───────── */}
        {tab === "reports" && (
          <>
            <div className="toolbar">
              <div className="grow">{openReports.length} open report{openReports.length === 1 ? "" : "s"} · {reports.length} total</div>
              <select value={repFilter} onChange={(e) => setRepFilter(e.target.value)}>
                <option value="open">Open</option>
                <option value="actioned">Taken down</option>
                <option value="dismissed">Dismissed</option>
                <option value="all">All</option>
              </select>
            </div>
            <div className="panel table-wrap">
              <table>
                <thead><tr><th>Listing</th><th>Reason</th><th>When</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {shownReports.map((r) => {
                    const st = r.status || "open";
                    return (
                      <tr key={r.id}>
                        <td>
                          <b>{r.title || "Listing"}</b>
                          {r.listingId && <small><a className="vtag" style={{ marginLeft: 0 }} href={reportLink(r)} target="_blank" rel="noopener noreferrer">Open listing ↗</a></small>}
                        </td>
                        <td>
                          <b>{r.reason || "—"}</b>
                          {r.note && <small style={{ display: "block", whiteSpace: "normal", maxWidth: 320 }}>{r.note}</small>}
                        </td>
                        <td>{ago(r.createdMs)}</td>
                        <td><span className={"pill " + (st === "open" ? "pending" : st === "actioned" ? "rejected" : "live")}>{st === "open" ? "Open" : st === "actioned" ? "Taken down" : "Dismissed"}</span></td>
                        <td className="tact">
                          {st === "open" && (
                            <>
                              <button className="btn danger sm" disabled={busy} onClick={() => takeDownReported(r)}>Take down</button>
                              <button className="btn ghost sm" onClick={() => setReportStatus(r, "dismissed", "Report dismissed")}>Dismiss</button>
                            </>
                          )}
                          {st !== "open" && <button className="btn ghost sm" onClick={() => setReportStatus(r, "open", "Report reopened")}>Reopen</button>}
                        </td>
                      </tr>
                    );
                  })}
                  {shownReports.length === 0 && <tr><td colSpan={5}><div className="empty-mini">{reports.length === 0 ? "No reports yet. When a tenant flags a listing from its page, it will appear here." : "Nothing in this view."}</div></td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ───────── ANALYTICS ───────── */}
        {tab === "analytics" && (
          <>
            <section className="kpis">
              {[
                { l: "Approval rate", v: stats.approvalRate + "%", c: "green", ic: "🎯" },
                { l: "Avg. views / listing", v: stats.by.live ? Math.round(stats.views / Math.max(1, stats.by.live)) : 0, c: "cyan", ic: "👁" },
                { l: "Total enquiries", v: items.reduce((a, i) => a + i.enquiries, 0), c: "violet", ic: "📬" },
                { l: "Cities covered", v: new Set(items.map((i) => i.city).filter(Boolean)).size, c: "amber", ic: "🏙️" },
              ].map((k) => (
                <Tilt key={k.l} className={"kpi " + k.c}>
                  <div className="kpi-ic">{k.ic}</div>
                  <div className="kpi-v">{typeof k.v === "number" ? short(k.v) : k.v}</div>
                  <div className="kpi-l">{k.l}</div>
                  <div className="glare" />
                </Tilt>
              ))}
            </section>
            <section className="grid2">
              <div className="panel"><div className="panel-h"><h3>Top cities</h3><span>by listings</span></div><Bars3D data={stats.cities} color="violet" empty="No city data yet" /></div>
              <div className="panel"><div className="panel-h"><h3>Listing types</h3><span>by count</span></div><Bars3D data={stats.types} color="green" empty="No type data yet" /></div>
            </section>
            <section className="panel">
              <div className="panel-h"><h3>Most viewed listings</h3><span>live only</span></div>
              <div className="feed">
                {[...items].filter((i) => i.status === "live").sort((a, b) => b.views - a.views).slice(0, 6).map((it, i) => (
                  <button key={it.key} className="feed-i" onClick={() => setDetail(it.key)}>
                    <span className="rank">{i + 1}</span>
                    <span className="feed-t"><b>{it.title}</b><small>{KIND_ICON[it.kind]} {[it.place, it.city].filter(Boolean).join(", ")}</small></span>
                    <span className="vw">👁 {inr(it.views)}</span>
                  </button>
                ))}
                {stats.by.live === 0 && <div className="empty-mini">No live listings yet.</div>}
              </div>
            </section>
          </>
        )}
      </main>

      {/* ───────── DETAIL MODAL ───────── */}
      {det && (
        <div className="modal-bg" onClick={() => setDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="x" onClick={() => setDetail(null)}>✕</button>
            <div className="m-gal">
              {det.photos.length ? (
                <>
                  <img className="m-main" src={det.photos[0]} alt="" />
                  <div className="m-thumbs">{det.photos.slice(1, 6).map((p) => <img key={p} src={p} alt="" loading="lazy" />)}</div>
                </>
              ) : <div className="m-main ph">{KIND_ICON[det.kind]}</div>}
            </div>
            <div className="m-body">
              <div className="m-head"><Pill status={det.status} />{det.verified && <span className="vtag">✓ Verified</span>}<span className="kchip static">{KIND_ICON[det.kind]} {det.type || KIND_LABEL[det.kind]}</span></div>
              <h2>{det.title}</h2>
              <div className="m-price">{det.price ? "₹" + inr(det.price) : "Price not set"}</div>
              <dl>
                <dt>Location</dt><dd>{[det.place, det.city].filter(Boolean).join(", ") || "—"}</dd>
                <dt>Owner</dt><dd>{det.ownerName}</dd>
                <dt>Phone</dt><dd>{det.phone || "—"}</dd>
                {det.email && <><dt>Email</dt><dd>{det.email}</dd></>}
                {det.deposit > 0 && <><dt>Deposit</dt><dd>₹{inr(det.deposit)}</dd></>}
                <dt>Views</dt><dd>{inr(det.views)}</dd>
                <dt>Submitted</dt><dd>{det.createdMs ? new Date(det.createdMs).toLocaleString("en-IN") : "—"}</dd>
                <dt>Record ID</dt><dd className="mono">{det.coll}/{det.id}</dd>
                {det.rejectReason && <><dt>Reject reason</dt><dd className="bad">{det.rejectReason}</dd></>}
              </dl>
              {det.description && <p className="m-desc">{det.description}</p>}
              {det.amenities.length > 0 && <div className="m-tags">{det.amenities.slice(0, 14).map((a) => <span key={a}>{a}</span>)}</div>}
              <div className="m-act">
                {det.status !== "live" && <button className="btn ok" disabled={busy} onClick={() => approve([det])}>✓ Approve</button>}
                {det.status !== "rejected" && <button className="btn danger" disabled={busy} onClick={() => setRejecting(det)}>{det.status === "live" ? "Take down" : "✕ Reject"}</button>}
                {det.status === "rejected" && <button className="btn ghost" disabled={busy} onClick={() => restore([det])}>Restore to pending</button>}
                {det.status === "live" && <button className="btn ghost" disabled={busy} onClick={() => toggleVerify(det)}>{det.verified ? "Remove verified" : "Mark verified"}</button>}
              </div>
              <div className="m-links">
                {det.phone && <a href={"tel:" + det.phone.replace(/[^\d+]/g, "")}>📞 Call owner</a>}
                {waLink(det) && <a href={waLink(det)} target="_blank" rel="noopener noreferrer">💬 WhatsApp owner</a>}
                {publicLink(det) && <a href={publicLink(det)} target="_blank" rel="noopener noreferrer">↗ Open public page</a>}
                <button className="lnk-danger" onClick={() => remove(det)}>🗑️ Delete permanently</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────── REJECT MODAL ───────── */}
      {rejecting && (
        <div className="modal-bg" onClick={() => setRejecting(null)}>
          <div className="modal small" onClick={(e) => e.stopPropagation()}>
            <h2>{rejecting === "bulk" ? `Reject ${selected.size} listings` : rejecting.status === "live" ? "Take down listing" : "Reject listing"}</h2>
            {rejecting !== "bulk" && <p className="sub">{rejecting.title}</p>}
            <label className="lbl">Reason (saved with the listing)</label>
            <textarea autoFocus rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Photos are unclear, price missing, duplicate listing…" />
            <div className="chips">
              {["Photos unclear", "Incomplete details", "Duplicate listing", "Suspicious / fake"].map((r) => <button key={r} className="chip" onClick={() => setReason(r)}>{r}</button>)}
            </div>
            <div className="m-act">
              <button className="btn ghost" onClick={() => setRejecting(null)}>Cancel</button>
              <button className="btn danger" disabled={busy} onClick={() => reject(rejecting === "bulk" ? items.filter((i) => selected.has(i.key)) : [rejecting], reason.trim())}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      <div className="toasts">{toasts.map((t) => <div key={t.id} className={"toast " + t.type}>{t.msg}</div>)}</div>
    </div>
  );
}
