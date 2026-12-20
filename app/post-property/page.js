"use client";

import { useEffect, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import "./page.css";

const CLOUD_NAME = "dq3hko9hn";
const UPLOAD_PRESET = "dl6dnzau";
const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
const CLOUDINARY_VIDEO_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`;

function cloudErr(xhr) {
  try { return JSON.parse(xhr.responseText).error.message; } catch { return "HTTP " + xhr.status; }
}

const BODY_HTML = `
<div class="bg-scene"><div class="orb o1"></div><div class="orb o2"></div><div class="orb o3"></div></div>
<div class="dot-grid"></div>

<div class="toast" id="toast">
  <div class="toast-dot"></div>
  <span id="toastMsg">Message</span>
  <button class="toast-close" onclick="dismissToast()">×</button>
</div>

<nav class="topbar" id="topbar">
  <a href="/" class="brand">
    <div class="brand-gem">💎</div>
    <span class="brand-name">Rentofer</span>
  </a>
  <div class="nav-links">
    <div class="fb-pill connecting" id="fbPill"><div class="fb-dot"></div><span id="fbPillText">CONNECTING</span></div>
    <a href="/" class="nav-link">🏠 Home</a>
    <a href="/owner-dashboard" class="nav-link">📊 Dashboard</a>
    <a href="/properties" class="nav-link">🔍 Browse</a>
  </div>
</nav>

<div class="page">

  <div class="page-header">
    <div class="ph-eyebrow">New Listing</div>
    <h1 class="ph-title">Post Your Property 🏘️</h1>
    <p class="ph-sub">Fill in 3 simple steps — go live and reach 50,000+ verified tenants instantly.</p>
  </div>

  <div id="authGate" style="display:none">
    <div class="auth-gate">
      <span class="ag-icon">🔐</span>
      <div class="ag-title">Sign In to List Your Property</div>
      <div class="ag-sub">You need a Rentofer account to post properties. It's free and takes under 60 seconds.</div>
      <div class="ag-btns">
        <a class="btn btn-primary btn-lg" href="/login">Sign In</a>
        <a class="btn btn-teal btn-lg" href="/login?mode=signup">Create Free Account →</a>
      </div>
    </div>
  </div>

  <div id="mainForm" style="display:none">

    <div class="form-progress-wrap">
      <div class="form-progress-bar" id="formProgressBar" style="width:0%"></div>
    </div>

    <div class="stepper" id="stepper">
      <div class="step active" id="s1"><div class="step-circle" id="sc1">1</div><div class="step-label">Basic Info</div></div>
      <div class="step-line" id="sl1"></div>
      <div class="step" id="s2"><div class="step-circle" id="sc2">2</div><div class="step-label">Details &amp; Rules</div></div>
      <div class="step-line" id="sl2"></div>
      <div class="step" id="s3"><div class="step-circle" id="sc3">3</div><div class="step-label">Photos &amp; Review</div></div>
    </div>

    <!-- STEP 1 -->
    <div class="step-panel active" id="panel1">
      <div class="card">
        <div class="sec-header">
          <div class="sec-tag">Step 1 of 3 · ~3 min</div>
          <div class="sec-title">Basic Information</div>
          <div class="sec-sub">Start with the essentials. Accurate details attract better-quality tenants.</div>
        </div>

        <div class="field">
          <label>Property Type <span class="req">*</span></label>
          <div class="type-grid" id="typeGrid">
            <div class="type-card selected" data-type="Apartment" onclick="selectType(this)"><span class="type-icon">🏢</span><div class="type-name">Apartment</div></div>
            <div class="type-card" data-type="Independent House" onclick="selectType(this)"><span class="type-icon">🏠</span><div class="type-name">House</div></div>
            <div class="type-card" data-type="Villa" onclick="selectType(this)"><span class="type-icon">🏡</span><div class="type-name">Villa</div></div>
            <div class="type-card" data-type="Studio" onclick="selectType(this)"><span class="type-icon">🛋️</span><div class="type-name">Studio</div></div>
            <div class="type-card" data-type="Builder Floor" onclick="selectType(this)"><span class="type-icon">🏗️</span><div class="type-name">Builder Floor</div></div>
            <div class="type-card" data-type="PG / Hostel" onclick="selectType(this)"><span class="type-icon">🛏️</span><div class="type-name">PG / Hostel</div></div>
          </div>
        </div>

        <div class="field" id="f-title">
          <label>Property Title <span class="req">*</span> <span class="hint-tag">mention BHK + area + USP</span></label>
          <input id="title" placeholder="e.g. Spacious 2BHK with Modular Kitchen in Bandra West" maxlength="90"
                 oninput="updateCharCount('title','titleCount',90);updateS1Progress()">
          <div class="char-count" id="titleCount">0 / 90</div>
          <div class="input-error">Please enter a title (minimum 10 characters).</div>
        </div>

        <div class="grid-2">
          <div class="field" id="f-price">
            <label>Monthly Rent <span class="req">*</span></label>
            <div class="input-wrap">
              <span class="input-icon">₹</span>
              <input id="price" type="number" placeholder="25000" min="1000" max="2000000" oninput="updateS1Progress()">
            </div>
            <div class="input-hint">Expected monthly rent amount</div>
            <div class="input-error">Enter a valid rent (min ₹1,000).</div>
          </div>
          <div class="field" id="f-bhk">
            <label>Configuration <span class="req">*</span></label>
            <div class="select-wrap">
              <select id="bhk" onchange="updateS1Progress()">
                <option value="">— Select BHK —</option>
                <option>1 RK / Studio</option><option>1 BHK</option><option>2 BHK</option>
                <option>3 BHK</option><option>4 BHK</option><option>4+ BHK</option>
                <option>Villa</option><option>Penthouse</option><option>Commercial Space</option>
              </select>
            </div>
            <div class="input-error">Please select a configuration.</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="field" id="f-city">
            <label>City <span class="req">*</span></label>
            <div class="select-wrap">
              <select id="city" onchange="updateS1Progress()">
                <option value="">— Select City —</option>
                <option>Hyderabad</option><option>Bangalore</option><option>Mumbai</option>
                <option>Delhi</option><option>Chennai</option><option>Pune</option>
                <option>Kolkata</option><option>Ahmedabad</option><option>Noida</option>
                <option>Gurgaon</option><option>Kochi</option><option>Jaipur</option>
                <option>Chandigarh</option><option>Indore</option><option>Vizag</option>
              </select>
            </div>
            <div class="input-error">Please select a city.</div>
          </div>
          <div class="field" id="f-locality">
            <label>Locality <span class="req">*</span></label>
            <input id="locality" placeholder="e.g. Banjara Hills, Koramangala" oninput="updateS1Progress()">
            <div class="input-error">Please enter the locality.</div>
          </div>
        </div>

        <div class="field">
          <label>Full Address <span class="hint-tag">Revealed to tenants only after contact</span></label>
          <input id="fullAddress" placeholder="Flat No., Building, Street, PIN code">
          <div class="input-hint">Exact address is only shown to verified tenants</div>
        </div>

        <div class="grid-3">
          <div class="field">
            <label>Carpet Area</label>
            <div class="input-suf-wrap">
              <input id="area" type="number" placeholder="850" min="50">
              <span class="input-suffix">sq.ft</span>
            </div>
          </div>
          <div class="field">
            <label>Floor Number</label>
            <div class="select-wrap">
              <select id="floor">
                <option value="">—</option>
                <option>Ground Floor</option><option>1st Floor</option><option>2nd Floor</option>
                <option>3rd Floor</option><option>4th Floor</option><option>5th Floor</option>
                <option>6–10th Floor</option><option>11–20th Floor</option><option>20+ Floor</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label>Total Floors</label>
            <input id="totalFloors" type="number" placeholder="12" min="1">
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Security Deposit <span class="hint-tag">Typical: 1–3 months rent</span></label>
            <div class="input-wrap">
              <span class="input-icon">₹</span>
              <input id="deposit" type="number" placeholder="50000" min="0">
            </div>
          </div>
          <div class="field">
            <label>Available From</label>
            <input id="availableFrom" type="date">
          </div>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Property Facing</label>
            <div class="select-wrap">
              <select id="facing">
                <option value="">— Select —</option>
                <option>East Facing</option><option>North Facing</option>
                <option>West Facing</option><option>South Facing</option>
                <option>North-East</option><option>North-West</option>
                <option>South-East</option><option>South-West</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label>Age of Property</label>
            <div class="select-wrap">
              <select id="propAge">
                <option value="">— Select —</option>
                <option>Under Construction</option><option>0–1 year</option>
                <option>1–3 years</option><option>3–7 years</option>
                <option>7–10 years</option><option>10+ years</option>
              </select>
            </div>
          </div>
        </div>

        <div class="btn-row">
          <div class="s1-prog">Step 1 of 3 · <span id="s1prog">0</span>/5 required fields</div>
          <button class="btn btn-primary btn-lg" onclick="nextStep(1)">Continue →</button>
        </div>
      </div>
    </div>

    <!-- STEP 2 -->
    <div class="step-panel" id="panel2">
      <div class="card">
        <div class="sec-header">
          <div class="sec-tag">Step 2 of 3 · ~4 min</div>
          <div class="sec-title">Details, Amenities &amp; Rules</div>
          <div class="sec-sub">More detail = higher ranking = better enquiries. Take 4 minutes here.</div>
        </div>

        <div class="field">
          <label>Furnishing Status <span class="req">*</span></label>
          <div class="furnish-grid" id="furnishGrid">
            <div class="furnish-card selected" data-f="Unfurnished" onclick="selectFurnish(this)"><span class="f-icon">📦</span><div class="f-name">Unfurnished</div></div>
            <div class="furnish-card" data-f="Semi-Furnished" onclick="selectFurnish(this)"><span class="f-icon">🪑</span><div class="f-name">Semi-Furnished</div></div>
            <div class="furnish-card" data-f="Fully Furnished" onclick="selectFurnish(this)"><span class="f-icon">🛋️</span><div class="f-name">Fully Furnished</div></div>
            <div class="furnish-card" data-f="Premium Furnished" onclick="selectFurnish(this)"><span class="f-icon">💎</span><div class="f-name">Premium</div></div>
          </div>
        </div>

        <div class="sec-divider"><span>Amenities &amp; Features</span></div>

        <div class="field">
          <label>Amenities <span class="hint-tag">Select all that apply</span></label>
          <div class="chips-wrap" id="amenitiesWrap">
            <div class="chip" onclick="toggleChip(this)">🅿️ Covered Parking</div>
            <div class="chip" onclick="toggleChip(this)">🏊 Swimming Pool</div>
            <div class="chip" onclick="toggleChip(this)">🏋️ Gym</div>
            <div class="chip" onclick="toggleChip(this)">🔒 24/7 Security</div>
            <div class="chip" onclick="toggleChip(this)">📹 CCTV</div>
            <div class="chip" onclick="toggleChip(this)">🛗 Lift / Elevator</div>
            <div class="chip" onclick="toggleChip(this)">⚡ Power Backup</div>
            <div class="chip" onclick="toggleChip(this)">💧 24H Water Supply</div>
            <div class="chip" onclick="toggleChip(this)">📶 Fibre WiFi Ready</div>
            <div class="chip" onclick="toggleChip(this)">🌿 Garden / Park</div>
            <div class="chip" onclick="toggleChip(this)">🐾 Pet Friendly</div>
            <div class="chip" onclick="toggleChip(this)">🍳 Modular Kitchen</div>
            <div class="chip" onclick="toggleChip(this)">♨️ Geyser</div>
            <div class="chip" onclick="toggleChip(this)">❄️ Air Conditioning</div>
            <div class="chip" onclick="toggleChip(this)">🎾 Clubhouse</div>
            <div class="chip" onclick="toggleChip(this)">🚿 Attached Bathroom</div>
            <div class="chip" onclick="toggleChip(this)">🏠 Society Maintenance</div>
            <div class="chip" onclick="toggleChip(this)">🌞 Balcony</div>
            <div class="chip" onclick="toggleChip(this)">🌳 Gated Society</div>
            <div class="chip" onclick="toggleChip(this)">🏗️ Rainwater Harvesting</div>
          </div>
        </div>

        <div class="field">
          <label>Preferred Tenants</label>
          <div class="chips-wrap" id="tenantWrap">
            <div class="chip selected" onclick="toggleChip(this)">👨‍👩‍👧 Family</div>
            <div class="chip" onclick="toggleChip(this)">🧑‍💼 Working Professional</div>
            <div class="chip" onclick="toggleChip(this)">🎓 Student</div>
            <div class="chip" onclick="toggleChip(this)">👥 Bachelors</div>
            <div class="chip" onclick="toggleChip(this)">🌍 Anyone Welcome</div>
            <div class="chip" onclick="toggleChip(this)">👩 Women Only</div>
          </div>
        </div>

        <div class="sec-divider"><span>Property Rules &amp; Policies</span></div>

        <div class="grid-3">
          <div class="field">
            <label>Cooking</label>
            <div class="select-wrap"><select id="cooking"><option value="">—</option><option>Yes</option><option>Veg Only</option><option>No</option></select></div>
          </div>
          <div class="field">
            <label>Non-Vegetarian</label>
            <div class="select-wrap"><select id="nonveg"><option value="">—</option><option>Allowed</option><option>Not Allowed</option></select></div>
          </div>
          <div class="field">
            <label>Smoking</label>
            <div class="select-wrap"><select id="smoking"><option value="">—</option><option>Not Allowed</option><option>Outside Only</option><option>Allowed</option></select></div>
          </div>
          <div class="field">
            <label>Drinking</label>
            <div class="select-wrap"><select id="drinking"><option value="">—</option><option>Not Allowed</option><option>In Rooms Only</option><option>Allowed</option></select></div>
          </div>
          <div class="field">
            <label>Visitors</label>
            <div class="select-wrap"><select id="guests"><option value="">—</option><option>Reasonable Hours</option><option>Not Allowed</option><option>24/7 Allowed</option></select></div>
          </div>
          <div class="field">
            <label>Maintenance</label>
            <div class="select-wrap"><select id="maintenance"><option value="">—</option><option>Included in Rent</option><option>Extra Charge</option><option>Owner Pays</option></select></div>
          </div>
        </div>

        <div class="sec-divider"><span>Owner / Agent &amp; Contact Details</span></div>

        <div class="field">
          <label>I am posting this as <span class="req">*</span> <span class="hint-tag">shown on the listing</span></label>
          <div class="chips-wrap" id="roleWrap">
            <div class="chip selected" data-role="Owner" style="padding:12px 22px;font-weight:700" onclick="selectRole(this)">🔑 Owner</div>
            <div class="chip" data-role="Agent" style="padding:12px 22px;font-weight:700" onclick="selectRole(this)">🤝 Agent / Broker</div>
          </div>
          <div class="input-hint" id="roleHint">You own this property and are listing it directly.</div>
        </div>

        <div class="grid-2">
          <div class="field" id="f-ownerName">
            <label>Your Name <span class="req">*</span></label>
            <div class="input-wrap">
              <span class="input-icon">👤</span>
              <input id="ownerName" placeholder="Your full name">
            </div>
            <div class="input-error">Please enter your name.</div>
          </div>
          <div class="field" id="f-ownerPhone">
            <label>Mobile Number <span class="req">*</span></label>
            <div class="input-wrap">
              <span class="input-icon">📞</span>
              <input id="ownerPhone" type="tel" placeholder="+91 98765 43210" maxlength="15">
            </div>
            <div class="input-error">Please enter a valid 10-digit phone number.</div>
          </div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label>WhatsApp Number <span class="hint-tag">Leave blank to use mobile</span></label>
            <div class="input-wrap">
              <span class="input-icon">💬</span>
              <input id="ownerWA" type="tel" placeholder="Same as mobile or alternate">
            </div>
          </div>
          <div class="field">
            <label>Email Address</label>
            <div class="input-wrap">
              <span class="input-icon">📧</span>
              <input id="ownerEmail" type="email" placeholder="you@email.com">
            </div>
          </div>
        </div>

        <div class="sec-divider"><span>Property Description</span></div>

        <div class="field" id="f-desc">
          <label>Description <span class="hint-tag">optional</span></label>
          <textarea id="description" maxlength="800"
            placeholder="Describe your property — natural light, room sizes, nearby metro/schools/IT parks, community vibe, what makes it special…"
            oninput="updateCharCount('description','descCount',800)"></textarea>
          <div class="char-count" id="descCount">0 / 800</div>
        </div>

        <div class="btn-row">
          <button class="btn btn-ghost" onclick="goStep(1)">← Back</button>
          <button class="btn btn-primary btn-lg" onclick="nextStep(2)">Continue →</button>
        </div>
      </div>
    </div>

    <!-- STEP 3 -->
    <div class="step-panel" id="panel3">

      <div class="card">
        <div class="sec-header">
          <div class="sec-tag">Step 3 of 3</div>
          <div class="sec-title">Photos &amp; Final Review</div>
          <div class="sec-sub">Great photos get <strong>3× more enquiries.</strong> Upload at least 3. First photo = cover image.</div>
        </div>

        <div class="info-row info">
          <span class="ii">☁️</span>
          <div>Photos upload to <strong>Cloudinary CDN</strong> for fast delivery worldwide. Any photo from your phone or camera (large photos are resized automatically) · Up to <strong>20 photos</strong>. Click ⭐ to set your cover photo.</div>
        </div>

        <div class="photo-bar">
          <label style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--t2);font-weight:600;">Upload Photos</label>
          <div class="photo-count-badge" id="photoCountBadge">0 / 20</div>
        </div>

        <div id="dropZone" class="drop-zone">
          <span class="drop-icon">📸</span>
          <div class="drop-title">Drag &amp; Drop photos here</div>
          <div class="drop-sub">or click to browse from your device</div>
          <span class="drop-limit">Photos from camera or gallery · Up to 20 photos</span>
          <input type="file" id="imageInput" multiple accept="image/*" hidden>
        </div>

        <div id="imgGrid" class="img-grid"></div>
        <div id="uploadItemsList" style="margin-top:14px;"></div>
      </div>

      <div class="card">
        <div class="sec-header">
          <div class="sec-tag">Optional</div>
          <div class="sec-title" style="font-size:22px;">Property Videos 🎥</div>
          <div class="sec-sub">A short walk-through video builds trust and brings more serious enquiries. Add up to <strong>5 videos</strong>.</div>
        </div>

        <div class="photo-bar">
          <label style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--t2);font-weight:600;">Upload Videos</label>
          <div class="photo-count-badge" id="videoCountBadge">0 / 5</div>
        </div>

        <div id="videoDropZone" class="drop-zone">
          <span class="drop-icon">🎬</span>
          <div class="drop-title">Drag &amp; Drop videos here</div>
          <div class="drop-sub">or click to browse from your device</div>
          <span class="drop-limit">MP4 · MOV · WEBM · Max 100 MB each · Up to 5 videos</span>
          <input type="file" id="videoInput" multiple accept="video/*" hidden>
        </div>

        <div id="videoGrid" class="img-grid"></div>
        <div id="videoUploadList" style="margin-top:14px;"></div>
      </div>

      <div class="card">
        <div class="sec-header" style="margin-bottom:16px;">
          <div class="sec-tag">Review Before Publishing</div>
          <div class="sec-title" style="font-size:22px;">Listing Summary</div>
          <div class="sec-sub">Verify all details. You can edit anytime from your Owner Dashboard.</div>
        </div>

        <div class="info-row notice">
          <span class="ii">⏳</span>
          <div>Your listing will be <strong>reviewed within 24 hours</strong> and go live after approval. You'll receive an email notification.</div>
        </div>

        <div class="summary-wrap" id="summaryCard">
          <div style="text-align:center;padding:20px;color:var(--t3);font-size:13.5px;">Complete the previous steps to see your summary.</div>
        </div>
      </div>

      <div class="btn-row" id="step3BtnRow">
        <button class="btn btn-ghost" onclick="goStep(2)">← Back</button>
        <button class="btn btn-success btn-lg" id="submitBtn" onclick="submitProperty()">
          🚀 Upload &amp; Submit for Review
        </button>
      </div>

    </div>

    <div class="success-screen" id="successScreen">
      <span class="success-icon">🎉</span>
      <div class="success-title">Property Submitted!</div>
      <div class="success-sub">Your property has been submitted to Rentofer.<br>Our team will review it and you'll get notified once it's live.</div>
      <div class="success-approval-note">
        ⏳ <strong>Pending Review</strong> — Your listing will be reviewed within 24 hours. Once approved, it becomes visible to 50,000+ tenants across India.
      </div>
      <div class="success-id" id="successDocId">Property ID: Generating…</div>
      <div class="success-images" id="successImageRow"></div>
      <div class="success-btns">
        <a href="/owner-dashboard" class="btn btn-primary btn-lg">📊 Go to Dashboard</a>
        <a href="/properties" class="btn btn-ghost btn-lg">🔍 Browse Listings</a>
        <button class="btn btn-ghost btn-lg" onclick="location.reload()">+ Post Another</button>
      </div>
    </div>

  </div>

