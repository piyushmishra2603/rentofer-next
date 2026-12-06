"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import "./page.css";

const ADMIN_EMAIL = "piyushmishra1903@gmail.com";

/* Cloudinary (same account the posting forms use) */
const CLOUD_NAME = "dq3hko9hn";
const UPLOAD_PRESET = "dl6dnzau";
const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
const MAX_PHOTOS = 15;

async function uploadPhoto(file) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", UPLOAD_PRESET);
  fd.append("folder", "smartrent/properties");
  const res = await fetch(CLOUDINARY_URL, { method: "POST", body: fd });
  if (!res.ok) throw new Error("Upload failed (" + res.status + ")");
  const data = await res.json();
  return data.secure_url.replace("/upload/", "/upload/f_auto,q_auto:good/");
}

const STYLES = `
@keyframes cvxFade{from{opacity:0}to{opacity:1}}
@keyframes cvxPop{0%{opacity:0;transform:translateY(34px) scale(.9) rotateX(8deg)}60%{opacity:1;transform:translateY(-4px) scale(1.01) rotateX(0)}100%{opacity:1;transform:none}}
@keyframes cvxSpin{to{transform:rotate(360deg)}}
.owner-dashboard-page .prop-img-wrap{position:relative}
.cvx-chg{position:absolute;right:10px;bottom:10px;z-index:3;border:0;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:999px;font-weight:700;font-size:12px;line-height:1;font-family:inherit;color:#fff;background:rgba(15,23,42,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 6px 18px rgba(0,0,0,.28);transition:transform .15s,background .15s}
.cvx-chg:hover{transform:translateY(-2px);background:rgba(26,86,219,.92)}
.cvx-bg{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(circle at 30% 20%,rgba(37,99,235,.35),transparent 55%),rgba(10,15,30,.66);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);animation:cvxFade .2s ease;perspective:1200px}
.cvx-modal{position:relative;width:100%;max-width:640px;max-height:92vh;display:flex;flex-direction:column;overflow:hidden;border-radius:24px;background:var(--card,#fff);color:var(--text,#0f172a);box-shadow:0 40px 90px -20px rgba(2,6,23,.65),0 0 0 1px rgba(255,255,255,.08);animation:cvxPop .46s cubic-bezier(.2,.9,.3,1.15)}
.cvx-banner{position:relative;height:170px;flex:none;background:linear-gradient(135deg,#1e3a8a,#2563eb 55%,#7c3aed);overflow:hidden}
.cvx-banner img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .6s}
.cvx-modal:hover .cvx-banner img{transform:scale(1.04)}
.cvx-banner:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(2,6,23,.15) 0%,rgba(2,6,23,.78) 100%)}
.cvx-banner-txt{position:absolute;left:22px;right:60px;bottom:16px;z-index:2;color:#fff}
.cvx-eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;opacity:.85}
.cvx-title{font-size:20px;font-weight:800;line-height:1.25;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cvx-x{position:absolute;top:14px;right:14px;z-index:3;width:36px;height:36px;border:0;border-radius:50%;cursor:pointer;color:#fff;font-size:16px;background:rgba(15,23,42,.55);backdrop-filter:blur(6px);transition:transform .2s,background .2s}
.cvx-x:hover{transform:rotate(90deg);background:rgba(239,68,68,.9)}
.cvx-tabs{display:flex;gap:6px;padding:12px 18px 0;flex:none}
.cvx-tab{flex:1;border:0;cursor:pointer;padding:11px 10px;border-radius:12px 12px 0 0;font-weight:700;font-size:13px;line-height:1;font-family:inherit;color:var(--text3,#64748b);background:transparent;border-bottom:3px solid transparent;transition:.15s}
.cvx-tab.on{color:var(--blue2,#1a56db);border-bottom-color:var(--blue2,#1a56db);background:var(--blue5,#eff6ff)}
.cvx-body{padding:18px 20px 8px;overflow-y:auto;flex:1}
.cvx-grp{font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:800;color:var(--text3,#64748b);margin:4px 0 10px}
.cvx-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cvx-f{margin-bottom:13px}
.cvx-f label{display:block;font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text2,#334155)}
.cvx-f input,.cvx-f textarea{width:100%;box-sizing:border-box;padding:11px 13px;border-radius:12px;border:1.5px solid var(--border,#e2e8f0);background:var(--bg,#f8fafc);color:inherit;font-weight:500;font-size:14px;line-height:1.4;font-family:inherit;outline:none;transition:border-color .15s,box-shadow .15s}
.cvx-f input:focus,.cvx-f textarea:focus{border-color:var(--blue2,#1a56db);box-shadow:0 0 0 4px rgba(37,99,235,.14);background:var(--card,#fff)}
.cvx-hint{font-size:12px;color:var(--text3,#64748b);margin:0 0 12px;line-height:1.5}
.cvx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin-bottom:14px}
.cvx-ph{position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;cursor:pointer;border:3px solid transparent;background:#e2e8f0;transition:transform .18s,box-shadow .18s,border-color .18s}
.cvx-ph:hover{transform:translateY(-3px) scale(1.02);box-shadow:0 12px 24px -8px rgba(2,6,23,.4)}
.cvx-ph img{width:100%;height:100%;object-fit:cover;display:block}
.cvx-ph.cover{border-color:#f59e0b;box-shadow:0 0 0 4px rgba(245,158,11,.22)}
.cvx-badge{position:absolute;left:6px;top:6px;padding:4px 8px;border-radius:999px;font-weight:800;font-size:10px;line-height:1;font-family:inherit;letter-spacing:.05em;color:#451a03;background:linear-gradient(135deg,#fde68a,#f59e0b)}
.cvx-set{position:absolute;left:0;right:0;bottom:0;padding:18px 6px 6px;text-align:center;font-weight:700;font-size:11px;line-height:1;font-family:inherit;color:#fff;background:linear-gradient(transparent,rgba(2,6,23,.8));opacity:0;transition:opacity .15s}
.cvx-ph:hover .cvx-set{opacity:1}
.cvx-del{position:absolute;right:6px;top:6px;width:24px;height:24px;border:0;border-radius:50%;cursor:pointer;color:#fff;font-size:11px;background:rgba(15,23,42,.7);opacity:0;transition:.15s}
.cvx-ph:hover .cvx-del{opacity:1}
.cvx-del:hover{background:#ef4444}
.cvx-drop{display:flex;flex-direction:column;align-items:center;gap:4px;padding:20px 14px;border-radius:16px;cursor:pointer;text-align:center;border:2px dashed var(--blue3,#93c5fd);background:var(--blue5,#eff6ff);color:var(--blue2,#1a56db);font-weight:700;font-size:13.5px;transition:.15s}
.cvx-drop:hover{background:#dbeafe;transform:translateY(-1px)}
.cvx-drop small{font-weight:500;color:var(--text3,#64748b);font-size:12px}
.cvx-spin{width:16px;height:16px;border-radius:50%;border:2.5px solid currentColor;border-right-color:transparent;display:inline-block;animation:cvxSpin .7s linear infinite;vertical-align:-3px;margin-right:6px}
.cvx-err{margin-top:10px;font-size:12.5px;color:#dc2626;font-weight:600}
.cvx-foot{flex:none;display:flex;gap:10px;justify-content:flex-end;align-items:center;padding:14px 20px;border-top:1px solid var(--border,#e2e8f0);background:var(--card,#fff)}
.cvx-foot .cvx-note{margin-right:auto;font-size:12px;color:var(--text3,#64748b)}
@media(max-width:640px){
  .cvx-bg{align-items:flex-end;padding:0}
  .cvx-modal{max-width:none;max-height:94vh;border-radius:24px 24px 0 0}
  .cvx-banner{height:130px}
  .cvx-row{grid-template-columns:1fr}
}
`;

