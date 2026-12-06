"use client";

import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { doc, getDoc, increment, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { db, auth } from "@/lib/firebase";
import "./page.css";

const BODY_HTML = `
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
  <a class="mob-l" href="/pg-hostels">🛏 PG &amp; Hostels</a>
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
  </div>

  <aside class="sidebar">
    <div class="price-card rv">
      <div class="pc-top">
        <div class="pc-label">Monthly Rent</div>
        <div class="pc-price"><span class="cur">₹</span><span id="sidePrice">—</span></div>
        <div class="pc-per">PER MONTH</div>
        <div class="pc-deposit" id="sideDepositRow" style="display:none">Security Deposit: <strong id="sideDeposit">₹—</strong></div>
      </div>
      <div class="pc-body">
        <div id="contactButtonsWrap"></div>
        <div class="pc-perks">
          <div class="perk-row" id="perkDirect"><span class="perk-ic">✅</span>Zero brokerage · Direct owner</div>
          <div class="perk-row"><span class="perk-ic">🛡️</span>KYC-verified &amp; safe listing</div>
          <div class="perk-row"><span class="perk-ic">📋</span>Free rental agreement support</div>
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

    function toggleSave() {
      savedState = !savedState;
      const btn = $("galSave");
      if (btn) { btn.textContent = savedState ? "❤️" : "🤍"; btn.classList.toggle("saved", savedState); }
      showToast(savedState ? "❤️ Saved to wishlist!" : "💔 Removed from wishlist");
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
        owner: { name: d.ownerName || "Owner", phone: d.phone || "", whatsapp: d.phone || "", email: "" },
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
        listLink.href = "/pg-hostels"; listLink.textContent = "PG & Hostels";
      } else {
        listLink.href = "/properties"; listLink.textContent = "All Properties";
      }

      const statusEl = $("statusBadge");
      if (p.status === "active" || p.approved === true) {
        statusEl.textContent = "Available Now";
        statusEl.className = "status-badge available";
      } else if (p.status === "pending" || !p.approved) {
        statusEl.textContent = "⏳ Pending Review";
        statusEl.className = "status-badge pending";
      } else {
        statusEl.textContent = "Leased";
        statusEl.className = "status-badge leased";
      }

      $("propTypeChip").textContent = p.type || "Property";
      $("propTitle").textContent = title;

      const locParts = [p.locality, p.city].filter(Boolean);
      $("propLocTxt").textContent = locParts.join(", ") || "—";

      $("propViews").textContent = (p.views || 1).toLocaleString("en-IN");
      if (p.createdAt) {
        const d = p.createdAt.toDate ? p.createdAt.toDate() : new Date(p.createdAt);
        $("propDateMeta").textContent = "📅 Listed " + d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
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

      $("sidePrice").textContent = (p.price || 0).toLocaleString("en-IN");
      $("sbPrice").textContent = (p.price || 0).toLocaleString("en-IN");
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
      if (detailHtml.length) detailHtml.push(`<div class="oc-row" style="font-size:12px;opacity:.75"><span>🔒</span>Use the WhatsApp or Call button below to contact the ${roleLbl.toLowerCase()}</div>`);
      $("ownerDetail").innerHTML = detailHtml.join("");

      const cbWrap = $("contactButtonsWrap");
      cbWrap.innerHTML = "";
      if (waNum) {
        const waBtn = document.createElement("a");
        waBtn.className = "btn-wa-contact";
        waBtn.href = waHref; waBtn.target = "_blank"; waBtn.rel = "noopener";
        waBtn.innerHTML = `${waSvg} Contact ${roleLbl} on WhatsApp`;
        cbWrap.appendChild(waBtn);
      }
      if (ownerPhone) {
        const callBtn = document.createElement("a");
        callBtn.className = "btn-call-owner";
        callBtn.href = callHref;
        callBtn.textContent = `📞 Call ${roleLbl}`;
        cbWrap.appendChild(callBtn);
      }

      const ocBtns = $("ownerContactBtns");
      ocBtns.innerHTML = "";
      if (waNum) ocBtns.innerHTML += `<a class="oc-wa-btn" href="${waHref}" target="_blank" rel="noopener">${waSvg} WhatsApp ${roleLbl}</a>`;
      if (ownerPhone) ocBtns.innerHTML += `<a class="oc-call-btn" href="${callHref}">📞 Call ${roleLbl}</a>`;

      $("sbContactBtn").innerHTML = waNum ? `<a class="sb-wa" href="${waHref}" target="_blank" rel="noopener">${waSvg} Contact ${roleLbl}</a>` : "";

      renderGallery(p);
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

        const rawData = { id: propSnap.id, ...propSnap.data() };
        const data = isCommercial ? mapCommercialDoc(rawData) : rawData;
        window._propData = data;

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
