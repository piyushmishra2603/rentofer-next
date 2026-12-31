"use client";

import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { addDoc, collection, doc, getDoc, getDocs, increment, limit, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { db, auth } from "@/lib/firebase";
import "./page.css";

const BODY_HTML = `
<style>
.property-details-page .pdx-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.property-details-page .pdx-btn{display:inline-flex;align-items:center;gap:6px;padding:9px 15px;border-radius:999px;border:1.5px solid rgba(15,23,42,.12);background:#fff;color:#1e293b;font-size:13px;font-weight:700;cursor:pointer;text-decoration:none;font-family:inherit;transition:.15s}
.property-details-page .pdx-btn:hover{transform:translateY(-2px);box-shadow:0 8px 18px -10px rgba(15,23,42,.45)}
.property-details-page .pdx-btn.on{background:#fef2f2;border-color:#fecaca;color:#dc2626}
.property-details-page .pdx-warn{color:#b45309}
.property-details-page .pdx-rented{margin:14px 0 0;padding:14px 16px;border-radius:14px;background:#fef2f2;border:1.5px solid #fecaca;color:#991b1b;font-weight:700;font-size:14px;line-height:1.5}
.property-details-page .pdx-rented a{color:#1d4ed8}
.property-details-page .pdx-ownerbar{margin:14px 0 0;padding:12px 14px;border-radius:14px;background:#eff6ff;border:1.5px solid #bfdbfe;display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:13.5px;color:#1e3a8a;font-weight:600}
.property-details-page .pdx-ownerbar .pdx-btn{padding:7px 14px}
.property-details-page .pdx-chips{display:flex;flex-wrap:wrap;gap:8px}
.property-details-page .pdx-chip{padding:9px 14px;border-radius:999px;background:#f1f5f9;color:#1e293b;font-size:13px;font-weight:700;text-decoration:none;transition:.15s}
.property-details-page .pdx-chip:hover{background:#dbeafe;color:#1d4ed8}
.property-details-page .pdx-sim{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px}
.property-details-page .pdx-card{display:block;text-decoration:none;color:inherit;border-radius:16px;overflow:hidden;background:#fff;border:1px solid rgba(15,23,42,.08);transition:transform .2s,box-shadow .2s}
.property-details-page .pdx-card:hover{transform:translateY(-4px);box-shadow:0 18px 30px -18px rgba(15,23,42,.5)}
.property-details-page .pdx-card .im{aspect-ratio:4/3;background:#e2e8f0 center/cover;display:flex;align-items:center;justify-content:center;font-size:34px}
.property-details-page .pdx-card .bd{padding:10px 12px 12px}
.property-details-page .pdx-card .pr{font-weight:800;font-size:16px}
.property-details-page .pdx-card .tt{font-size:13px;font-weight:600;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.property-details-page .pdx-card .lc{font-size:12px;opacity:.7;margin-top:3px}
.pdx-modal-bg{position:fixed;inset:0;z-index:1000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(10,15,30,.6);backdrop-filter:blur(5px)}
.pdx-modal-bg.show{display:flex}
.pdx-modal{width:100%;max-width:460px;background:#fff;color:#0f172a;border-radius:20px;padding:22px;box-shadow:0 30px 70px -20px rgba(2,6,23,.6)}
.pdx-modal h3{margin:0 0 4px;font-size:19px}
.pdx-modal p{margin:0 0 14px;font-size:13px;color:#64748b;line-height:1.5}
.pdx-modal select,.pdx-modal textarea{width:100%;box-sizing:border-box;padding:11px 13px;border-radius:12px;border:1.5px solid #e2e8f0;font:500 14px inherit;font-family:inherit;margin-bottom:10px;background:#f8fafc}
.pdx-modal .row{display:flex;gap:10px;justify-content:flex-end;margin-top:6px}
.pdx-modal button{padding:10px 18px;border-radius:12px;border:0;font-weight:700;cursor:pointer;font-family:inherit}
.pdx-modal .go{background:#2563eb;color:#fff}
.pdx-modal .no{background:#f1f5f9;color:#334155}
</style>
<div class="pgbar" id="pgBar"></div>
<div class="toast" id="toast"></div>

<div class="loading-screen" id="loadingScreen">
  <div class="ls-gem">💎</div>
  <div class="ls-bar"><div class="ls-fill"></div></div>
  <div class="ls-txt">LOADING PROPERTY…</div>
</div>

<div class="not-found" id="notFound">
  <span class="nf-icon">🔍</span>
  <div class="nf-title">Property Not Found</div>
  <div class="nf-sub">This listing may have been removed or the link is invalid. Browse all available properties below.</div>
  <a href="/properties" class="nf-btn">← Back to All Properties</a>
</div>

<div class="lightbox" id="lightbox">
  <div class="lb-inner">
    <div class="lb-close" id="lbCloseBtn">✕</div>
    <div class="lb-main" id="lbMain"></div>
    <div class="lb-nav">
      <div class="lb-btn" id="lbPrevBtn">◀</div>
      <div class="lb-counter" id="lbCounter">1 / 1</div>
      <div class="lb-btn" id="lbNextBtn">▶</div>
    </div>
    <div class="lb-thumbs" id="lbThumbs"></div>
  </div>
</div>

<div class="mob-drawer" id="mobDrawer">
  <a class="mob-l" href="/">🏠 Home</a>
  <a class="mob-l" href="/properties">🏘️ All Properties</a>
  <a class="mob-l" href="/properties?type=PG%20%2F%20Hostel">🛏 PG &amp; Hostels</a>
  <a class="mob-l" href="/commercial">🏢 Commercial</a>
  <hr style="border:none;border-top:1.5px solid var(--div);margin:8px 0">
  <a class="nb nb-out" href="/login" style="text-decoration:none;justify-content:center">Sign In</a>
  <a class="nb nb-terra" href="/post-property" style="text-decoration:none;justify-content:center;margin-top:8px">+ List Property</a>
</div>

<nav class="nav" id="navbar">
  <a href="/" class="brand">
    <div class="bgem">💎</div>
    <span class="bname">Rentofer</span>
  </a>
  <div class="breadcrumb">
    <a class="bc-a" href="/">Home</a>
    <span class="bc-sep">›</span>
    <a class="bc-a" href="/properties" id="bcListLink">All Properties</a>
    <span class="bc-sep">›</span>
    <span class="bc-cur" id="bcCur">Property Details</span>
  </div>
  <div class="nav-r">
    <a class="nb nb-out" href="/login" style="text-decoration:none">Sign In</a>
    <a class="nb nb-terra" href="/post-property" style="text-decoration:none">+ List Property</a>
    <button class="mob-btn" id="mobBtn" style="display:flex">☰</button>
  </div>
</nav>

<div class="gallery" id="gallerySection" style="display:none">
  <div class="gallery-grid" id="galleryGrid"></div>
</div>

<div class="page-wrap" id="pageWrap" style="display:none">
  <div class="left-col">
    <div class="prop-header rv">
      <div class="type-avail-row">
        <span class="type-chip" id="propTypeChip">—</span>
        <span class="status-badge" id="statusBadge">—</span>
        <span id="roleBadge" style="display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:999px;font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border:1.5px solid currentColor"></span>
      </div>
      <h1 class="prop-title" id="propTitle">—</h1>
      <div class="prop-loc" id="propLoc">
        <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
        <span id="propLocTxt">—</span>
      </div>
      <div class="prop-meta-row">
        <span class="meta-item">👁 <span id="propViews">0</span> views</span>
        <div class="meta-divider"></div>
        <span class="meta-item" id="propDateMeta">—</span>
      </div>

      <div class="pdx-actions">
        <button class="pdx-btn" id="shareBtn" type="button">🔗 Share</button>
        <a class="pdx-btn" id="waShareBtn" target="_blank" rel="noopener">💬 Share on WhatsApp</a>
        <button class="pdx-btn" id="saveBtn" type="button">🤍 Save</button>
        <button class="pdx-btn pdx-warn" id="reportBtn" type="button">🚩 Report</button>
      </div>
      <div class="pdx-ownerbar" id="ownerBar" style="display:none"></div>
      <div class="pdx-rented" id="rentedBanner" style="display:none"></div>
    </div>

    <div class="spec-pills rv d1" id="specPills"></div>
    <div class="sec-line"></div>

    <div class="rv d1" id="descSection" style="display:none">
      <div class="sec-h">About this Property</div>
      <div class="desc-text" id="propDesc"></div>
      <button class="read-more-btn" id="readMoreBtn" style="display:none">Read more ▼</button>
      <div class="sec-line"></div>
    </div>

    <div class="rv d1" id="videoSection" style="display:none">
      <div class="sec-h">Property Videos</div>
      <div id="videoGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px"></div>
      <div class="sec-line"></div>
    </div>

    <div class="rv d2" id="amenSection" style="display:none">
      <div class="sec-h">Amenities &amp; Features</div>
      <div class="amen-grid" id="amenGrid"></div>
      <div class="sec-line"></div>
    </div>

    <div class="rv d1" id="rulesSection" style="display:none">
      <div class="sec-h">House Rules &amp; Policies</div>
      <div class="rules-grid" id="rulesGrid"></div>
      <div class="sec-line"></div>
    </div>

    <div class="rv d2" id="tenantsSection" style="display:none">
      <div class="sec-h">Preferred Tenants</div>
      <div class="tenant-chips" id="tenantChips"></div>
      <div class="sec-line"></div>
    </div>

    <div class="rv d1" id="nearbySection" style="display:none">
      <div class="sec-h">Check What&apos;s Nearby</div>
      <div class="pdx-chips" id="nearbyChips"></div>
      <div class="sec-line"></div>
    </div>

    <div class="rv d2" id="mapSection">
      <div class="sec-h">Location</div>
      <div class="map-card">
        <div class="map-head">
          <div class="map-head-t" id="mapAddr">—</div>
          <a id="mapsLink" href="#" target="_blank" rel="noopener" style="padding:6px 14px;border-radius:var(--r1);background:var(--terra-d);border:1.5px solid var(--terra-b);color:var(--terra);font-size:12px;font-weight:700;cursor:pointer;text-decoration:none">Open in Maps ↗</a>
        </div>
        <div class="map-iframe-wrap">
          <div class="map-loading" id="mapLoading">
            <div style="font-size:36px">🗺️</div>
            <div>Loading map…</div>
          </div>
          <iframe id="mapIframe" title="Property Location" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade" style="display:none"></iframe>
        </div>
      </div>
    </div>

    <div class="rv d1" id="similarSection" style="display:none;margin-top:28px">
      <div class="sec-h">More Homes You May Like</div>
      <div class="pdx-sim" id="similarGrid"></div>
    </div>
  </div>

  <aside class="sidebar">
    <div class="price-card rv">
      <div class="pc-top">
        <div class="pc-label">Monthly Rent</div>
        <div class="pc-price"><span class="cur">₹</span><span id="sidePrice">—</span></div>
        <div class="pc-per">PER MONTH</div>
        <div id="sidePsf" style="display:none;font-size:12px;opacity:.8;margin-top:4px"></div>
        <div class="pc-deposit" id="sideDepositRow" style="display:none">Security Deposit: <strong id="sideDeposit">₹—</strong></div>
      </div>
      <div class="pc-body">
        <div id="contactButtonsWrap"></div>
        <div class="pc-perks">
          <div class="perk-row" id="perkDirect"><span class="perk-ic">✅</span>Zero brokerage · Direct owner</div>
          <div class="perk-row"><span class="perk-ic">🛡️</span>Reviewed by our team before going live</div>
          <div class="perk-row"><span class="perk-ic">🆓</span>Free for tenants — no platform fee</div>
        </div>
      </div>
    </div>

    <div class="owner-card rv d1" id="ownerCard">
      <div class="oc-head">
        <div class="oc-avatar">🧑‍💼<div class="oc-verified">✓</div></div>
        <div>
          <div class="oc-name" id="ownerNameEl">Owner</div>
          <div class="oc-type" id="ocType">Property Owner</div>
        </div>
      </div>
      <div class="oc-detail" id="ownerDetail"></div>
      <div id="ownerContactBtns"></div>
    </div>

    <div class="safety-card rv d2">
      <div class="safety-t">🛡️ Your Safety First</div>
      Never transfer money before visiting the property in person. Rentofer supports direct, secure communication — we never ask for payment outside the platform.
    </div>
  </aside>
</div>

<div class="pdx-modal-bg" id="reportBg">
  <div class="pdx-modal">
    <h3>Report this listing</h3>
    <p>Tell us what is wrong. Our team reads every report. Your phone number is never shared.</p>
    <select id="rpReason">
      <option value="">Select a reason…</option>
      <option>Already rented / not available</option>
      <option>Wrong price</option>
      <option>Photos or details do not match</option>
      <option>Fake or spam listing</option>
      <option>Asking for money before visit</option>
      <option>Other</option>
    </select>
    <textarea id="rpNote" rows="3" maxlength="500" placeholder="Anything else we should know? (optional)"></textarea>
    <div class="row"><button class="no" id="rpCancel" type="button">Cancel</button><button class="go" id="rpSubmit" type="button">Send report</button></div>
  </div>
</div>

<div class="share-bar" id="shareBar">
  <div><div class="sb-price">₹<span id="sbPrice">—</span><span>/month</span></div></div>
  <div class="sb-btns">
    <div id="sbContactBtn"></div>
  </div>
</div>
`;

function PropertyDetailsInner() {
  const searchParams = useSearchParams();
  const rootRef = useRef(null);

  useEffect(() => {
    const $ = (id) => document.getElementById(id);
    const root = rootRef.current;
    let lbIdx = 0;
    let savedState = false;
    let toastTimer;
    let currentData = null;
    let listingCol = "properties";
    let listingId = "";
    let contactCache = { cb: "", oc: "", sb: "" };

    function showToast(msg) {
      const el = $("toast");
      el.innerHTML = msg;
      el.style.display = "block";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { el.style.display = "none"; }, 3600);
    }

    /* ── lightbox ── */
    function openLb(idx) {
      const images = window._propImages || [];
      if (!images.length) return;
      lbIdx = idx;
      updateLb();
      $("lightbox").classList.add("show");
      document.body.style.overflow = "hidden";
    }
    function closeLb() {
      $("lightbox").classList.remove("show");
      document.body.style.overflow = "";
    }
    function closeLbOnBg(e) { if (e.target === $("lightbox")) closeLb(); }
    function lbPrev() { const n = (window._propImages || []).length; lbIdx = ((lbIdx - 1) + n) % n; updateLb(); }
    function lbNext() { const n = (window._propImages || []).length; lbIdx = (lbIdx + 1) % n; updateLb(); }
    function lbGoTo(i) { lbIdx = i; updateLb(); }
    function updateLb() {
      const images = window._propImages || [];
      if (!images.length) return;
      const n = images.length;
      lbIdx = ((lbIdx % n) + n) % n;
      $("lbMain").innerHTML = `<img src="${images[lbIdx]}" alt="Photo ${lbIdx + 1}" style="width:100%;height:100%;object-fit:contain">`;
      $("lbCounter").textContent = (lbIdx + 1) + " / " + n;
      $("lbThumbs").innerHTML = images.map((url, i) =>
        `<div class="lb-thumb ${i === lbIdx ? "on" : ""}" onclick="lbGoTo(${i})"><img src="${url}" alt="thumb"></div>`
      ).join("");
    }

    /* saved homes live in this browser (same key the commercial page uses) */
    function readSaved() {
      try { return JSON.parse(localStorage.getItem("sr_watchlist") || "[]"); } catch { return []; }
    }
    function writeSaved(list) {
      try { localStorage.setItem("sr_watchlist", JSON.stringify(list)); } catch {}
    }
    function paintSaved() {
      const g = $("galSave");
      if (g) { g.textContent = savedState ? "❤️" : "🤍"; g.classList.toggle("saved", savedState); }
      const b = $("saveBtn");
      if (b) { b.textContent = savedState ? "❤️ Saved" : "🤍 Save"; b.classList.toggle("on", savedState); }
    }
    function toggleSave() {
      if (!listingId) return;
      let list = readSaved();
      if (list.includes(listingId)) list = list.filter((x) => x !== listingId);
      else list.push(listingId);
      writeSaved(list);
      savedState = list.includes(listingId);
      paintSaved();
      showToast(savedState ? "❤️ Saved to your wishlist on this device" : "💔 Removed from wishlist");
    }

    function timeAgo(d) {
      const days = Math.floor((Date.now() - d.getTime()) / 86400000);
      if (days < 1) return "today";
      if (days === 1) return "yesterday";
      if (days < 30) return days + " days ago";
      const m = Math.floor(days / 30);
      return m + (m === 1 ? " month ago" : " months ago");
    }

    function isRented(p) { return ["rented", "leased"].includes(String(p.status || "").toLowerCase()); }

    /* status badge, rented banner, owner bar and contact buttons all follow the listing status */
    function applyStatus(p) {
      const user = window._currentUser;
      const isOwner = !!user && (p.ownerUid === user.uid || (p.owner && p.owner.uid === user.uid));
      const rented = isRented(p);
      const statusEl = $("statusBadge");
      if (rented) { statusEl.textContent = "Rented"; statusEl.className = "status-badge leased"; }
      else if (p.status === "active" || p.approved === true) { statusEl.textContent = "Available Now"; statusEl.className = "status-badge available"; }
      else { statusEl.textContent = "⏳ Pending Review"; statusEl.className = "status-badge pending"; }

      const banner = $("rentedBanner");
      if (rented) {
        banner.style.display = "block";
        banner.innerHTML = `This property has already been rented. <a href="/properties">Browse other homes →</a>`;
      } else banner.style.display = "none";

      $("contactButtonsWrap").innerHTML = rented ? "" : contactCache.cb;
      $("ownerContactBtns").innerHTML = rented ? "" : contactCache.oc;
      $("sbContactBtn").innerHTML = rented ? "" : contactCache.sb;

      const bar = $("ownerBar");
      if (isOwner) {
        bar.style.display = "flex";
        bar.innerHTML = `<span>👋 This is your listing.</span><button type="button" class="pdx-btn" id="rentToggle">${rented ? "✅ Mark as available again" : "🏷️ Mark as rented"}</button><a class="pdx-btn" href="/owner-dashboard">✏️ Edit in dashboard</a>`;
        $("rentToggle").onclick = async () => {
          const next = rented ? "active" : "rented";
          try {
            await updateDoc(doc(db, listingCol, listingId), { status: next, updatedAt: serverTimestamp() });
            p.status = next;
            applyStatus(p);
            showToast(next === "rented" ? "🏷️ Marked as rented" : "✅ Marked as available");
          } catch (e) {
            console.error(e);
            showToast("⚠️ Could not update the status. Please try again.");
          }
        };
      } else bar.style.display = "none";
    }

    async function loadSimilar(p) {
      if (!p.city) return;
      try {
        const snap = await getDocs(query(collection(db, listingCol), where("approved", "==", true), where("city", "==", p.city), limit(14)));
        let rows = [];
        snap.forEach((d) => { if (d.id !== listingId) rows.push({ id: d.id, ...d.data() }); });
        rows = rows.filter((x) => !isRented(x));
        const loc = String(p.locality || "").toLowerCase();
        const score = (x) => (String(x.locality || x.area || "").toLowerCase() === loc ? 0 : 1) * 1e9 + Math.abs((Number(x.price) || 0) - (Number(p.price) || 0));
        rows.sort((a, b) => score(a) - score(b));
        rows = rows.slice(0, 4);
        if (!rows.length) return;
        $("similarSection").style.display = "block";
        const commercial = listingCol === "commercialProperties";
        $("similarGrid").innerHTML = rows.map((x) => {
          const img = x.coverImage || x.coverPhoto || (x.images && x.images[0]) || (x.photos && x.photos[0]) || "";
          const href = `/property-detail?id=${encodeURIComponent(x.id)}${commercial ? "&type=commercial" : ""}`;
          const t = String(x.title || x.name || "Property").replace(/</g, "&lt;");
          const lc = [x.locality || x.area, x.city].filter(Boolean).join(", ").replace(/</g, "&lt;");
          return `<a class="pdx-card" href="${href}"><div class="im" style="${img ? `background-image:url('${img}')` : ""}">${img ? "" : "🏠"}</div><div class="bd"><div class="pr">₹${Number(x.price || 0).toLocaleString("en-IN")}</div><div class="tt">${t}</div><div class="lc">📍 ${lc}</div></div></a>`;
        }).join("");
      } catch (e) {
        console.warn("similar listings skipped:", e.message);
      }
    }

    function setupActions(p) {
      const url = window.location.href;
      const title = p.title || "Property";
      $("waShareBtn").href = `https://wa.me/?text=${encodeURIComponent(`${title} — ₹${(p.price || 0).toLocaleString("en-IN")}/month\n${url}`)}`;
      $("shareBtn").onclick = async () => {
        try {
          if (navigator.share) { await navigator.share({ title, url }); return; }
        } catch { return; }
        try { await navigator.clipboard.writeText(url); showToast("🔗 Link copied"); } catch { showToast(url); }
      };
      $("saveBtn").onclick = toggleSave;

      const bg = $("reportBg");
      $("reportBtn").onclick = () => { bg.classList.add("show"); };
      $("rpCancel").onclick = () => bg.classList.remove("show");
      bg.onclick = (e) => { if (e.target === bg) bg.classList.remove("show"); };
      $("rpSubmit").onclick = async () => {
        const reason = $("rpReason").value;
        if (!reason) { showToast("⚠️ Please choose a reason"); return; }
        let already = [];
        try { already = JSON.parse(localStorage.getItem("sr_reported") || "[]"); } catch {}
        if (already.includes(listingId)) { bg.classList.remove("show"); showToast("✅ You have already reported this listing. Thank you."); return; }
        const btn = $("rpSubmit"); btn.disabled = true; btn.textContent = "Sending…";
        try {
          await addDoc(collection(db, "reports"), {
            listingId,
            collection: listingCol,
            title: String(title).slice(0, 120),
            reason,
            note: $("rpNote").value.trim().slice(0, 500),
            reporterUid: (window._currentUser && window._currentUser.uid) || null,
            status: "open",
            createdAt: serverTimestamp(),
          });
          try { localStorage.setItem("sr_reported", JSON.stringify([...already, listingId])); } catch {}
          bg.classList.remove("show");
          $("rpReason").value = ""; $("rpNote").value = "";
          showToast("✅ Thank you. Our team will review this listing.");
        } catch (e) {
          console.error(e);
          showToast("⚠️ Could not send the report. Please try again.");
        }
        btn.disabled = false; btn.textContent = "Send report";
      };

      savedState = readSaved().includes(listingId);
      paintSaved();
    }

    function toggleMob() {
      const d = $("mobDrawer");
      const b = $("mobBtn");
      const open = d.classList.toggle("open");
      b.textContent = open ? "✕" : "☰";
    }

    function buildWaNum(raw) {
      if (!raw) return null;
      let digits = String(raw).replace(/\D/g, "");
      if (digits.length === 10) digits = "91" + digits;
      else if (digits.startsWith("0")) digits = "91" + digits.slice(1);
      return digits || null;
    }

    function renderSpecs(p) {
      const specs = [];
      if (p.bhk) specs.push({ ic: "🛏️", val: p.bhk, lbl: "Configuration" });
      if (p.area) specs.push({ ic: "📐", val: p.area + " sq.ft", lbl: "Carpet Area" });
      if (p.floor) specs.push({ ic: "🏢", val: p.floor, lbl: "Floor" });
      if (p.furnishing) specs.push({ ic: "🪑", val: p.furnishing, lbl: "Furnishing" });
      if (p.availableFrom) specs.push({ ic: "📅", val: p.availableFrom, lbl: "Available From" });
      else specs.push({ ic: "📅", val: "Immediate", lbl: "Available" });
      if (p.deposit) specs.push({ ic: "🔐", val: "₹" + Number(p.deposit).toLocaleString("en-IN"), lbl: "Deposit" });
      if (p.facing) specs.push({ ic: "🧭", val: p.facing, lbl: "Facing" });
      if (p.propAge) specs.push({ ic: "🏗️", val: p.propAge, lbl: "Property Age" });
      if (Array.isArray(p.preferredTenants) && p.preferredTenants.length) specs.push({ ic: "👥", val: p.preferredTenants.slice(0, 2).map((t) => String(t).replace(/^\S+\s/, "")).join(", ") + (p.preferredTenants.length > 2 ? " +" + (p.preferredTenants.length - 2) : ""), lbl: "Preferred Tenants" });
      $("specPills").innerHTML = specs.map((s) => `
        <div class="spec-pill">
          <span class="sp-ic">${s.ic}</span>
          <div><div class="sp-val">${s.val}</div><div class="sp-lbl">${s.lbl}</div></div>
        </div>`).join("");
    }

    function renderGallery(p) {
      const images = (p.images || []).filter(Boolean);
      const grid = $("galleryGrid");
      const pendingBadge = !p.approved ? '<div class="gal-pending-badge">⏳ PENDING REVIEW</div>' : "";

      if (images.length > 0) {
        const totalCount = images.length;
        grid.innerHTML = `
          <div class="gal-cell gal-main" onclick="openLb(0)">
            <img class="gal-img" src="${images[0]}" alt="Property main photo" loading="eager">
            <div class="gal-ov"></div>
            ${pendingBadge}
            <div class="gal-save" id="galSave" onclick="event.stopPropagation();toggleSave()">🤍</div>
            <div class="gal-count-btn" onclick="event.stopPropagation();openLb(0)">📷 ${totalCount} Photo${totalCount > 1 ? "s" : ""}</div>
          </div>
          <div class="gal-cell gal-thumb" onclick="openLb(1)">
            <img class="gal-img" src="${images[1] || images[0]}" alt="Photo 2" loading="lazy">
            <div class="gal-ov"></div>
          </div>
          <div class="gal-cell gal-thumb" onclick="openLb(${Math.min(2, images.length - 1)})">
            <img class="gal-img" src="${images[2] || images[0]}" alt="Photo 3" loading="lazy">
            <div class="gal-ov"></div>
          </div>`;
        window._propImages = images;
      } else {
        grid.innerHTML = `
          <div class="gal-cell gal-main" style="background:linear-gradient(145deg,#e8ede4,#d4dcc8)">
            <div class="gal-emoji-ph">🏠</div>
            <div class="gal-ov"></div>
            ${pendingBadge}
            <div class="gal-save" id="galSave" onclick="toggleSave()">🤍</div>
          </div>
          <div class="gal-cell gal-thumb" style="background:linear-gradient(145deg,#e4e8ec,#c8d4dc)"><div class="gal-emoji-ph">🛋️</div><div class="gal-ov"></div></div>
          <div class="gal-cell gal-thumb" style="background:linear-gradient(145deg,#ece8e4,#d8d0c8)"><div class="gal-emoji-ph">🏙️</div><div class="gal-ov"></div></div>`;
        window._propImages = [];
      }
    }

    function initScrollReveal() {
      const obs = new IntersectionObserver(
        (entries) => { entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); } }); },
        { threshold: 0.08 }
      );
      root.querySelectorAll(".rv").forEach((el) => obs.observe(el));
    }

    const onNavScroll = () => {
      $("navbar").classList.toggle("solid", window.scrollY > 80);
      const t = document.documentElement;
      const pct = (window.scrollY / (t.scrollHeight - window.innerHeight)) * 100;
      $("pgBar").style.width = Math.min(pct, 100) + "%";
    };

    function setupShareBar() {
      const bar = $("shareBar");
      const check = () => { bar.style.display = window.innerWidth <= 1100 ? "flex" : "none"; };
      check();
      window.addEventListener("resize", check);
      return check;
    }

    function showNotFound() {
      $("loadingScreen").classList.add("hide");
      setTimeout(() => { $("loadingScreen").style.display = "none"; }, 400);
      $("notFound").style.display = "block";
    }

    /* ── normalize a commercialProperties doc into the same shape renderProperty() expects ── */
    function mapCommercialDoc(d) {
      return {
        id: d.id,
        type: "Commercial",
        title: d.name || "Untitled Space",
        city: d.city || "",
        locality: d.area || "",
        price: d.price || 0,
        deposit: d.deposit || 0,
        bhk: d.sqft ? `${d.sqft} sqft` : "",
        area: d.sqft || null,
        floor: d.floor || "",
        furnishing: d.furnished ? "Furnished" : "Bare Shell",
        description: d.description || "",
        amenities: Array.isArray(d.amenities) ? d.amenities : Array.isArray(d.tags) ? d.tags : [],
        images: Array.isArray(d.photos) ? d.photos : d.coverPhoto ? [d.coverPhoto] : [],
        owner: d.owner || { name: d.ownerName || "Owner", phone: d.phone || "", whatsapp: d.phone || "", email: "" },
        ownerUid: d.ownerUid || null,
        approved: d.verified !== false,
        status: d.available !== false ? "active" : "leased",
        views: d.views || 0,
        enquiries: d.reviews || 0,
        postedAs: d.postedAs || (d.owner && d.owner.role) || "Owner",
        createdAt: d.createdAt || null,
      };
    }

    function renderProperty(p) {
      const ls = $("loadingScreen");
      ls.classList.add("hide");
      setTimeout(() => { ls.style.display = "none"; }, 400);

      $("gallerySection").style.display = "block";
      $("pageWrap").style.display = "grid";

      const title = p.title || "Untitled Property";
      document.title = title + " — Rentofer";

      $("bcCur").textContent = title.length > 44 ? title.slice(0, 44) + "…" : title;
      const listLink = $("bcListLink");
      if (p.type === "Commercial" || p.type === "commercial") {
        listLink.href = "/commercial"; listLink.textContent = "Commercial";
      } else if (p.type === "PG / Hostel" || p.type === "pg" || p.type === "hostel") {
        listLink.href = "/properties?type=PG%20%2F%20Hostel"; listLink.textContent = "PG & Hostels";
      } else {
        listLink.href = "/properties"; listLink.textContent = "All Properties";
      }

      $("propTypeChip").textContent = p.type || "Property";
      $("propTitle").textContent = title;

      const locParts = [p.locality, p.city].filter(Boolean);
      $("propLocTxt").textContent = locParts.join(", ") || "—";

      $("propViews").textContent = (p.views || 1).toLocaleString("en-IN");
      if (p.createdAt) {
        const d = p.createdAt.toDate ? p.createdAt.toDate() : new Date(p.createdAt);
        $("propDateMeta").textContent = "📅 Listed " + timeAgo(d) + " · " + d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      }

      renderSpecs(p);

      if (p.description && p.description.trim()) {
        $("descSection").style.display = "block";
        const descEl = $("propDesc");
        const fullDesc = p.description.trim();
        const SHORT_LEN = 300;
        if (fullDesc.length > SHORT_LEN) {
          descEl.textContent = fullDesc.slice(0, SHORT_LEN) + "…";
          const rmBtn = $("readMoreBtn");
          rmBtn.style.display = "flex";
          let expanded = false;
          rmBtn.onclick = () => {
            expanded = !expanded;
            descEl.textContent = expanded ? fullDesc : fullDesc.slice(0, SHORT_LEN) + "…";
            rmBtn.innerHTML = expanded ? "Show less ▲" : "Read more ▼";
          };
        } else {
          descEl.textContent = fullDesc;
        }
      }

      const videos = (Array.isArray(p.videos) ? p.videos : []).filter(Boolean);
      if (videos.length > 0) {
        $("videoSection").style.display = "block";
        $("videoGrid").innerHTML = videos.map((u) => {
          const poster = u.includes("/upload/") ? u.replace("/upload/", "/upload/so_0,f_jpg,q_auto/").replace(/\.[a-z0-9]+$/i, ".jpg") : "";
          return `<video controls preload="metadata" playsinline ${poster ? `poster="${poster}"` : ""} src="${u}" style="width:100%;aspect-ratio:16/9;border-radius:14px;background:#000;object-fit:contain"></video>`;
        }).join("");
      }

      const amenities = p.amenities || [];
      if (amenities.length > 0) {
        $("amenSection").style.display = "block";
        $("amenGrid").innerHTML = amenities.map((a) => {
          const parts = a.trim().split(" ");
          const ic = parts[0];
          const txt = parts.slice(1).join(" ") || a;
          return `<div class="amen-item"><span class="amen-ic">${ic}</span><span>${txt}</span></div>`;
        }).join("");
      }

      const rules = [];
      if (p.cooking) rules.push({ ic: "🍳", lbl: "Cooking", val: p.cooking });
      if (p.nonveg) rules.push({ ic: "🍖", lbl: "Non-Veg", val: p.nonveg });
      if (p.smoking) rules.push({ ic: "🚬", lbl: "Smoking", val: p.smoking });
      if (p.drinking) rules.push({ ic: "🍷", lbl: "Drinking", val: p.drinking });
      if (p.guests) rules.push({ ic: "👥", lbl: "Visitors", val: p.guests });
      if (p.maintenance) rules.push({ ic: "🔧", lbl: "Maintenance", val: p.maintenance });
      if (rules.length > 0) {
        $("rulesSection").style.display = "block";
        $("rulesGrid").innerHTML = rules.map((r) => `
          <div class="rule-item">
            <span class="rule-ic">${r.ic}</span>
            <div><div class="rule-lbl">${r.lbl}</div><div class="rule-val">${r.val}</div></div>
          </div>`).join("");
      }

      const tenants = p.preferredTenants || [];
      if (tenants.length > 0) {
        $("tenantsSection").style.display = "block";
        $("tenantChips").innerHTML = tenants.map((t) => `<div class="tenant-chip">${t}</div>`).join("");
      }

      const mapQuery = encodeURIComponent([p.locality, p.city, "India"].filter(Boolean).join(", "));
      const mapSrc = `https://maps.google.com/maps?q=${mapQuery}&output=embed&z=15`;
      $("mapAddr").textContent = [p.locality, p.city].filter(Boolean).join(", ");
      $("mapsLink").href = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
      const mapIframe = $("mapIframe");
      const mapLoading = $("mapLoading");
      const mapObs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          mapIframe.src = mapSrc;
          mapIframe.style.display = "block";
          mapIframe.onload = () => mapLoading.classList.add("hidden");
          mapObs.disconnect();
        }
      }, { threshold: 0.1 });
      mapObs.observe($("mapSection"));

      const nearBase = [p.locality, p.city].filter(Boolean).join(" ");
      if (nearBase) {
        $("nearbySection").style.display = "block";
        const items = [["🚇", "Metro / Bus stop", "metro station or bus stop"], ["🏫", "Schools", "schools"], ["🏥", "Hospitals", "hospitals"], ["🛒", "Supermarkets", "supermarket"], ["🏧", "ATMs & Banks", "bank ATM"], ["🌳", "Parks", "park"]];
        $("nearbyChips").innerHTML = items.map(([ic, lbl, q]) => `<a class="pdx-chip" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(q + " near " + nearBase)}">${ic} ${lbl} ↗</a>`).join("");
      }

      $("sidePrice").textContent = (p.price || 0).toLocaleString("en-IN");
      $("sbPrice").textContent = (p.price || 0).toLocaleString("en-IN");
      if (p.price && Number(p.area) > 0) {
        const psf = $("sidePsf");
        psf.style.display = "block";
        psf.textContent = "≈ ₹" + (Number(p.price) / Number(p.area)).toFixed(1).replace(/\.0$/, "") + " per sq.ft";
      }
      if (p.deposit) {
        $("sideDepositRow").style.display = "flex";
        $("sideDeposit").textContent = "₹" + Number(p.deposit).toLocaleString("en-IN");
      }

      /* ── owner contact: always shown, no subscription/paywall gate ── */
      const owner = p.owner || {};
      const isAgent = String(p.postedAs || owner.role || "").toLowerCase() === "agent";
      const roleLbl = isAgent ? "Agent" : "Owner";
      const rb = $("roleBadge");
      rb.textContent = isAgent ? "🤝 Listed by Agent" : "🔑 Listed by Owner";
      rb.style.color = isAgent ? "#2563eb" : "#15803d";
      $("ocType").textContent = isAgent ? "Property Agent" : "Property Owner";
      $("perkDirect").innerHTML = isAgent ? '<span class="perk-ic">🤝</span>Listed by an agent on behalf of the owner' : '<span class="perk-ic">✅</span>Zero brokerage · Direct owner';
      const ownerName = owner.name || p.ownerName || (isAgent ? "Property Agent" : "Property Owner");
      const ownerPhone = owner.phone || p.ownerPhone || "";
      const ownerWA = owner.whatsapp || ownerPhone || "";
      const ownerEmail = owner.email || "";

      $("ownerNameEl").textContent = ownerName;

      const propUrl = window.location.href;
      const waMsg = encodeURIComponent(
        `Hi ${ownerName}! I'm interested in your property "${title}" listed on Rentofer.\n` +
        `📍 ${locParts.join(", ")}\n` +
        `💰 ₹${(p.price || 0).toLocaleString("en-IN")}/month\n\n` +
        `Could you please share availability and more details?\n${propUrl}`
      );
      const waNum = buildWaNum(ownerWA) || buildWaNum(ownerPhone);
      const waHref = waNum ? `https://wa.me/${waNum}?text=${waMsg}` : "#";
      const callHref = ownerPhone ? `tel:${ownerPhone.replace(/\s/g, "")}` : "#";
      const waSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`;

      /* partially hidden: only the first characters are real; the blurred rest is filler, so the full number/email never sits in the page text */
      const BLUR = "filter:blur(5px);-webkit-filter:blur(5px);user-select:none;-webkit-user-select:none;pointer-events:none";
      const filler = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
      const maskPhone = (raw) => {
        const d = String(raw).replace(/\D/g, "");
        const shown = d.length > 10 ? d.slice(0, 4) : d.slice(0, 2);
        const hide = Math.max(d.length - shown.length, 6);
        return `+${d.length > 10 ? "" : "91 "}${shown}<span style="${BLUR}" aria-hidden="true">${filler(hide)}</span>`;
      };
      const maskEmail = (raw) => {
        const [local, domain = ""] = String(raw).split("@");
        return `${local.slice(0, 2)}<span style="${BLUR}" aria-hidden="true">${filler(Math.max(local.length - 2, 4)).replace(/\d/g, "x")}@${"x".repeat(Math.max(domain.length, 8))}</span>`;
      };
      const detailHtml = [];
      if (ownerPhone) detailHtml.push(`<div class="oc-row"><span>📞</span>${maskPhone(ownerPhone)}</div>`);
      if (ownerWA && buildWaNum(ownerWA) !== buildWaNum(ownerPhone)) detailHtml.push(`<div class="oc-row"><span>💬</span>${maskPhone(ownerWA)} (WhatsApp)</div>`);
      if (ownerEmail) detailHtml.push(`<div class="oc-row"><span>📧</span>${maskEmail(ownerEmail)}</div>`);
      if (detailHtml.length) detailHtml.push(`<div class="oc-row" style="font-size:12px;opacity:.75"><span>🔒</span>${window._currentUser ? `Use the WhatsApp or Call button below to contact the ${roleLbl.toLowerCase()}` : `Sign up or log in (free) to contact the ${roleLbl.toLowerCase()}`}</div>`);
      $("ownerDetail").innerHTML = detailHtml.join("");

      const cbWrap = $("contactButtonsWrap");
      cbWrap.innerHTML = "";
      const ocBtns = $("ownerContactBtns");
      ocBtns.innerHTML = "";

      /* Contact is for signed-in users only. Logged-out visitors are asked to sign up (or log in),
         and the real WhatsApp / phone links are not put on the page at all. */
      const gated = !window._currentUser;
      const here = window.location.pathname + window.location.search;
      const signupHref = `/signup?next=${encodeURIComponent(here)}`;
      const loginHref = `/login?next=${encodeURIComponent(here)}`;
      const hasContact = !!(waNum || ownerPhone);
      if (gated && hasContact) {
        const gateHtml =
          `<a class="btn-wa-contact" href="${signupHref}">🔒 Sign up free to contact the ${roleLbl.toLowerCase()}</a>` +
          `<a class="btn-call-owner" href="${loginHref}">Already have an account? Log in</a>` +
          `<div style="font-size:12px;opacity:.8;margin-top:8px;text-align:center">Creating an account is free and takes under a minute.</div>`;
        cbWrap.innerHTML = gateHtml;
        ocBtns.innerHTML = gateHtml;
      }

      if (!gated && waNum) {
        const waBtn = document.createElement("a");
        waBtn.className = "btn-wa-contact";
        waBtn.href = waHref; waBtn.target = "_blank"; waBtn.rel = "noopener";
        waBtn.innerHTML = `${waSvg} Contact ${roleLbl} on WhatsApp`;
        cbWrap.appendChild(waBtn);
      }
      if (!gated && ownerPhone) {
        const callBtn = document.createElement("a");
        callBtn.className = "btn-call-owner";
        callBtn.href = callHref;
        callBtn.textContent = `📞 Call ${roleLbl}`;
        cbWrap.appendChild(callBtn);
      }

      if (!gated && waNum) ocBtns.innerHTML += `<a class="oc-wa-btn" href="${waHref}" target="_blank" rel="noopener">${waSvg} WhatsApp ${roleLbl}</a>`;
      if (!gated && ownerPhone) ocBtns.innerHTML += `<a class="oc-call-btn" href="${callHref}">📞 Call ${roleLbl}</a>`;

      $("sbContactBtn").innerHTML = gated
        ? (hasContact ? `<a class="sb-wa" href="${signupHref}">🔒 Sign up to contact</a>` : "")
        : waNum ? `<a class="sb-wa" href="${waHref}" target="_blank" rel="noopener">${waSvg} Contact ${roleLbl}</a>` : "";

      contactCache = { cb: cbWrap.innerHTML, oc: ocBtns.innerHTML, sb: $("sbContactBtn").innerHTML };
      applyStatus(p);
      setupActions(p);
      loadSimilar(p);

      renderGallery(p);
      paintSaved();
      initScrollReveal();
    }

    /* ── expose functions the innerHTML markup's inline onclick attrs need ── */
    window.openLb = openLb;
    window.closeLb = closeLb;
    window.closeLbOnBg = closeLbOnBg;
    window.lbPrev = lbPrev;
    window.lbNext = lbNext;
    window.lbGoTo = lbGoTo;
    window.toggleSave = toggleSave;

    /* ── wire up static controls ── */
    const onKeydown = (e) => {
      if (e.key === "Escape") { closeLb(); }
      if (e.key === "ArrowRight" && $("lightbox").classList.contains("show")) lbNext();
      if (e.key === "ArrowLeft" && $("lightbox").classList.contains("show")) lbPrev();
    };
    document.addEventListener("keydown", onKeydown);

    const lightboxEl = $("lightbox");
    lightboxEl.addEventListener("click", closeLbOnBg);

    $("lbCloseBtn").addEventListener("click", closeLb);
    $("lbPrevBtn").addEventListener("click", lbPrev);
    $("lbNextBtn").addEventListener("click", lbNext);
    $("mobBtn").addEventListener("click", toggleMob);

    window.addEventListener("scroll", onNavScroll);
    const checkShareBar = setupShareBar();

    /* ── boot: auth (for display only) + property fetch ──
       The id in the URL can belong to either the "properties" collection
       (post-property-page.js) or the "commercialProperties" collection
       (post-commercial-page.js). properties-page.js's card links always
       append &type=..., so that tells us which collection to read. */
    let unsubAuth = () => {};
    (async () => {
      const urlId = searchParams.get("id");
      if (!urlId) { showNotFound(); return; }

      const urlType = (searchParams.get("type") || "").toLowerCase();
      const isCommercial = urlType === "commercial";
      const collectionName = isCommercial ? "commercialProperties" : "properties";

      try {
        const userPromise = new Promise((resolve) => {
          unsubAuth = onAuthStateChanged(auth, (u) => resolve(u), () => resolve(null));
        });
        const [userResult, propSnap] = await Promise.all([userPromise, getDoc(doc(db, collectionName, urlId))]);

        window._currentUser = userResult || null;

        if (!propSnap.exists()) { showNotFound(); return; }

        listingCol = collectionName;
        listingId = urlId;
        const rawData = { id: propSnap.id, ...propSnap.data() };
        const data = isCommercial ? mapCommercialDoc(rawData) : rawData;
        window._propData = data;
        currentData = data;

        try { await updateDoc(doc(db, collectionName, urlId), { views: increment(1) }); } catch {}

        renderProperty(data);
      } catch (err) {
        console.error("Error loading property:", err);
        showNotFound();
      }
    })();

    return () => {
      unsubAuth();
      document.removeEventListener("keydown", onKeydown);
      lightboxEl.removeEventListener("click", closeLbOnBg);
      window.removeEventListener("scroll", onNavScroll);
      window.removeEventListener("resize", checkShareBar);
      delete window.openLb;
      delete window.closeLb;
      delete window.closeLbOnBg;
      delete window.lbPrev;
      delete window.lbNext;
      delete window.lbGoTo;
      delete window.toggleSave;
    };
  }, [searchParams]);

  return (
    <div className="property-details-page" ref={rootRef} dangerouslySetInnerHTML={{ __html: BODY_HTML }} />
  );
}

export default function PropertyDetailsPage() {
  return (
    <Suspense fallback={null}>
      <PropertyDetailsInner />
    </Suspense>
  );
}
