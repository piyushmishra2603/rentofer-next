"use client";

import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { doc, getDoc, increment, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { db, auth } from "@/lib/firebase";
import "./page.css";

const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Nunito:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap";

const ADMIN_EMAIL = "piyushmishra1903@gmail.com";
const WA_PATH = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z";
const TYPE_LABEL = { Office: "Office Space", Retail: "Retail / Shop", Coworking: "Co-working", Warehouse: "Warehouse", Industrial: "Industrial", Showroom: "Showroom" };
const TYPE_EMOJI = { Office: "🖥️", Retail: "🏪", Coworking: "💻", Warehouse: "🏭", Industrial: "⚙️", Showroom: "🚗" };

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
  <div class="nf-sub">This listing may have been removed, may still be under review, or the link is invalid.</div>
  <a href="/commercial" class="nf-btn">← Back to Commercial Listings</a>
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
  <a class="mob-l" href="/pgs-hostels">🛏 PG &amp; Hostels</a>
  <a class="mob-l" href="/commercial" style="color:var(--terra)">🏢 Commercial</a>
  <hr style="border:none;border-top:1.5px solid var(--div);margin:8px 0">
  <a class="nb nb-out" href="/login" style="text-decoration:none;justify-content:center">Sign In</a>
  <a class="nb nb-terra" href="/post-commercial" style="text-decoration:none;justify-content:center;margin-top:8px">+ List Commercial</a>
</div>

<nav class="nav" id="navbar">
  <a href="/" class="brand">
    <div class="bgem">💎</div>
    <span class="bname">SmartRent</span>
  </a>
  <div class="breadcrumb">
    <a class="bc-a" href="/">Home</a>
    <span class="bc-sep">›</span>
    <a class="bc-a" href="/commercial">Commercial</a>
    <span class="bc-sep">›</span>
    <span class="bc-cur" id="bcCur">Property Details</span>
  </div>
  <div class="nav-r">
    <a class="nb nb-out" href="/login" style="text-decoration:none">Sign In</a>
    <a class="nb nb-terra" href="/post-commercial" style="text-decoration:none">+ List Commercial</a>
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
      <div class="prop-loc">
        <svg width="13" height="13" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
        <span id="propLocTxt">—</span>
      </div>
      <div class="prop-meta-row">
        <span class="meta-item">👁 <span id="propViews">0</span> views</span>
        <div class="meta-divider"></div>
        <span class="meta-item" id="propDateMeta">—</span>
        <div class="meta-divider"></div>
        <span class="meta-item" id="propIdMeta">—</span>
      </div>
    </div>

    <div class="facts-strip rv d1" id="factsStrip"></div>
    <div class="sec-line"></div>

    <div class="rv d1" id="descSection" style="display:none">
      <div class="sec-h">About this Space</div>
      <div class="desc-text" id="propDesc"></div>
      <button class="read-more-btn" id="readMoreBtn" style="display:none">Read more ▼</button>
      <div class="sec-line"></div>
    </div>

    <div class="rv d1">
      <div class="sec-h">Specifications</div>
      <div class="spec-pills" id="specPills"></div>
      <div class="sec-line"></div>
    </div>

    <div class="rv d2" id="amenSection" style="display:none">
      <div class="sec-h">Amenities &amp; Infrastructure</div>
      <div class="amen-grid" id="amenGrid"></div>
      <div class="sec-line"></div>
    </div>

    <div class="rv d1" id="termsSection" style="display:none">
      <div class="sec-h">Lease Terms</div>
      <table class="terms-table" id="termsTable"></table>
      <div class="sec-line"></div>
    </div>

    <div class="rv d2" id="idealSection" style="display:none">
      <div class="sec-h">Ideal For</div>
      <div class="tenant-chips" id="idealChips"></div>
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
      <div class="addr-note"><span>📍</span><span>The exact building address is shared by the owner when you get in touch.</span></div>
    </div>
  </div>

  <aside class="sidebar">
    <div class="price-card rv">
      <div class="pc-top">
        <div class="pc-label" id="pcLabel">Monthly Rent</div>
        <div class="pc-price"><span class="cur">₹</span><span id="sidePrice">—</span></div>
        <div class="pc-per" id="sidePer">PER MONTH</div>
        <div class="pc-note" id="sideNote" style="display:none"></div>
        <div class="pc-deposit" id="sideDepositRow" style="display:none">Security Deposit: <strong id="sideDeposit">₹—</strong></div>
      </div>
      <div class="pc-body">
        <div id="contactButtonsWrap"></div>
        <div class="pc-perks">
          <div class="perk-row" id="perkDirect"><span class="perk-ic">✅</span>Zero brokerage · Direct from owner</div>
          <div class="perk-row" id="perkTalk"><span class="perk-ic">💬</span>Talk to the owner directly</div>
          <div class="perk-row"><span class="perk-ic">🆓</span>Free to contact — no fees</div>
        </div>
      </div>
    </div>

    <div class="owner-card rv d1" id="ownerCard">
      <div class="oc-head">
        <div class="oc-avatar">🧑‍💼</div>
        <div>
          <div class="oc-name" id="ownerNameEl">Owner</div>
          <div class="oc-type" id="ocType">Property Owner</div>
        </div>
      </div>
      <div class="oc-detail" id="ownerDetail"></div>
      <div id="ownerContactBtns"></div>
    </div>

    <div class="safety-card rv d2">
      <div class="safety-t">🛡️ Before you commit</div>
      Visit the property in person, verify ownership documents and get the lease agreement in writing before transferring any deposit or advance.
    </div>
  </aside>
</div>

<div class="share-bar" id="shareBar">
  <div><div class="sb-price">₹<span id="sbPrice" style="display:inline;font-size:22px;font-weight:400;color:var(--ink);font-family:'DM Serif Display',serif;margin:0">—</span><span id="sbPer">/month</span></div></div>
  <div class="sb-btns">
    <div id="sbCallBtn"></div>
    <div id="sbContactBtn"></div>
  </div>
</div>
`;

function CommercialDetailInner() {
  const searchParams = useSearchParams();
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const $ = (id) => root.querySelector("#" + id);

    if (!document.querySelector("link[data-commercial-detail-fonts]")) {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = FONTS_HREF;
      l.dataset.commercialDetailFonts = "true";
      document.head.appendChild(l);
    }

    const esc = (v) =>
      String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const inr = (n) => Number(n || 0).toLocaleString("en-IN");

    let images = [];
    let lbIdx = 0;
    let toastTimer;
    let cancelled = false;
    let unsubAuth = () => {};
    let currentId = "";
    const cleanup = [];

    function showToast(msg) {
      const el = $("toast");
      if (!el) return;
      el.innerHTML = msg;
      el.style.display = "block";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { el.style.display = "none"; }, 3200);
    }

    /* ── lightbox ── */
    function updateLb() {
      const n = images.length;
      if (!n) return;
      lbIdx = ((lbIdx % n) + n) % n;
      $("lbMain").innerHTML = `<img src="${esc(images[lbIdx])}" alt="Photo ${lbIdx + 1}" style="width:100%;height:100%;object-fit:contain">`;
      $("lbCounter").textContent = lbIdx + 1 + " / " + n;
      $("lbThumbs").innerHTML = images
        .map((url, i) => `<div class="lb-thumb ${i === lbIdx ? "on" : ""}" onclick="lbGoTo(${i})"><img src="${esc(url)}" alt="thumb"></div>`)
        .join("");
    }
    function openLb(i) {
      if (!images.length) return;
      lbIdx = i;
      updateLb();
      $("lightbox").classList.add("show");
      document.body.style.overflow = "hidden";
    }
    function closeLb() {
      $("lightbox").classList.remove("show");
      document.body.style.overflow = "";
    }
    const lbPrev = () => { lbIdx -= 1; updateLb(); };
    const lbNext = () => { lbIdx += 1; updateLb(); };
    const lbGoTo = (i) => { lbIdx = i; updateLb(); };

    /* ── wishlist (this browser) ── */
    function getSaved() {
      try { return new Set(JSON.parse(localStorage.getItem("sr_watchlist") || "[]")); } catch (_) { return new Set(); }
    }
    function toggleSave() {
      const s = getSaved();
      const on = !s.has(currentId);
      if (on) s.add(currentId); else s.delete(currentId);
      try { localStorage.setItem("sr_watchlist", JSON.stringify([...s])); } catch (_) {}
      const btn = $("galSave");
      if (btn) { btn.textContent = on ? "❤️" : "🤍"; btn.classList.toggle("saved", on); }
      showToast(on ? "❤️ Saved to wishlist!" : "💔 Removed from wishlist");
    }

    function toggleMob() {
      const open = $("mobDrawer").classList.toggle("open");
      $("mobBtn").textContent = open ? "✕" : "☰";
    }

    function buildWaNum(raw) {
      if (!raw) return null;
      let d = String(raw).replace(/\D/g, "");
      if (d.length === 10) d = "91" + d;
      else if (d.startsWith("0")) d = "91" + d.slice(1);
      return d.length >= 11 ? d : null;
    }

    function showNotFound() {
      const ls = $("loadingScreen");
      ls.classList.add("hide");
      setTimeout(() => { ls.style.display = "none"; }, 400);
      $("notFound").style.display = "block";
    }

    function fmtDate(v) {
      const d = v?.toDate ? v.toDate() : v ? new Date(v) : null;
      return d && !isNaN(d) ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
    }

    /* ── render ── */
    function render(d, isOwnerView) {
      const ls = $("loadingScreen");
      ls.classList.add("hide");
      setTimeout(() => { ls.style.display = "none"; }, 400);
      $("gallerySection").style.display = "block";
      $("pageWrap").style.display = "grid";

      const title = d.name || "Commercial Space";
      document.title = title + " — SmartRent";
      $("bcCur").textContent = title.length > 44 ? title.slice(0, 44) + "…" : title;

      const type = d.type || "Office";
      const sqft = Number(d.sqft) || 0;
      const price = Number(d.price) || 0;
      const perSqft = /sq/i.test(d.per || "");
      const monthly = perSqft ? price * sqft : price;
      const approved = d.approved === true;
      const leased = d.available === false || d.avail === false;
      const locParts = [d.area, d.city].filter(Boolean);
      const phone = d.owner?.phone || "";
      const waNum = buildWaNum(d.owner?.whatsapp) || buildWaNum(phone);

      /* header */
      $("propTypeChip").textContent = TYPE_LABEL[type] || type;
      const st = $("statusBadge");
      if (!approved) { st.textContent = "⏳ Pending Review"; st.className = "status-badge pending"; }
      else if (leased) { st.textContent = "Leased"; st.className = "status-badge leased"; }
      else { st.textContent = "Available"; st.className = "status-badge available"; }
      $("propTitle").textContent = title;
      $("propLocTxt").textContent = locParts.join(", ") || "—";
      $("propViews").textContent = inr(d.views || 0);
      const listed = fmtDate(d.createdAt);
      $("propDateMeta").textContent = listed ? "📅 Listed " + listed : "📅 Recently listed";
      $("propIdMeta").textContent = "ID: " + d.id.slice(0, 8).toUpperCase();

      /* key facts */
      const af = d.availableFrom ? new Date(d.availableFrom) : null;
      const availText = af && !isNaN(af) && af.getTime() > Date.now() ? fmtDate(af) : "Immediate";
      const facts = [
        { l: perSqft ? "Rate" : "Monthly Rent", v: "₹" + inr(price), s: perSqft ? "per sq.ft / month" : sqft ? "₹" + inr(Math.round(price / sqft)) + " per sq.ft" : "per month" },
        { l: "Area", v: sqft ? inr(sqft) + " sq.ft" : "—", s: d.floor && d.floor !== "—" ? d.floor : TYPE_LABEL[type] || type },
        { l: "Security Deposit", v: d.deposit ? "₹" + inr(d.deposit) : "Not specified", s: d.deposit && monthly ? "≈ " + (d.deposit / monthly).toFixed(1).replace(/\.0$/, "") + " months rent" : "" },
        { l: "Available", v: availText, s: leased ? "Currently leased" : "Ready for lease" },
      ];
      $("factsStrip").innerHTML = facts
        .map((f) => `<div class="fs-item"><div class="fs-lbl">${esc(f.l)}</div><div class="fs-val">${esc(f.v)}</div>${f.s ? `<div class="fs-sub">${esc(f.s)}</div>` : ""}</div>`)
        .join("");

      /* description */
      const full = (d.description || "").trim();
      if (full) {
        $("descSection").style.display = "block";
        const el = $("propDesc");
        const SHORT = 320;
        if (full.length > SHORT) {
          el.textContent = full.slice(0, SHORT) + "…";
          const rm = $("readMoreBtn");
          rm.style.display = "flex";
          let open = false;
          rm.onclick = () => {
            open = !open;
            el.textContent = open ? full : full.slice(0, SHORT) + "…";
            rm.innerHTML = open ? "Show less ▲" : "Read more ▼";
          };
        } else el.textContent = full;
      }

      /* specs */
      const specs = [
        { ic: TYPE_EMOJI[type] || "🏢", v: TYPE_LABEL[type] || type, l: "Property Type" },
        sqft && { ic: "📐", v: inr(sqft) + " sq.ft", l: "Area" },
        d.floor && d.floor !== "—" && { ic: "🏢", v: d.floor, l: "Floor" },
        d.totalFloors && { ic: "🏬", v: d.totalFloors + " floors", l: "Building" },
        { ic: "🪑", v: d.furnishing === "Shell" || !d.furnishing ? "Bare Shell" : d.furnishing, l: "Furnishing" },
        { ic: "📅", v: availText, l: "Available From" },
      ].filter(Boolean);
      $("specPills").innerHTML = specs
        .map((s) => `<div class="spec-pill"><span class="sp-ic">${s.ic}</span><div><div class="sp-val">${esc(s.v)}</div><div class="sp-lbl">${esc(s.l)}</div></div></div>`)
        .join("");

      /* amenities (stored as "🅿️ Dedicated Parking") */
      const amen = Array.isArray(d.amenities) && d.amenities.length ? d.amenities : Array.isArray(d.tags) ? d.tags : [];
      if (amen.length) {
        $("amenSection").style.display = "block";
        $("amenGrid").innerHTML = amen
          .map((a) => {
            const s = String(a).trim();
            const m = s.match(/^(\p{Extended_Pictographic}️?)\s*(.*)$/u);
            return `<div class="amen-item"><span class="amen-ic">${m ? esc(m[1]) : "✔"}</span><span>${esc(m ? m[2] : s)}</span></div>`;
          })
          .join("");
      }

      /* lease terms */
      const rows = [
        ["Rate basis", perSqft ? "Per sq.ft / month" : "Total per month"],
        monthly && ["Estimated monthly rent", "₹" + inr(monthly)],
        d.deposit && ["Security deposit", "₹" + inr(d.deposit)],
        d.lockin && ["Lock-in period", d.lockin],
        d.leaseTerm && ["Lease term", d.leaseTerm],
        d.maintenance && ["Maintenance", d.maintenance],
        ["Available from", availText],
      ].filter(Boolean);
      if (rows.length > 1) {
        $("termsSection").style.display = "block";
        $("termsTable").innerHTML = rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("");
      }

      /* ideal for */
      const ideal = Array.isArray(d.idealFor) ? d.idealFor : [];
      if (ideal.length) {
        $("idealSection").style.display = "block";
        $("idealChips").innerHTML = ideal.map((t) => `<div class="tenant-chip">${esc(t)}</div>`).join("");
      }

      /* map (area + city only) */
      const q = encodeURIComponent([d.area, d.city, "India"].filter(Boolean).join(", "));
      $("mapAddr").textContent = locParts.join(", ");
      $("mapsLink").href = `https://www.google.com/maps/search/?api=1&query=${q}`;
      const iframe = $("mapIframe");
      const mapObs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          iframe.src = `https://maps.google.com/maps?q=${q}&output=embed&z=14`;
          iframe.style.display = "block";
          iframe.onload = () => $("mapLoading").classList.add("hidden");
          mapObs.disconnect();
        }
      }, { threshold: 0.1 });
      mapObs.observe($("mapSection"));
      cleanup.push(() => mapObs.disconnect());

      /* price card */
      $("sidePrice").textContent = inr(price);
      $("sbPrice").textContent = inr(price);
      $("pcLabel").textContent = perSqft ? "Rent Rate" : "Monthly Rent";
      $("sidePer").textContent = perSqft ? "PER SQ.FT / MONTH" : "PER MONTH";
      $("sbPer").textContent = perSqft ? "/sq.ft/month" : "/month";
      if (perSqft && monthly) {
        $("sideNote").style.display = "block";
        $("sideNote").textContent = `≈ ₹${inr(monthly)} per month for ${inr(sqft)} sq.ft`;
      } else if (sqft && price) {
        $("sideNote").style.display = "block";
        $("sideNote").textContent = `≈ ₹${inr(Math.round(price / sqft))} per sq.ft`;
      }
      if (d.deposit) {
        $("sideDepositRow").style.display = "flex";
        $("sideDeposit").textContent = "₹" + inr(d.deposit);
      }

      /* contact — WhatsApp and phone only */
      const isAgent = String(d.postedAs || d.owner?.role || "").toLowerCase() === "agent";
      const roleLbl = isAgent ? "Agent" : "Owner";
      const rb = $("roleBadge");
      rb.textContent = isAgent ? "🤝 Listed by Agent" : "🔑 Listed by Owner";
      rb.style.color = isAgent ? "#2563eb" : "#15803d";
      $("ocType").textContent = isAgent ? "Property Agent" : "Property Owner";
      if (isAgent) {
        $("perkDirect").innerHTML = '<span class="perk-ic">🤝</span>Listed by an agent on behalf of the owner';
        $("perkTalk").innerHTML = '<span class="perk-ic">💬</span>Talk to the agent directly';
      }
      const ownerName = d.owner?.name || (isAgent ? "Property Agent" : "Property Owner");
      $("ownerNameEl").textContent = ownerName;
      const msg = encodeURIComponent(
        `Hi ${ownerName}! I'm interested in your commercial space "${title}" listed on SmartRent.\n📍 ${locParts.join(", ")}\n💰 ₹${inr(price)} ${perSqft ? "per sq.ft/month" : "/month"}\n\nCould you please share availability and more details?\n${window.location.href}`
      );
      const waHref = waNum ? `https://wa.me/${waNum}?text=${msg}` : "";
      const callHref = phone ? "tel:" + phone.replace(/[^\d+]/g, "") : "";
      const waSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="${WA_PATH}"/></svg>`;

      const lines = [];
      if (phone) lines.push(`<div class="oc-row"><span>📞</span>${esc(phone)}</div>`);
      const waShown = d.owner?.whatsapp;
      if (waShown && waShown !== phone) lines.push(`<div class="oc-row"><span>💬</span>${esc(waShown)} (WhatsApp)</div>`);
      $("ownerDetail").innerHTML = lines.join("");

      const wrap = $("contactButtonsWrap");
      wrap.innerHTML = "";
      if (waHref) wrap.insertAdjacentHTML("beforeend", `<a class="btn-wa-contact" href="${waHref}" target="_blank" rel="noopener">${waSvg} Contact ${roleLbl} on WhatsApp</a>`);
      if (callHref) wrap.insertAdjacentHTML("beforeend", `<a class="btn-call-owner" href="${callHref}">📞 Call ${roleLbl}</a>`);
      if (!waHref && !callHref) wrap.innerHTML = `<div class="pc-note">${roleLbl} contact details are not available for this listing.</div>`;

      const oc = $("ownerContactBtns");
      oc.innerHTML = "";
      if (waHref) oc.insertAdjacentHTML("beforeend", `<a class="oc-wa-btn" href="${waHref}" target="_blank" rel="noopener">${waSvg} WhatsApp ${roleLbl}</a>`);
      if (callHref) oc.insertAdjacentHTML("beforeend", `<a class="oc-call-btn" href="${callHref}">📞 Call ${roleLbl}</a>`);

      $("sbContactBtn").innerHTML = waHref ? `<a class="sb-wa" href="${waHref}" target="_blank" rel="noopener">${waSvg} WhatsApp</a>` : "";
      $("sbCallBtn").innerHTML = callHref ? `<a class="sb-call" href="${callHref}">📞 Call</a>` : "";

      /* gallery */
      images = (Array.isArray(d.photos) && d.photos.length ? d.photos : d.coverPhoto ? [d.coverPhoto] : []).filter(Boolean);
      const badges = [];
      if (d.verified) badges.push('<span class="gbdg gbv">✓ VERIFIED</span>');
      const badgeHtml = badges.length ? `<div class="gal-badges">${badges.join("")}</div>` : "";
      const pending = !approved ? '<div class="gal-pending-badge">⏳ PENDING REVIEW' + (isOwnerView ? " · only you can see this" : "") + "</div>" : "";
      const saved = getSaved().has(currentId);
      if (images.length) {
        grid(`
          <div class="gal-cell gal-main" onclick="openLb(0)">
            <img class="gal-img" src="${esc(images[0])}" alt="Main photo" loading="eager">
            <div class="gal-ov"></div>${badgeHtml}${pending}
            <div class="gal-save ${saved ? "saved" : ""}" id="galSave" onclick="event.stopPropagation();toggleSave()">${saved ? "❤️" : "🤍"}</div>
            <div class="gal-count-btn" onclick="event.stopPropagation();openLb(0)">📷 ${images.length} Photo${images.length > 1 ? "s" : ""}</div>
          </div>
          <div class="gal-cell gal-thumb" onclick="openLb(${Math.min(1, images.length - 1)})"><img class="gal-img" src="${esc(images[1] || images[0])}" alt="Photo 2" loading="lazy"><div class="gal-ov"></div></div>
          <div class="gal-cell gal-thumb" onclick="openLb(${Math.min(2, images.length - 1)})"><img class="gal-img" src="${esc(images[2] || images[0])}" alt="Photo 3" loading="lazy"><div class="gal-ov"></div></div>`);
      } else {
        grid(`
          <div class="gal-cell gal-main" style="background:linear-gradient(145deg,#e4e0d8,#ccc4b8)">
            <div class="gal-emoji-ph">${TYPE_EMOJI[type] || "🏢"}</div><div class="gal-ov"></div>${badgeHtml}${pending}
            <div class="gal-save ${saved ? "saved" : ""}" id="galSave" onclick="toggleSave()">${saved ? "❤️" : "🤍"}</div>
          </div>
          <div class="gal-cell gal-thumb" style="background:linear-gradient(145deg,#e4e8ec,#c8d4dc)"><div class="gal-emoji-ph">🏙️</div><div class="gal-ov"></div></div>
          <div class="gal-cell gal-thumb" style="background:linear-gradient(145deg,#ece8e4,#d8d0c8)"><div class="gal-emoji-ph">🏢</div><div class="gal-ov"></div></div>`);
      }

      const obs = new IntersectionObserver(
        (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); obs.unobserve(e.target); } }),
        { threshold: 0.08 }
      );
      root.querySelectorAll(".rv").forEach((el) => obs.observe(el));
      cleanup.push(() => obs.disconnect());
    }
    function grid(html) { $("galleryGrid").innerHTML = html; }

    /* ── page chrome ── */
    const onScroll = () => {
      $("navbar").classList.toggle("solid", window.scrollY > 80);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      $("pgBar").style.width = Math.min(h > 0 ? (window.scrollY / h) * 100 : 0, 100) + "%";
    };
    window.addEventListener("scroll", onScroll);
    const checkBar = () => { $("shareBar").style.display = window.innerWidth <= 1100 ? "flex" : "none"; };
    checkBar();
    window.addEventListener("resize", checkBar);
    const onKey = (e) => {
      if (e.key === "Escape") closeLb();
      if ($("lightbox").classList.contains("show")) {
        if (e.key === "ArrowRight") lbNext();
        if (e.key === "ArrowLeft") lbPrev();
      }
    };
    document.addEventListener("keydown", onKey);
    const lb = $("lightbox");
    const lbBg = (e) => { if (e.target === lb) closeLb(); };
    lb.addEventListener("click", lbBg);
    $("lbCloseBtn").addEventListener("click", closeLb);
    $("lbPrevBtn").addEventListener("click", lbPrev);
    $("lbNextBtn").addEventListener("click", lbNext);
    $("mobBtn").addEventListener("click", toggleMob);

    const handlers = { openLb, lbGoTo, toggleSave };
    Object.assign(window, handlers);

    /* ── load ── */
    (async () => {
      const id = searchParams.get("id");
      if (!id) { showNotFound(); return; }
      currentId = id;
      try {
        // Wait for sign-in to be restored first: owners may open their own listing while it is still pending.
        const user = await new Promise((resolve) => {
          unsubAuth = onAuthStateChanged(auth, (u) => resolve(u), () => resolve(null));
        });
        if (cancelled) return;

        const snap = await getDoc(doc(db, "commercialProperties", id));
        if (cancelled) return;
        if (!snap.exists()) { showNotFound(); return; }

        const d = { id: snap.id, ...snap.data() };
        const status = String(d.status || "").toLowerCase();
        const isOwner = !!user && (d.ownerUid === user.uid || d.owner?.uid === user.uid);
        const isAdmin = !!user && user.email === ADMIN_EMAIL;
        if (["rejected", "removed", "hidden"].includes(status) && !isOwner && !isAdmin) { showNotFound(); return; }
        if (d.approved !== true && !isOwner && !isAdmin) { showNotFound(); return; }

        render(d, isOwner);

        // Count a view once per browser session, and never the owner's own visits.
        const key = "sr_viewed_" + id;
        let seen = false;
        try { seen = !!sessionStorage.getItem(key); } catch (_) {}
        if (!seen && !isOwner && d.approved === true) {
          try {
            await updateDoc(doc(db, "commercialProperties", id), { views: increment(1) });
            try { sessionStorage.setItem(key, "1"); } catch (_) {}
            if (!cancelled) $("propViews").textContent = inr((d.views || 0) + 1);
          } catch (_) {}
        }
      } catch (err) {
        console.error("Error loading commercial property:", err);
        if (!cancelled) showNotFound();
      }
    })();

    return () => {
      cancelled = true;
      unsubAuth();
      clearTimeout(toastTimer);
      cleanup.forEach((fn) => fn());
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", checkBar);
      document.removeEventListener("keydown", onKey);
      lb.removeEventListener("click", lbBg);
      document.body.style.overflow = "";
      Object.keys(handlers).forEach((k) => delete window[k]);
    };
  }, [searchParams]);

  return <div className="commercial-details-page" ref={rootRef} dangerouslySetInnerHTML={{ __html: BODY_HTML }} />;
}

export default function CommercialDetailPage() {
  return (
    <Suspense fallback={null}>
      <CommercialDetailInner />
    </Suspense>
  );
}
