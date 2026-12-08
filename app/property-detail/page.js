import PropertyDetailClient from "./PropertyDetailClient";

/* Server part of the page: it only prepares the title, description and photo that
   WhatsApp, Facebook and Google show when this link is shared. The page itself
   (gallery, contact buttons …) is PropertyDetailClient.js. */

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://rentofer.com").replace(/\/$/, "");

function val(v) {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(val);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, val(x)]));
  return null;
}

async function loadListing(id, commercial) {
  if (!PROJECT_ID || !id || !/^[A-Za-z0-9_-]{6,60}$/.test(id)) return null;
  const col = commercial ? "commercialProperties" : "properties";
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/${col}/${id}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const doc = await res.json();
    const f = Object.fromEntries(Object.entries(doc.fields || {}).map(([k, v]) => [k, val(v)]));
    return f;
  } catch {
    return null;
  }
}

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = typeof sp.id === "string" ? sp.id : "";
  const commercial = String(sp.type || "").toLowerCase() === "commercial";
  const d = await loadListing(id, commercial);

  if (!d || d.approved !== true) {
    return { title: "Property Details — Rentofer", robots: { index: false, follow: false } };
  }

  const title = d.title || d.name || "Property for rent";
  const place = [d.locality || d.area, d.city].filter(Boolean).join(", ");
  const price = Number(d.price) ? `₹${Number(d.price).toLocaleString("en-IN")}/month` : "";
  const head = [title, place].filter(Boolean).join(" — ");
  const desc = [price, d.bhk, d.furnishing, place && `in ${place}`].filter(Boolean).join(" · ") + ". Contact the owner or agent directly on Rentofer. Zero brokerage.";
  const img = d.coverImage || d.coverPhoto || (Array.isArray(d.images) && d.images[0]) || (Array.isArray(d.photos) && d.photos[0]) || null;
  const url = `${SITE_URL}/property-detail?id=${id}${commercial ? "&type=commercial" : ""}`;

  return {
    title: `${head} | Rentofer`,
    description: desc.slice(0, 300),
    alternates: { canonical: url },
    openGraph: { title: head, description: desc.slice(0, 200), url, siteName: "Rentofer", type: "website", images: img ? [{ url: img }] : undefined },
    twitter: { card: img ? "summary_large_image" : "summary", title: head, description: desc.slice(0, 200), images: img ? [img] : undefined },
  };
}

export default async function Page({ searchParams }) {
  const sp = (await searchParams) || {};
  const id = typeof sp.id === "string" ? sp.id : "";
  const commercial = String(sp.type || "").toLowerCase() === "commercial";
  const d = await loadListing(id, commercial);

  let jsonLd = null;
  if (d && d.approved === true) {
    const img = d.coverImage || d.coverPhoto || (Array.isArray(d.images) && d.images[0]) || (Array.isArray(d.photos) && d.photos[0]) || undefined;
    jsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: d.title || d.name || "Property for rent",
      description: [d.bhk, d.furnishing, d.type].filter(Boolean).join(" · ") + " for rent on Rentofer",
      image: img ? [img] : undefined,
      url: `${SITE_URL}/property-detail?id=${id}${commercial ? "&type=commercial" : ""}`,
      offers: Number(d.price)
        ? { "@type": "Offer", price: Number(d.price), priceCurrency: "INR", availability: "https://schema.org/InStock" }
        : undefined,
      areaServed: [d.locality || d.area, d.city].filter(Boolean).join(", ") || undefined,
    };
  }

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <PropertyDetailClient />
    </>
  );
}