</div>
`;

export default function PostPropertyPage() {
  const rootRef = useRef(null);

  useEffect(() => {
    const $ = (id) => document.getElementById(id);
    const cleanupFns = [];

    /* ── STATE ── */
    let selectedType = "Apartment";
    let selectedFurnish = "Unfurnished";
    let uploadedFiles = [];
    let coverIdx = 0;
    let currentStep = 1;
    let selectedRole = "Owner";

    /* ── AUTH ── */
    const setFbPill = (state) => {
      const pill = $("fbPill");
      const txt = $("fbPillText");
      if (!pill) return;
      pill.className = "fb-pill " + state;
      txt.textContent = state.toUpperCase();
    };
    setFbPill("connecting");

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      window._currentUser = user;
      setFbPill("connected");

      const gate = $("authGate");
      const mainForm = $("mainForm");

      if (user) {
        gate.style.display = "none";
        mainForm.style.display = "block";

        const emailEl = $("ownerEmail");
        const nameEl = $("ownerName");
        if (emailEl && !emailEl.value && user.email) emailEl.value = user.email;
        if (nameEl && !nameEl.value && user.displayName) nameEl.value = user.displayName;
      } else {
        gate.style.display = "block";
        mainForm.style.display = "none";
        setFbPill("error");
        $("fbPillText").textContent = "NOT SIGNED IN";
      }
    });

    /* ── STEP NAVIGATION ── */
    function setStep(n) {
      currentStep = n;
      [1, 2, 3].forEach((i) => {
        $(`panel${i}`).classList.toggle("active", i === n);
        const sc = $(`sc${i}`);
        const st = $(`s${i}`);
        if (i < n) {
          st.className = "step done";
          sc.textContent = "✓";
        } else if (i === n) {
          st.className = "step active";
          sc.textContent = String(i);
        } else {
          st.className = "step";
          sc.textContent = String(i);
        }
        if (i < 3) $(`sl${i}`).classList.toggle("done", i < n);
      });
      $("formProgressBar").style.width = ((n - 1) / 2) * 100 + "%";

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function goStep(n) {
      if (n > currentStep) return;
      setStep(n);
    }

    function validateStep1() {
      let ok = true;
      const errs = [];

      const title = $("title");
      const titleF = $("f-title");
      if (!title.value.trim() || title.value.trim().length < 10) {
        title.classList.add("err");
        titleF.classList.add("error");
        ok = false;
        errs.push(title);
      } else {
        title.classList.remove("err");
        titleF.classList.remove("error");
      }

      const price = $("price");
      const priceF = $("f-price");
      if (!price.value || isNaN(price.value) || Number(price.value) < 1000) {
        price.classList.add("err");
        priceF.classList.add("error");
        ok = false;
        if (!errs.length) errs.push(price);
      } else {
        price.classList.remove("err");
        priceF.classList.remove("error");
      }

      const bhk = $("bhk");
      const bhkF = $("f-bhk");
      if (!bhk.value) {
        bhk.classList.add("err");
        bhkF.classList.add("error");
        ok = false;
        if (!errs.length) errs.push(bhk);
      } else {
        bhk.classList.remove("err");
        bhkF.classList.remove("error");
      }

      const city = $("city");
      const cityF = $("f-city");
      if (!city.value) {
        city.classList.add("err");
        cityF.classList.add("error");
        ok = false;
        if (!errs.length) errs.push(city);
      } else {
        city.classList.remove("err");
        cityF.classList.remove("error");
      }

      const loc = $("locality");
      const locF = $("f-locality");
      if (!loc.value.trim()) {
        loc.classList.add("err");
        locF.classList.add("error");
        ok = false;
        if (!errs.length) errs.push(loc);
      } else {
        loc.classList.remove("err");
        locF.classList.remove("error");
      }

      if (!ok) {
        showToast("Please fill in all required fields.", "error");
        errs[0]?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return ok;
    }

    function validateStep2() {
      let ok = true;

      const desc = $("description");
      const descF = $("f-desc");
      /* description is optional — nothing to validate */
      desc.classList.remove("err");
      descF.classList.remove("error");

      const ownerName = $("ownerName");
      const ownerNameF = $("f-ownerName");
      if (!ownerName.value.trim()) {
        ownerName.classList.add("err");
        ownerNameF.classList.add("error");
        ok = false;
      } else {
        ownerName.classList.remove("err");
        ownerNameF.classList.remove("error");
      }

      const ownerPhone = $("ownerPhone");
      const ownerPhoneF = $("f-ownerPhone");
      const digits = ownerPhone.value.replace(/\D/g, "");
      if (!digits || digits.length < 10) {
        ownerPhone.classList.add("err");
        ownerPhoneF.classList.add("error");
        ok = false;
      } else {
        ownerPhone.classList.remove("err");
        ownerPhoneF.classList.remove("error");
      }

      if (!ok) showToast("Please fill in all required fields in this step.", "error");
      return ok;
    }

    function nextStep(from) {
      if (from === 1 && !validateStep1()) return;
      if (from === 2 && !validateStep2()) return;
      if (from === 2) buildSummary();
      setStep(from + 1);
    }

    /* ── UI SELECTORS ── */
    function selectType(el) {
      rootRef.current.querySelectorAll(".type-card").forEach((c) => c.classList.remove("selected"));
      el.classList.add("selected");
      selectedType = el.dataset.type;
    }
    function selectFurnish(el) {
      rootRef.current.querySelectorAll(".furnish-card").forEach((c) => c.classList.remove("selected"));
      el.classList.add("selected");
      selectedFurnish = el.dataset.f;
    }
    function selectRole(el) {
      rootRef.current.querySelectorAll("#roleWrap .chip").forEach((c) => c.classList.remove("selected"));
      el.classList.add("selected");
      selectedRole = el.dataset.role;
      const hint = $("roleHint");
      if (hint) hint.textContent = selectedRole === "Agent" ? "You are listing this on behalf of the owner. Tenants will see it as an agent listing." : "You own this property and are listing it directly.";
    }
    function toggleChip(el) {
      el.classList.toggle("selected");
    }

    function updateS1Progress() {
      let count = 0;
      if ($("title").value.trim().length >= 10) count++;
      if (Number($("price").value) >= 1000) count++;
      if ($("bhk").value) count++;
      if ($("city").value) count++;
      if ($("locality").value.trim()) count++;
      $("s1prog").textContent = count;
    }

    function updateCharCount(id, countId, max) {
      const el = $(id);
      const cc = $(countId);
      if (!el || !cc) return;
      const len = el.value.length;
      cc.textContent = `${len} / ${max}`;
      cc.className = "char-count" + (len > max * 0.88 ? " warn" : "");
    }

    /* Phone field: strip non-numeric characters as the user types */
    const phoneInput = $("ownerPhone");
    const phoneHandler = (e) => {
      e.target.value = e.target.value.replace(/[^0-9+\s]/g, "");
    };
    if (phoneInput) phoneInput.addEventListener("input", phoneHandler);
    cleanupFns.push(() => phoneInput && phoneInput.removeEventListener("input", phoneHandler));

    /* ── IMAGE UPLOAD ── */
    const dropZone = $("dropZone");
    const fileInput = $("imageInput");
    const imgGrid = $("imgGrid");

    const onDropZoneClick = (e) => {
      if (e.target !== fileInput) fileInput.click();
    };
    const onDragOver = (e) => {
      e.preventDefault();
      dropZone.classList.add("drag-over");
    };
    const onDragLeave = () => dropZone.classList.remove("drag-over");
    const onDrop = (e) => {
      e.preventDefault();
      dropZone.classList.remove("drag-over");
      addFiles([...e.dataTransfer.files]);
    };
    const onFileChange = () => {
      addFiles([...fileInput.files]);
      fileInput.value = "";
    };

    if (dropZone) {
      dropZone.addEventListener("click", onDropZoneClick);
      ["dragover", "dragenter"].forEach((ev) => dropZone.addEventListener(ev, onDragOver));
      ["dragleave", "dragend", "drop"].forEach((ev) => dropZone.addEventListener(ev, onDragLeave));
      dropZone.addEventListener("drop", onDrop);
      cleanupFns.push(() => {
        dropZone.removeEventListener("click", onDropZoneClick);
        ["dragover", "dragenter"].forEach((ev) => dropZone.removeEventListener(ev, onDragOver));
        ["dragleave", "dragend", "drop"].forEach((ev) => dropZone.removeEventListener(ev, onDragLeave));
        dropZone.removeEventListener("drop", onDrop);
      });
    }
    if (fileInput) {
      fileInput.addEventListener("change", onFileChange);
      cleanupFns.push(() => fileInput.removeEventListener("change", onFileChange));
    }

    /* Phone photos are often 8-30 MB. We shrink them here (max 2000px, JPEG) so they upload fast and reliably. */
    const UPLOAD_MAX = 9 * 1024 * 1024;
    async function prepareImage(file) {
      const isHeic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name || "");
      try {
        let src = null, w = 0, h = 0;
        if (window.createImageBitmap) {
          try { src = await createImageBitmap(file); w = src.width; h = src.height; } catch (_) { src = null; }
        }
        if (!src) {
          src = await new Promise((resolve, reject) => {
            const img = new Image();
            const u = URL.createObjectURL(file);
            img.onload = () => { URL.revokeObjectURL(u); resolve(img); };
            img.onerror = () => { URL.revokeObjectURL(u); reject(new Error("decode")); };
            img.src = u;
          });
          w = src.naturalWidth; h = src.naturalHeight;
        }
        const scale = Math.min(1, 2000 / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
        if (src.close) src.close();
        const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.82));
        if (!blob) throw new Error("blob");
        if (scale === 1 && file.size <= blob.size && /^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= UPLOAD_MAX) return file;
        return new File([blob], (file.name || "photo").replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
      } catch (_) {
        if (isHeic) return null;
        return file.size <= UPLOAD_MAX ? file : null;
      }
    }

    async function addFiles(newFiles) {
      const RAW_MAX = 40 * 1024 * 1024;
      const isImg = (f) => (f.type && f.type.startsWith("image/")) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || "");
      const wrongType = newFiles.filter((f) => !isImg(f));
      const tooLarge = newFiles.filter((f) => isImg(f) && f.size > RAW_MAX);
      const valid = newFiles.filter((f) => isImg(f) && f.size <= RAW_MAX);

      if (tooLarge.length) showToast(`${tooLarge.length} file(s) skipped — over 40 MB.`, "warn");
      if (wrongType.length) showToast(`${wrongType.length} file(s) skipped — only photos are allowed here.`, "warn");

      const remaining = 20 - uploadedFiles.length;
      if (valid.length > remaining) showToast(`Only ${remaining} more photo(s) allowed (max 20).`, "warn");
      const batch = valid.slice(0, Math.max(0, remaining));
      if (!batch.length) return;

      showToast(`Preparing ${batch.length} photo(s)…`, "info");
      let failed = 0;
      for (const file of batch) {
        if (uploadedFiles.length >= 20) break;
        const out = await prepareImage(file);
        if (!out) { failed++; continue; }
        uploadedFiles.push({ file: out, previewUrl: URL.createObjectURL(out), cloudinaryUrl: null, status: "pending" });
        renderPreviews();
        updatePhotoCount();
      }
      if (failed) showToast(`${failed} photo(s) could not be read (HEIC?). Please choose JPG or PNG photos.`, "warn");
    }

    function renderPreviews() {
      imgGrid.innerHTML = "";
      uploadedFiles.forEach((item, i) => {
        const div = document.createElement("div");
        div.className = "img-thumb" + (i === coverIdx ? " cover-img" : "");
        div.innerHTML = `
          <img src="${item.previewUrl}" alt="Photo ${i + 1}" loading="lazy">
          <div class="img-overlay">
            <div class="img-actions">
              <button class="img-action-btn img-btn-cover" onclick="setCover(${i})" title="Set as cover">⭐</button>
              <button class="img-action-btn img-btn-remove" onclick="removeImg(${i})" title="Remove">✕</button>
            </div>
            <span class="img-badge ${i === coverIdx ? "img-badge-cover" : "img-badge-num"}">${i === coverIdx ? "Cover" : "Photo " + (i + 1)}</span>
          </div>`;
        imgGrid.appendChild(div);
      });
    }

    function setCover(i) {
      const cover = uploadedFiles.splice(i, 1)[0];
      uploadedFiles.unshift(cover);
      coverIdx = 0;
      renderPreviews();
      showToast("Cover photo updated!", "success");
    }
    function removeImg(i) {
      URL.revokeObjectURL(uploadedFiles[i].previewUrl);
      uploadedFiles.splice(i, 1);
      if (coverIdx >= uploadedFiles.length) coverIdx = 0;
      renderPreviews();
      updatePhotoCount();
    }


    /* ── VIDEO UPLOAD (optional, up to MAX_VIDEOS) ── */
    const MAX_VIDEOS = 5;
    const MAX_VIDEO_SIZE = 100 * 1024 * 1024;
    const isVid = (f) => (f.type && f.type.startsWith("video/")) || /\.(mp4|mov|m4v|webm|3gp)$/i.test(f.name || "");
    let uploadedVideos = [];
    const videoDrop = $("videoDropZone");
    const videoInput = $("videoInput");
    const videoGrid = $("videoGrid");

    const onVidDropClick = (e) => { if (e.target !== videoInput) videoInput.click(); };
    const onVidDragOver = (e) => { e.preventDefault(); videoDrop.classList.add("drag-over"); };
    const onVidDragLeave = () => videoDrop.classList.remove("drag-over");
    const onVidDrop = (e) => { e.preventDefault(); videoDrop.classList.remove("drag-over"); addVideos([...e.dataTransfer.files]); };
    const onVidChange = () => { addVideos([...videoInput.files]); videoInput.value = ""; };
    if (videoDrop) {
      videoDrop.addEventListener("click", onVidDropClick);
      ["dragover", "dragenter"].forEach((ev) => videoDrop.addEventListener(ev, onVidDragOver));
      ["dragleave", "dragend", "drop"].forEach((ev) => videoDrop.addEventListener(ev, onVidDragLeave));
      videoDrop.addEventListener("drop", onVidDrop);
      cleanupFns.push(() => {
        videoDrop.removeEventListener("click", onVidDropClick);
        ["dragover", "dragenter"].forEach((ev) => videoDrop.removeEventListener(ev, onVidDragOver));
        ["dragleave", "dragend", "drop"].forEach((ev) => videoDrop.removeEventListener(ev, onVidDragLeave));
        videoDrop.removeEventListener("drop", onVidDrop);
      });
    }
    if (videoInput) {
      videoInput.addEventListener("change", onVidChange);
      cleanupFns.push(() => videoInput.removeEventListener("change", onVidChange));
    }

    function addVideos(newFiles) {
      const tooLarge = newFiles.filter((f) => f.size > MAX_VIDEO_SIZE);
      const wrongType = newFiles.filter((f) => !isVid(f));
      const valid = newFiles.filter((f) => isVid(f) && f.size <= MAX_VIDEO_SIZE);
      if (tooLarge.length) showToast(`${tooLarge.length} video(s) skipped — must be under 100 MB. Try a shorter clip.`, "warn");
      if (wrongType.length) showToast(`${wrongType.length} file(s) skipped — please choose video files only.`, "warn");
      const remaining = MAX_VIDEOS - uploadedVideos.length;
      if (valid.length > remaining) showToast(`Only ${remaining} more video(s) allowed (max ${MAX_VIDEOS}).`, "warn");
      valid.slice(0, remaining).forEach((file) => {
        uploadedVideos.push({ file, previewUrl: URL.createObjectURL(file), url: null, status: "pending" });
      });
      renderVideoPreviews();
    }

    function renderVideoPreviews() {
      videoGrid.innerHTML = "";
      uploadedVideos.forEach((item, i) => {
        const div = document.createElement("div");
        div.className = "img-thumb";
        div.innerHTML = `
          <video src="${item.previewUrl}#t=0.5" preload="metadata" muted playsinline style="width:100%;height:100%;object-fit:cover;display:block;background:#000"></video>
          <div class="img-overlay">
            <div class="img-actions">
              <button class="img-action-btn img-btn-remove" onclick="removeVid(${i})" title="Remove">✕</button>
            </div>
            <span class="img-badge img-badge-num">🎬 Video ${i + 1}</span>
          </div>`;
        videoGrid.appendChild(div);
      });
      const b = $("videoCountBadge");
      if (b) b.textContent = `${uploadedVideos.length} / ${MAX_VIDEOS}`;
    }

    function removeVid(i) {
      URL.revokeObjectURL(uploadedVideos[i].previewUrl);
      uploadedVideos.splice(i, 1);
      renderVideoPreviews();
    }

    /* Videos go up in 8 MB pieces so they survive slow or unstable mobile connections. */
    function uploadSingleVideo(file, idx) {
      const CHUNK = 8 * 1024 * 1024;
      const total = file.size;
      const uid = Date.now() + "-" + Math.random().toString(36).slice(2);

      const sendPart = (start) =>
        new Promise((resolve, reject) => {
          const end = total <= CHUNK ? total : Math.min(start + CHUNK, total);
          const fd = new FormData();
          fd.append("file", total <= CHUNK ? file : file.slice(start, end), file.name || "video.mp4");
          fd.append("upload_preset", UPLOAD_PRESET);
          fd.append("folder", "rentofer/property-videos");
          const xhr = new XMLHttpRequest();
          xhr.open("POST", CLOUDINARY_VIDEO_URL, true);
          if (total > CHUNK) {
            xhr.setRequestHeader("X-Unique-Upload-Id", uid);
            xhr.setRequestHeader("Content-Range", `bytes ${start}-${end - 1}/${total}`);
          }
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const bar = $(`vi-bar-${idx}`);
              const done = total <= CHUNK ? e.loaded : start + e.loaded;
              if (bar) bar.style.width = Math.min(97, Math.round((done / total) * 97)) + "%";
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(e); }
            } else {
              reject(new Error(cloudErr(xhr)));
            }
          };
          xhr.onerror = () => reject(new Error("Network error during video upload"));
          xhr.ontimeout = () => reject(new Error("Video upload timed out"));
          xhr.send(fd);
        });

      const sendWithRetry = async (start) => {
        let lastErr;
        for (let t = 0; t < 3; t++) {
          try { return await sendPart(start); } catch (e) {
            lastErr = e;
            await new Promise((r) => setTimeout(r, 1200 * (t + 1)));
          }
        }
        throw lastErr;
      };

      return (async () => {
        if (total <= CHUNK) {
          const j = await sendWithRetry(0);
          if (!j.secure_url) throw new Error("No video URL returned");
          return j.secure_url;
        }
        let last = null;
        for (let start = 0; start < total; start += CHUNK) last = await sendWithRetry(start);
        if (!last || !last.secure_url) throw new Error("No video URL returned");
        return last.secure_url;
      })();
    }

    async function uploadAllVideos() {
      const listEl = $("videoUploadList");
      listEl.innerHTML = "";
      const urls = [];
      for (let i = 0; i < uploadedVideos.length; i++) {
        const item = uploadedVideos[i];
        const row = document.createElement("div");
        row.className = "upload-item";
        row.innerHTML = `
          <span class="ui-icon">🎬</span>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px">
              <span class="ui-name">${item.file.name}</span>
              <span class="ui-size">${(item.file.size / 1048576).toFixed(1)} MB</span>
              <span class="ui-status" id="vi-st-${i}" style="color:var(--t3)">Uploading…</span>
            </div>
            <div class="ui-prog-wrap"><div class="ui-prog-bar" id="vi-bar-${i}"></div></div>
          </div>`;
        listEl.appendChild(row);
        try {
          const url = await uploadSingleVideo(item.file, i);
          urls.push(url);
          item.url = url;
          item.status = "done";
          const bar = $(`vi-bar-${i}`), st = $(`vi-st-${i}`);
          if (bar) bar.style.width = "100%";
          if (st) { st.textContent = "✓ Done"; st.style.color = "var(--emerald)"; }
          row.classList.add("done");
        } catch (err) {
          item.status = "error";
          const st = $(`vi-st-${i}`);
          if (st) { st.textContent = "✗ Failed"; st.style.color = "var(--rose)"; }
          row.classList.add("error");
          window._lastUploadErr = err && err.message;
          console.error(`Video upload failed for ${item.file.name}:`, err);
        }
      }
      return urls;
    }

    function updatePhotoCount() {
      const b = $("photoCountBadge");
      if (b) b.textContent = `${uploadedFiles.length} / 20`;
    }

    function uploadSingleImage(file, idx) {
      return new Promise((resolve, reject) => {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("upload_preset", UPLOAD_PRESET);
        fd.append("cloud_name", CLOUD_NAME);
        fd.append("folder", "smartrent/properties");
        const xhr = new XMLHttpRequest();
        xhr.open("POST", CLOUDINARY_URL, true);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 92);
            const bar = $(`ui-bar-${idx}`);
            if (bar) bar.style.width = pct + "%";
          }
        };
        xhr.onload = () => {
          if (xhr.status === 200) {
            const data = JSON.parse(xhr.responseText);
            resolve(data.secure_url.replace("/upload/", "/upload/f_auto,q_auto:good/"));
          } else {
            reject(new Error(cloudErr(xhr)));
          }
        };
        xhr.onerror = () => reject(new Error("Network error during Cloudinary upload"));
        xhr.send(fd);
      });
    }

    async function uploadAllToCloudinary() {
      const listEl = $("uploadItemsList");
      listEl.innerHTML = "";
      const urls = [];

      for (let i = 0; i < uploadedFiles.length; i++) {
        const item = uploadedFiles[i];
        const fname = item.file.name;
        const fsize = (item.file.size / 1024).toFixed(0) + " KB";

        const row = document.createElement("div");
        row.className = "upload-item";
        row.id = `ui-row-${i}`;
        row.innerHTML = `
          <span class="ui-icon">🖼️</span>
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px">
              <span class="ui-name">${fname}</span>
              <span class="ui-size">${fsize}</span>
              <span class="ui-status" id="ui-st-${i}" style="color:var(--t3)">Uploading…</span>
            </div>
            <div class="ui-prog-wrap"><div class="ui-prog-bar" id="ui-bar-${i}"></div></div>
          </div>`;
        listEl.appendChild(row);

        try {
          const url = await uploadSingleImage(item.file, i);
          urls.push(url);
          uploadedFiles[i].cloudinaryUrl = url;
          uploadedFiles[i].status = "done";
          const bar = $(`ui-bar-${i}`);
          const st = $(`ui-st-${i}`);
          if (bar) bar.style.width = "100%";
          if (st) {
            st.textContent = "✓ Done";
            st.style.color = "var(--emerald)";
          }
          row.classList.add("done");
        } catch (err) {
          uploadedFiles[i].status = "error";
          const st = $(`ui-st-${i}`);
          if (st) {
            st.textContent = "✗ Failed";
            st.style.color = "var(--rose)";
          }
          row.classList.add("error");
          window._lastUploadErr = err && err.message;
          console.error(`Upload failed for ${fname}:`, err);
        }
      }
      return urls.filter(Boolean);
    }

    /* ── SUMMARY ── */
    function buildSummary() {
      const gv = (id) => $(id)?.value?.trim() || "";
      const amenities = [...rootRef.current.querySelectorAll("#amenitiesWrap .chip.selected")].map((c) => c.textContent.trim());
      const tenants = [...rootRef.current.querySelectorAll("#tenantWrap .chip.selected")].map((c) => c.textContent.trim());
      const price = Number(gv("price")),
        deposit = Number(gv("deposit"));

      const rows = [
        ["TYPE", selectedType],
        ["TITLE", gv("title")],
        ["RENT", `₹${price.toLocaleString("en-IN")} / month`],
        ["DEPOSIT", deposit ? `₹${deposit.toLocaleString("en-IN")}` : "Not specified"],
        ["CONFIG", gv("bhk") || "—"],
        ["CITY", gv("city")],
        ["LOCALITY", gv("locality")],
        ["AREA", gv("area") ? gv("area") + " sq.ft" : "—"],
        ["FLOOR", gv("floor") || "—"],
        ["FACING", gv("facing") || "—"],
        ["AGE", gv("propAge") || "—"],
        ["FURNISHING", selectedFurnish],
        ["AVAILABLE", gv("availableFrom") || "Immediately"],
        ["AMENITIES", amenities.length ? amenities.slice(0, 7).join(", ") + (amenities.length > 7 ? ` +${amenities.length - 7} more` : "") : "None selected"],
        ["TENANTS", tenants.length ? tenants.join(", ") : "Anyone"],
        ["SMOKING", gv("smoking") || "—"],
        ["GUESTS", gv("guests") || "—"],
        ["MAINTENANCE", gv("maintenance") || "—"],
        ["POSTED AS", selectedRole],
        ["OWNER", gv("ownerName")],
        ["PHONE", gv("ownerPhone")],
        ["PHOTOS", `${uploadedFiles.length} selected (uploaded on submit)`],
        ["VIDEOS", uploadedVideos.length ? `${uploadedVideos.length} selected (uploaded on submit)` : "None"],
      ];

      let html = rows.map(([k, v]) => `<div class="summary-row"><span class="summary-key">${k}</span><span class="summary-val${k === "RENT" ? " price" : ""}">${v}</span></div>`).join("");

      if (uploadedFiles.length > 0) {
        html += `<div class="summary-row" style="align-items:flex-start"><span class="summary-key">PHOTOS</span><div class="summary-imgs">`;
        uploadedFiles.slice(0, 6).forEach((item, i) => {
          html += `<img src="${item.previewUrl}" class="summary-img" alt="Photo ${i + 1}">`;
        });
        if (uploadedFiles.length > 6)
          html += `<div style="width:46px;height:46px;border-radius:9px;background:var(--bg4);border:1px solid var(--line2);display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--t3)">+${uploadedFiles.length - 6}</div>`;
        html += `</div></div>`;
      }
      $("summaryCard").innerHTML = html;
    }

    /* ── SUBMIT ── */
    async function submitProperty() {
      const user = window._currentUser;
      if (!user) {
        showToast("You must be signed in to post a property.", "error");
        return;
      }

      if (uploadedFiles.length < 1) {
        showToast("Please upload at least 1 photo before submitting.", "error");
        return;
      }

      const btn = $("submitBtn");
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = "⏳ Uploading photos…";
      }

      showToast(`Uploading ${uploadedFiles.length} photo(s) to Cloudinary…`, "info");

      try {
        const imageUrls = await uploadAllToCloudinary();
        if (imageUrls.length === 0) throw new Error("All photo uploads failed" + (window._lastUploadErr ? " (" + window._lastUploadErr + ")" : "") + ". Please check your connection and try again.");
        if (imageUrls.length < uploadedFiles.length) showToast(`${uploadedFiles.length - imageUrls.length} photo(s) failed — continuing with ${imageUrls.length}.`, "warn");

        let videoUrls = [];
        if (uploadedVideos.length) {
          if (btn) btn.innerHTML = "⏳ Uploading videos…";
          showToast(`Uploading ${uploadedVideos.length} video(s)… this can take a minute.`, "info");
          videoUrls = await uploadAllVideos();
          if (videoUrls.length < uploadedVideos.length) showToast(`${uploadedVideos.length - videoUrls.length} video(s) failed${window._lastUploadErr ? " (" + window._lastUploadErr + ")" : ""} — continuing without them.`, "warn");
        }

        if (btn) btn.innerHTML = "⏳ Saving listing…";
        showToast("Photos uploaded! Saving to database…", "success");

        const gv = (id) => $(id)?.value?.trim() || "";
        const amenities = [...rootRef.current.querySelectorAll("#amenitiesWrap .chip.selected")].map((c) => c.textContent.trim());
        const tenants = [...rootRef.current.querySelectorAll("#tenantWrap .chip.selected")].map((c) => c.textContent.trim());

        const docRef = await addDoc(collection(db, "properties"), {
          ownerUid: user.uid,
          owner: {
            uid: user.uid,
            name: gv("ownerName"),
            phone: gv("ownerPhone"),
            whatsapp: gv("ownerWA") || gv("ownerPhone"),
            email: gv("ownerEmail") || user.email || "",
            role: selectedRole,
          },
          postedAs: selectedRole,
          type: selectedType,
          title: gv("title"),
          price: Number(gv("price")),
          bhk: gv("bhk"),
          city: gv("city"),
          locality: gv("locality"),
          fullAddress: gv("fullAddress"),
          area: gv("area") ? Number(gv("area")) : null,
          floor: gv("floor") || null,
          totalFloors: gv("totalFloors") ? Number(gv("totalFloors")) : null,
          facing: gv("facing") || null,
          propAge: gv("propAge") || null,
          deposit: gv("deposit") ? Number(gv("deposit")) : null,
          availableFrom: gv("availableFrom") || null,
          maintenance: gv("maintenance") || null,
          furnishing: selectedFurnish,
          description: gv("description"),
          amenities,
          preferredTenants: tenants,
          cooking: gv("cooking") || null,
          nonveg: gv("nonveg") || null,
          smoking: gv("smoking") || null,
          drinking: gv("drinking") || null,
          guests: gv("guests") || null,
          images: imageUrls,
          coverImage: imageUrls[0] || null,
          imageCount: imageUrls.length,
          videos: videoUrls,
          videoCount: videoUrls.length,
          approved: false,
          status: "pending",
          views: 0,
          enquiries: 0,
          savedCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        showSuccess(docRef.id, imageUrls);
      } catch (err) {
        console.error("Submission error:", err);
        showToast("Error: " + (err.message || "Unknown error"), "error");
        const btn2 = $("submitBtn");
        if (btn2) {
          btn2.disabled = false;
          btn2.innerHTML = "🚀 Upload &amp; Submit for Review";
        }
      }
    }

    function showSuccess(docId, imageUrls) {
      $("stepper").style.display = "none";
      $("formProgressBar").parentElement.style.display = "none";
      rootRef.current.querySelectorAll(".step-panel").forEach((p) => (p.style.display = "none"));

      const ss = $("successScreen");
      ss.style.display = "block";
      $("successDocId").textContent = "Property ID: " + docId;

      const imgRow = $("successImageRow");
      imageUrls.slice(0, 5).forEach((url, i) => {
        const img = new Image();
        img.src = url;
        img.className = "success-img";
        img.alt = "Photo " + (i + 1);
        imgRow.appendChild(img);
      });

      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast("🎉 Property submitted! Pending review.", "success");
    }

    /* ── TOAST ── */
    function showToast(msg, type = "info") {
      const t = $("toast");
      if (!t) return;
      $("toastMsg").textContent = msg;
      t.className = `toast ${type} show`;
      clearTimeout(window._toastTimer);
      window._toastTimer = setTimeout(() => t.classList.remove("show"), 4800);
    }
    function dismissToast() {
      const t = $("toast");
      if (t) t.classList.remove("show");
    }

    /* ── NAVBAR SCROLL EFFECT ── */
    const onScroll = () => {
      const tb = $("topbar");
      if (tb) tb.classList.toggle("solid", window.scrollY > 30);
    };
    window.addEventListener("scroll", onScroll);
    cleanupFns.push(() => window.removeEventListener("scroll", onScroll));

    /* ── EXPOSE HANDLERS GLOBALLY (needed for the onclick="..." attributes above and for dynamically-injected buttons) ── */
    window.dismissToast = dismissToast;
    window.selectType = selectType;
    window.selectFurnish = selectFurnish;
    window.toggleChip = toggleChip;
    window.selectRole = selectRole;
    window.updateCharCount = updateCharCount;
    window.updateS1Progress = updateS1Progress;
    window.goStep = goStep;
    window.nextStep = nextStep;
    window.setCover = setCover;
    window.removeImg = removeImg;
    window.removeVid = removeVid;
    window.submitProperty = submitProperty;
    window.showToast = showToast;

    return () => {
      unsubAuth();
      cleanupFns.forEach((fn) => fn());
      delete window.dismissToast;
      delete window.selectType;
      delete window.selectFurnish;
      delete window.toggleChip;
      delete window.selectRole;
      delete window.updateCharCount;
      delete window.updateS1Progress;
      delete window.goStep;
      delete window.nextStep;
      delete window.setCover;
      delete window.removeImg;
      delete window.removeVid;
      delete window.submitProperty;
      delete window.showToast;
    };
  }, []);

  return <div className="post-property-page" ref={rootRef} dangerouslySetInnerHTML={{ __html: BODY_HTML }} />;
}
