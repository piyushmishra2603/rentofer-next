import "./globals.css";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://rentofer.com").replace(/\/$/, "");

const TITLE = "Rentofer — Rent Flats, Houses, PGs & Commercial Spaces | Zero Brokerage";
const DESCRIPTION =
  "Find homes, PGs, villas and commercial spaces for rent across India. Reviewed listings, direct contact with owners and agents on WhatsApp or phone, and zero brokerage. Free to search and free to list.";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Rentofer",
  keywords: ["rent", "flats for rent", "house for rent", "PG", "villa for rent", "commercial space for rent", "zero brokerage", "India"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Rentofer",
    url: SITE_URL,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Rentofer",
      url: SITE_URL,
    },
    {
      "@type": "WebSite",
      name: "Rentofer",
      url: SITE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/properties?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
