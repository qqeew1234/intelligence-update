import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://pulse.yunyun.page"),
  title: "Pulse — Official AI & Compute Releases & Signals",
  description:
    "Signal-first tracker for official AI & Compute releases, SDK updates, and Gemini-evaluated industry signals.",
  icons: {
    icon: [
      {
        url: "/favicon-light.png?v=5",
        media: "(prefers-color-scheme: light)",
        type: "image/png",
        sizes: "192x192",
      },
      {
        url: "/favicon-dark.png?v=5",
        media: "(prefers-color-scheme: dark)",
        type: "image/png",
        sizes: "192x192",
      },
      { url: "/favicon.ico?v=5", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=5", sizes: "180x180", type: "image/png" }],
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
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="matte-canvas min-h-screen text-neutral-900 antialiased selection:bg-indigo-500/20 selection:text-indigo-900 dark:text-neutral-100 dark:selection:bg-indigo-400/25 dark:selection:text-indigo-100">
        {children}
      </body>
    </html>
  );
}
