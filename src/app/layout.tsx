import type { Metadata } from "next";
import { OG_IMAGE_ALT, OG_IMAGE_PATH, SITE_NAME, SITE_URL } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description:
    "Signal-first tracker for official AI & Compute releases, SDK updates, and Gemini-evaluated industry signals.",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: "Pulse — Real-time AI & Compute Release Tracker",
    description:
      "Signal-first tracker for official AI & Compute releases, SDK updates, and Gemini-evaluated industry signals.",
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: OG_IMAGE_ALT,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pulse — Real-time AI & Compute Release Tracker",
    description:
      "Signal-first tracker for official AI & Compute releases, SDK updates, and Gemini-evaluated industry signals.",
    images: [OG_IMAGE_PATH],
  },
  icons: {
    icon: [
      { url: "/pulse.svg?v=6", type: "image/svg+xml", sizes: "any" },
      {
        url: "/favicon-light.png?v=6",
        media: "(prefers-color-scheme: light)",
        type: "image/png",
        sizes: "192x192",
      },
      {
        url: "/favicon-dark.png?v=6",
        media: "(prefers-color-scheme: dark)",
        type: "image/png",
        sizes: "192x192",
      },
      { url: "/favicon.ico?v=6", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=6", sizes: "180x180", type: "image/png" }],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("intelligence-update:theme");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute("content",d?"#202124":"#f5f5f7");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#f5f5f7" />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Pulse · AI RSS Feed"
          href="/ai/rss.xml"
        />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Pulse · Compute RSS Feed"
          href="/compute/rss.xml"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="matte-canvas min-h-screen text-neutral-900 antialiased selection:bg-indigo-500/20 selection:text-indigo-900 dark:text-neutral-100 dark:selection:bg-indigo-400/25 dark:selection:text-indigo-100">
        {children}
      </body>
    </html>
  );
}
