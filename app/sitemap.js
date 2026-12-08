// Creates https://rentofer.com/sitemap.xml automatically, including every approved listing.

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://rentofer.com").replace(/\/$/, "");

export const revalidate = 3600; // refresh once an hour

async function approvedListings(collectionId) {
  if (!PROJECT_ID) return [];
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId }],
            where: { fieldFilter: { field: { fieldPath: "approved" }, op: "EQUAL", value: { booleanValue: true } } },
            select: { fields: [{ fieldPath: "status" }] },
            limit: 1000,
          },
        }),
        next: { revalidate: 3600 },
      }
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return rows
      .filter((r) => r.document)
      .map((r) => {
        const status = String(r.document.fields?.status?.stringValue || "").toLowerCase();
        if (status === "rented" || status === "leased") return null;
        return { id: r.document.name.split("/").pop(), updated: r.document.updateTime };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

export default async function sitemap() {
  const now = new Date();
  const pages = [
    { path: "", priority: 1, freq: "daily" },
    { path: "/properties", priority: 0.9, freq: "daily" },
    { path: "/commercial", priority: 0.9, freq: "daily" },
    { path: "/tenant-guide", priority: 0.6, freq: "monthly" },
    { path: "/owner-guide", priority: 0.6, freq: "monthly" },
    { path: "/post-property", priority: 0.5, freq: "monthly" },
    { path: "/post-commercial", priority: 0.5, freq: "monthly" },
    { path: "/privacy", priority: 0.2, freq: "yearly" },
    { path: "/terms", priority: 0.2, freq: "yearly" },
  ].map((p) => ({ url: SITE_URL + p.path, lastModified: now, changeFrequency: p.freq, priority: p.priority }));

  const [homes, commercial] = await Promise.all([
    approvedListings("properties"),
    approvedListings("commercialProperties"),
  ]);

  return [
    ...pages,
    ...homes.map((h) => ({
      url: `${SITE_URL}/property-detail?id=${h.id}`,
      lastModified: h.updated ? new Date(h.updated) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    })),
    ...commercial.map((h) => ({
      url: `${SITE_URL}/commercial-detail?id=${h.id}`,
      lastModified: h.updated ? new Date(h.updated) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    })),
  ];
}