/* ── helpers ── */
const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

function toDate(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate();
  if (ts.seconds) return new Date(ts.seconds * 1000);
  const d = new Date(ts);
  return isNaN(d.getTime()) ? null : d;
}
function fmtDate(ts) {
  const d = toDate(ts);
  return d
    ? d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";
}
function waLink(phone, text) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10) digits = "91" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text || "")}`;
}
const initials = (name) =>
  (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export default function OwnerDashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState(undefined); // undefined = checking, null = signed out
  const [profile, setProfile] = useState(null);
  const [props, setProps] = useState([]);
  const [enquiries, setEnquiries] = useState([]);

  const [section, setSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [editing, setEditing] = useState(null); // property being edited
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null); // property pending delete confirmation
  const [editTab, setEditTab] = useState("details");
  const [photos, setPhotos] = useState([]);
  const [cover, setCover] = useState("");
  const [uploading, setUploading] = useState(0);
  const [photoErr, setPhotoErr] = useState("");

  const [enqFilter, setEnqFilter] = useState("all");
  const [profForm, setProfForm] = useState({ name: "", phone: "", city: "" });

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  /* ── auth guard ── */
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) {
        setUser(null);
        router.push("/login");
        return;
      }
      setUser(u);
    });
    return () => unsub();
  }, [router]);

  /* ── live data ── */
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;

    const unsubProps = onSnapshot(
      query(collection(db, "properties"), where("ownerUid", "==", uid)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        rows.sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
        setProps(rows);
      },
      (err) => console.error("properties listener:", err)
    );

    const unsubEnq = onSnapshot(
      query(collection(db, "enquiries"), where("ownerUid", "==", uid)),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        rows.sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0));
        setEnquiries(rows);
      },
      (err) => console.error("enquiries listener:", err)
    );

    const unsubProfile = onSnapshot(
      doc(db, "users", uid),
      (snap) => {
        const data = snap.exists() ? snap.data() : {};
        setProfile(data);
        setProfForm({
          name: data.name || user.displayName || "",
          phone: data.phone || "",
          city: data.city || "",
        });
      },
      (err) => console.error("profile listener:", err)
    );

    return () => {
      unsubProps();
      unsubEnq();
      unsubProfile();
    };
  }, [user]);

  /* ── pop-out: close on Esc and lock page scroll while open ── */
  useEffect(() => {
    if (!editing) return;
    const onKey = (e) => e.key === "Escape" && setEditing(null);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [editing]);

  /* ── derived numbers ── */
  const enqByProp = useMemo(() => {
    const m = {};
    enquiries.forEach((e) => {
      m[e.propertyId] = (m[e.propertyId] || 0) + 1;
    });
    return m;
  }, [enquiries]);

  const stats = useMemo(() => {
    const live = props.filter((p) => p.approved).length;
    const views = props.reduce((s, p) => s + (p.views || 0), 0);
    const newEnq = enquiries.filter((e) => (e.status || "new") === "new").length;
    const weekAgo = Date.now() - 7 * 86400000;
    const thisWeek = enquiries.filter((e) => (toDate(e.createdAt)?.getTime() || 0) > weekAgo).length;
    const uniquePeople = new Set(enquiries.map((e) => (e.phone || e.name || "").replace(/\D/g, "") || e.name)).size;
    return { total: props.length, live, pending: props.length - live, views, totalEnq: enquiries.length, newEnq, thisWeek, uniquePeople };
  }, [props, enquiries]);

  const visibleEnq = useMemo(
    () => (enqFilter === "all" ? enquiries : enquiries.filter((e) => e.propertyId === enqFilter)),
    [enquiries, enqFilter]
  );

  /* ── actions ── */
  function go(id) {
    setSection(id);
    setSidebarOpen(false);
    window.scrollTo({ top: 0 });
  }

  function openEdit(p, tab = "details") {
    const list = [...new Set([...(Array.isArray(p.images) ? p.images : []), p.coverImage].filter(Boolean))];
    setPhotos(list);
    setCover(p.coverImage || list[0] || "");
    setEditTab(tab);
    setPhotoErr("");
    setEditing(p);
    setForm({
      title: p.title || "",
      price: p.price ?? "",
      deposit: p.deposit ?? "",
      availableFrom: p.availableFrom || "",
      description: p.description || "",
      phone: p.owner?.phone || "",
      whatsapp: p.owner?.whatsapp || "",
    });
  }

  async function addPhotos(fileList) {
    const files = [...fileList];
    const OK = ["image/jpeg", "image/png", "image/webp"];
    setPhotoErr("");
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return setPhotoErr(`You can keep up to ${MAX_PHOTOS} photos.`);
    const valid = files.filter((f) => OK.includes(f.type) && f.size <= 5 * 1024 * 1024).slice(0, room);
    if (valid.length < files.length) setPhotoErr("Some files were skipped. Use JPG, PNG or WEBP under 5 MB.");
    if (!valid.length) return;
    setUploading((n) => n + valid.length);
    for (const f of valid) {
      try {
        const url = await uploadPhoto(f);
        setPhotos((cur) => [...cur, url]);
        setCover((c) => c || url);
      } catch (e) {
        console.error(e);
        setPhotoErr("One photo could not be uploaded. Please check your connection and try again.");
      }
      setUploading((n) => n - 1);
    }
  }

  function removePhoto(url) {
    if (photos.length <= 1) return showToast("⚠️ A listing needs at least one photo");
    const next = photos.filter((u) => u !== url);
    setPhotos(next);
    if (cover === url) setCover(next[0]);
  }

  async function saveEdit() {
    if (!editing) return;
    if (uploading > 0) return showToast("⏳ Please wait for photos to finish uploading");
    if (photos.length < 1) return showToast("⚠️ Please keep at least one photo");
    if ((form.title || "").trim().length < 10) return showToast("⚠️ Title must be at least 10 characters");
    if (!form.price || Number(form.price) < 1000) return showToast("⚠️ Enter a valid monthly rent (min ₹1,000)");
    setSaving(true);
    try {
      await updateDoc(doc(db, "properties", editing.id), {
        title: form.title.trim(),
        price: Number(form.price),
        deposit: form.deposit ? Number(form.deposit) : null,
        availableFrom: form.availableFrom || null,
        description: (form.description || "").trim(),
        images: photos,
        coverImage: photos.includes(cover) ? cover : photos[0],
        imageCount: photos.length,
        "owner.phone": (form.phone || "").trim(),
        "owner.whatsapp": (form.whatsapp || form.phone || "").trim(),
        updatedAt: serverTimestamp(),
      });
      showToast("✅ Property updated");
      setEditing(null);
    } catch (e) {
      console.error(e);
      showToast("⚠️ Could not save changes. Please try again.");
    }
    setSaving(false);
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteDoc(doc(db, "properties", deleting.id));
      showToast("🗑️ Property removed");
    } catch (e) {
      console.error(e);
      showToast("⚠️ Could not delete. Please try again.");
    }
    setDeleting(null);
  }

  async function markContacted(e) {
    try {
      await updateDoc(doc(db, "enquiries", e.id), { status: "contacted" });
    } catch (err) {
      console.error(err);
      showToast("⚠️ Could not update status");
    }
  }

  async function saveProfile() {
    try {
      await setDoc(
        doc(db, "users", user.uid),
        { name: profForm.name.trim(), phone: profForm.phone.trim(), city: profForm.city.trim(), email: user.email, updatedAt: serverTimestamp() },
        { merge: true }
      );
      showToast("✅ Profile saved");
    } catch (e) {
      console.error(e);
      showToast("⚠️ Could not save profile");
    }
  }

  async function logout() {
    await signOut(auth);
    router.push("/login");
  }

  /* ── loading ── */
  if (!user) {
    return (
      <div className="owner-dashboard-page" data-theme="light" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "var(--text3)", fontSize: 14 }}>Loading your dashboard…</div>
      </div>
    );
  }

  const displayName = profile?.name || user.displayName || (user.email ? user.email.split("@")[0] : "Owner");
  const avatar = profile?.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=1a56db&color=fff&size=80`;
  const titles = { overview: "Overview", properties: "My Properties", enquiries: "People Who Contacted You", profile: "My Profile" };

  /* ── render ── */
  return (
    <div className="owner-dashboard-page" data-theme="light">
      <style>{STYLES}</style>
      {/* SIDEBAR */}
      <nav className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-logo">
          <div className="logo-mark">R</div>
          <div>
            <div className="logo-text">Rent<span>ofer</span></div>
            <div className="logo-sub">Owner Dashboard</div>
          </div>
        </div>

        <div className="sidebar-user" onClick={() => go("profile")}>
          <img src={avatar} className="sidebar-avatar" alt="" />
          <div>
            <div className="sidebar-user-name">{displayName}</div>
            <div className="sidebar-user-plan">{user.email}</div>
          </div>
        </div>

        <div className="sidebar-section-label">Manage</div>
        <a className={`nav-item ${section === "overview" ? "active" : ""}`} onClick={() => go("overview")}>
          <div className="nav-icon">🏠</div> Overview
        </a>
        <a className={`nav-item ${section === "properties" ? "active" : ""}`} onClick={() => go("properties")}>
          <div className="nav-icon">🏢</div> My Properties
          {props.length > 0 && <span className="nav-badge" style={{ background: "var(--blue2)" }}>{props.length}</span>}
        </a>
        <a className={`nav-item ${section === "enquiries" ? "active" : ""}`} onClick={() => go("enquiries")}>
          <div className="nav-icon">📬</div> Who Contacted Me
          {stats.newEnq > 0 && <span className="nav-badge">{stats.newEnq}</span>}
        </a>
        <a className={`nav-item ${section === "profile" ? "active" : ""}`} onClick={() => go("profile")}>
          <div className="nav-icon">👤</div> My Profile
        </a>

        <div className="sidebar-section-label">Quick Links</div>
        <Link className="nav-item" href="/post-property"><div className="nav-icon">➕</div> Post a Property</Link>
        <Link className="nav-item" href="/properties"><div className="nav-icon">🔍</div> Browse Listings</Link>
        <Link className="nav-item" href="/"><div className="nav-icon">🌐</div> Home</Link>
        {user.email === ADMIN_EMAIL && (
          <Link className="nav-item" href="/admin"><div className="nav-icon">🛡️</div> Admin Panel</Link>
        )}

        <div className="sidebar-bottom">
          <button className="btn btn-secondary" style={{ width: "100%" }} onClick={logout}>🚪 Sign Out</button>
        </div>
      </nav>
      <div className={`overlay ${sidebarOpen ? "open" : ""}`} onClick={() => setSidebarOpen(false)} />

      {/* MAIN */}
      <div className="main">
        <div className="topbar">
          <button className="topbar-hamburger" onClick={() => setSidebarOpen(true)}>☰</button>
          <div className="topbar-title">{titles[section]}</div>
          <Link className="btn btn-primary btn-sm" href="/post-property">+ Post Property</Link>
          <img src={avatar} className="topbar-avatar" alt="" onClick={() => go("profile")} />
        </div>

        <div className="content">
          {/* ───────── OVERVIEW ───────── */}
          {section === "overview" && (
            <div className="section active">
              <div className="section-title">Hi, {displayName.split(" ")[0]} 👋 <span>Everything updates live</span></div>

              <div className="grid-4" style={{ marginBottom: 20 }}>
                <div className="stat-card"><div className="stat-icon" style={{ background: "var(--blue5)", color: "var(--blue2)" }}>🏢</div><div className="stat-value">{stats.total}</div><div className="stat-label">Properties Posted</div></div>
                <div className="stat-card"><div className="stat-icon" style={{ background: "var(--green2)", color: "var(--green)" }}>✅</div><div className="stat-value">{stats.live}</div><div className="stat-label">Live Listings</div><div className="stat-change" style={{ color: "var(--text3)" }}>{stats.pending} awaiting review</div></div>
                <div className="stat-card"><div className="stat-icon" style={{ background: "var(--gold2)", color: "var(--gold)" }}>👁️</div><div className="stat-value">{stats.views.toLocaleString("en-IN")}</div><div className="stat-label">Total Views</div></div>
                <div className="stat-card"><div className="stat-icon" style={{ background: "var(--purple2)", color: "var(--purple)" }}>📬</div><div className="stat-value">{stats.totalEnq}</div><div className="stat-label">People Contacted You</div><div className="stat-change stat-up">{stats.thisWeek} in the last 7 days</div></div>
              </div>

              <div className="card" style={{ padding: 20, marginBottom: 20 }}>
                <div className="section-header">
                  <div style={{ fontWeight: 700, fontSize: 15 }}>Latest People Who Contacted You {stats.newEnq > 0 && <span className="badge badge-red" style={{ marginLeft: 8 }}>{stats.newEnq} new</span>}</div>
                  <button className="btn btn-secondary btn-sm" onClick={() => go("enquiries")}>View all</button>
                </div>
                {enquiries.length === 0 ? (
                  <div className="empty-state"><div className="empty-state-icon">📭</div><div className="empty-state-text">No enquiries yet</div><div style={{ fontSize: 13 }}>When someone sends an enquiry on one of your listings, they will show up here.</div></div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Name</th><th>Phone</th><th>Property</th><th>When</th></tr></thead>
                      <tbody>
                        {enquiries.slice(0, 5).map((e) => (
                          <tr key={e.id}>
                            <td><b>{e.name || "—"}</b></td>
                            <td>{e.phone ? <a href={`tel:${e.phone}`} style={{ color: "var(--blue2)" }}>{e.phone}</a> : "—"}</td>
                            <td>{e.propertyTitle || "—"}</td>
                            <td style={{ whiteSpace: "nowrap" }}>{fmtDate(e.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {props.length > 0 && (
                <div className="card" style={{ padding: 20 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Views &amp; Enquiries by Property</div>
                  {props.map((p) => {
                    const max = Math.max(...props.map((x) => x.views || 0), 1);
                    return (
                      <div key={p.id} style={{ marginBottom: 14 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, gap: 10 }}>
                          <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.title}</span>
                          <span style={{ color: "var(--text3)", whiteSpace: "nowrap" }}>👁 {p.views || 0} · 📬 {enqByProp[p.id] || 0}</span>
                        </div>
                        <div className="progress-bar"><div className="progress-fill" style={{ width: `${((p.views || 0) / max) * 100}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ───────── MY PROPERTIES ───────── */}
          {section === "properties" && (
            <div className="section active">
              <div className="section-title">My Properties <span>{props.length} total</span></div>
              {props.length === 0 ? (
                <div className="card" style={{ padding: 10 }}>
                  <div className="empty-state">
                    <div className="empty-state-icon">🏠</div>
                    <div className="empty-state-text">You haven&apos;t posted any property yet</div>
                    <div style={{ fontSize: 13, marginBottom: 16 }}>Post your first listing — it shows up here as soon as you submit it.</div>
                    <Link className="btn btn-primary" href="/post-property">+ Post a Property</Link>
                  </div>
                </div>
              ) : (
                <div className="grid-auto">
                  {props.map((p) => {
                    const img = p.coverImage || (Array.isArray(p.images) && p.images[0]);
                    return (
                      <div className="property-card" key={p.id}>
                        <div className="prop-img-wrap">
                          {img ? <img src={img} alt={p.title} loading="lazy" /> : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54 }}>🏠</div>}
                          <button className="cvx-chg" onClick={() => openEdit(p, "photos")} title="Change cover photo">🖼 Change cover</button>
                          <div className="prop-status">
                            {p.approved ? <span className="badge badge-green">Live</span> : <span className="badge badge-orange">Pending review</span>}
                          </div>
                        </div>
                        <div className="prop-body">
                          <div className="prop-title">{p.title || "Untitled property"}</div>
                          <div className="prop-location">📍 {[p.locality, p.city].filter(Boolean).join(", ") || "—"}</div>
                          <div className="prop-price">{inr(p.price)} <span>/ month · {p.bhk || p.type || ""}</span></div>
                          <div className="prop-views">
                            👁️ {p.views || 0} views &nbsp;|&nbsp; 📬 <b>{enqByProp[p.id] || 0}</b> contacted you
                          </div>
                        </div>
                        <div className="prop-actions">
                          <Link className="btn btn-secondary btn-sm" href={`/property-detail?id=${p.id}`}>👁 View</Link>
                          <button className="btn btn-primary btn-sm" onClick={() => openEdit(p)}>✏️ Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => setDeleting(p)}>🗑 Remove</button>
                          {(enqByProp[p.id] || 0) > 0 && (
                            <button className="btn btn-secondary btn-sm" onClick={() => { setEnqFilter(p.id); go("enquiries"); }}>Who contacted?</button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ───────── ENQUIRIES ───────── */}
          {section === "enquiries" && (
            <div className="section active">
              <div className="section-title">Who Contacted Me <span>{stats.totalEnq} enquiries · {stats.uniquePeople} people</span></div>

              <div className="filter-bar">
                <span style={{ fontSize: 13, color: "var(--text3)" }}>Show enquiries for:</span>
                <select value={enqFilter} onChange={(e) => setEnqFilter(e.target.value)}>
                  <option value="all">All properties</option>
                  {props.map((p) => (
                    <option key={p.id} value={p.id}>{p.title} ({enqByProp[p.id] || 0})</option>
                  ))}
                </select>
              </div>

              {visibleEnq.length === 0 ? (
                <div className="card" style={{ padding: 10 }}>
                  <div className="empty-state"><div className="empty-state-icon">📭</div><div className="empty-state-text">No one has contacted you yet</div><div style={{ fontSize: 13 }}>Enquiries from your listings will appear here instantly.</div></div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {visibleEnq.map((e) => {
                    const isNew = (e.status || "new") === "new";
                    const wa = waLink(e.phone, `Hi ${e.name || ""}, this is regarding your enquiry for "${e.propertyTitle || "my property"}" on Rentofer.`);
                    return (
                      <div className="lead-card" key={e.id}>
                        <div className="lead-avatar">{initials(e.name)}</div>
                        <div>
                          <div className="lead-name">{e.name || "Unknown"} {isNew && <span className="badge badge-red" style={{ marginLeft: 6 }}>New</span>}</div>
                          <div className="lead-prop">🏢 {e.propertyTitle || "—"}</div>
                          {e.message && <div className="lead-msg">&ldquo;{e.message}&rdquo;</div>}
                          <div className="lead-contact">
                            {e.purpose && <span className="badge badge-blue">{e.purpose}</span>}
                            <span style={{ fontSize: 12, color: "var(--text3)" }}>📱 {e.phone || "—"}</span>
                            {e.email && <span style={{ fontSize: 12, color: "var(--text3)" }}>📧 {e.email}</span>}
                            {e.preferredDate && <span style={{ fontSize: 12, color: "var(--text3)" }}>📅 Move-in: {e.preferredDate}</span>}
                            <span style={{ fontSize: 12, color: "var(--text3)" }}>🕐 {fmtDate(e.createdAt)}</span>
                          </div>
                        </div>
                        <div className="lead-actions">
                          {e.phone && <a className="btn btn-primary btn-sm" href={`tel:${e.phone}`}>📞 Call</a>}
                          {wa && <a className="btn btn-green btn-sm" href={wa} target="_blank" rel="noopener">💬 WhatsApp</a>}
                          {isNew ? (
                            <button className="btn btn-secondary btn-sm" onClick={() => markContacted(e)}>✓ Mark contacted</button>
                          ) : (
                            <span className="badge badge-green">Contacted</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ───────── PROFILE ───────── */}
          {section === "profile" && (
            <div className="section active">
              <div className="section-title">My Profile</div>
              <div className="card" style={{ padding: 22, maxWidth: 520 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
                  <img src={avatar} alt="" style={{ width: 64, height: 64, borderRadius: "50%", border: "3px solid var(--blue3)" }} />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 18, fontFamily: "var(--font-display)" }}>{displayName}</div>
                    <div style={{ fontSize: 13, color: "var(--text3)" }}>{user.email}</div>
                  </div>
                </div>
                <div className="od-field"><label>Full name</label><input value={profForm.name} onChange={(e) => setProfForm({ ...profForm, name: e.target.value })} /></div>
                <div className="od-field"><label>Phone number</label><input type="tel" value={profForm.phone} onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })} /></div>
                <div className="od-field"><label>City</label><input value={profForm.city} onChange={(e) => setProfForm({ ...profForm, city: e.target.value })} /></div>
                <div className="od-field"><label>Email (cannot be changed here)</label><input value={user.email || ""} disabled /></div>
                <button className="btn btn-primary" onClick={saveProfile}>Save Changes</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* EDIT POP-OUT */}
      {editing && (
        <div className="cvx-bg" onClick={(e) => e.target === e.currentTarget && setEditing(null)}>
          <div className="cvx-modal" role="dialog" aria-modal="true" aria-label="Edit property">
            <div className="cvx-banner">
              {cover && <img src={cover} alt="" />}
              <button className="cvx-x" onClick={() => setEditing(null)} aria-label="Close">✕</button>
              <div className="cvx-banner-txt">
                <div className="cvx-eyebrow">Editing your listing</div>
                <div className="cvx-title">{form.title || "Untitled property"}</div>
              </div>
            </div>

            <div className="cvx-tabs">
              <button className={`cvx-tab ${editTab === "details" ? "on" : ""}`} onClick={() => setEditTab("details")}>✏️ Details</button>
              <button className={`cvx-tab ${editTab === "photos" ? "on" : ""}`} onClick={() => setEditTab("photos")}>🖼 Photos &amp; Cover ({photos.length})</button>
            </div>

            <div className="cvx-body">
              {editTab === "details" && (
                <>
                  <div className="cvx-grp">Listing</div>
                  <div className="cvx-f"><label>Title</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={90} /></div>
                  <div className="cvx-row">
                    <div className="cvx-f"><label>Monthly rent (₹)</label><input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                    <div className="cvx-f"><label>Security deposit (₹)</label><input type="number" value={form.deposit} onChange={(e) => setForm({ ...form, deposit: e.target.value })} /></div>
                  </div>
                  <div className="cvx-f"><label>Available from</label><input type="date" value={form.availableFrom} onChange={(e) => setForm({ ...form, availableFrom: e.target.value })} /></div>
                  <div className="cvx-grp" style={{ marginTop: 8 }}>Contact</div>
                  <div className="cvx-row">
                    <div className="cvx-f"><label>Contact phone</label><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                    <div className="cvx-f"><label>WhatsApp number</label><input type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></div>
                  </div>
                  <div className="cvx-grp" style={{ marginTop: 8 }}>About</div>
                  <div className="cvx-f"><label>Description</label><textarea rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={800} /></div>
                </>
              )}

              {editTab === "photos" && (
                <>
                  <p className="cvx-hint">Tap a photo to make it the <b>cover</b> — it&apos;s the first picture people see on the listing card. Add more photos below.</p>
                  <div className="cvx-grid">
                    {photos.map((u) => (
                      <div key={u} className={`cvx-ph ${u === cover ? "cover" : ""}`} onClick={() => setCover(u)}>
                        <img src={u} alt="" loading="lazy" />
                        {u === cover ? <span className="cvx-badge">★ COVER</span> : <span className="cvx-set">Set as cover</span>}
                        <button className="cvx-del" title="Remove photo" onClick={(e) => { e.stopPropagation(); removePhoto(u); }}>✕</button>
                      </div>
                    ))}
                  </div>
                  <label className="cvx-drop">
                    {uploading > 0 ? <span><span className="cvx-spin" />Uploading {uploading} photo{uploading > 1 ? "s" : ""}…</span> : <span>＋ Add new photos</span>}
                    <small>JPG, PNG or WEBP · max 5 MB each · up to {MAX_PHOTOS} photos</small>
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
                  </label>
                  {photoErr && <div className="cvx-err">{photoErr}</div>}
                </>
              )}
            </div>

            <div className="cvx-foot">
              <span className="cvx-note">{editTab === "photos" ? "Changes apply after you save" : "Edits go live right away"}</span>
              <button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || uploading > 0} onClick={saveEdit}>{saving ? "Saving…" : "Save changes"}</button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleting && (
        <div className="od-modal-bg" onClick={(e) => e.target === e.currentTarget && setDeleting(null)}>
          <div className="od-modal" style={{ maxWidth: 400 }}>
            <h3>Remove this property?</h3>
            <p style={{ fontSize: 14, color: "var(--text2)", lineHeight: 1.6 }}>
              &ldquo;{deleting.title}&rdquo; will be removed from the site permanently. This can&apos;t be undone.
            </p>
            <div className="od-actions">
              <button className="btn btn-secondary" onClick={() => setDeleting(null)}>Keep it</button>
              <button className="btn btn-danger" onClick={confirmDelete}>Yes, remove</button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="toast-container"><div className="toast">{toast}</div></div>
      )}
    </div>
  );
}
