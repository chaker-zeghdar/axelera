import type { Metadata, Viewport } from "next";
import { Comfortaa, IBM_Plex_Sans_Arabic } from "next/font/google";
import type { ReactNode } from "react";
import { getLanding } from "@/content/landing";
import { defaultLocale, getDirection } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const comfortaa = Comfortaa({
  variable: "--font-comfortaa",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

// Comfortaa has no Arabic glyphs: Plex Sans Arabic is the fallback in the font stack.
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  display: "swap",
  preload: false,
});

const locale = defaultLocale;
const copy = getLanding(locale);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: copy.meta.title,
  description: copy.meta.description,
  applicationName: "AXELERA",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "AXELERA",
    title: copy.meta.title,
    description: copy.meta.description,
    locale: "en",
  },
  twitter: {
    card: "summary_large_image",
    title: copy.meta.title,
    description: copy.meta.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#087FD1",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The dashboard switches `lang`/`dir` on the client (Arabic = RTL), so React must not
    // treat those two attributes as a hydration mismatch.
    <html
      lang={locale}
      dir={getDirection(locale)}
      className={`${comfortaa.variable} ${plexArabic.variable}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
