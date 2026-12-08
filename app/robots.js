// Tells Google what to read and what to skip.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://rentofer.com").replace(/\/$/, "");

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/owner-dashboard", "/login", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
