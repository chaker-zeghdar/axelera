import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { getLanding } from "@/content/landing";
import { defaultLocale } from "@/lib/i18n";

const copy = getLanding(defaultLocale);

export const alt = copy.meta.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TAGLINE = copy.meta.tagline;
const WORDMARK = "AXELERA";

// The AXELERA mark, dark variant (white + accent), same geometry as components/brand/Logo.tsx.
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 118 100"><defs><mask id="c" maskUnits="userSpaceOnUse"><rect x="-10" y="-10" width="140" height="120" fill="#fff"/><path d="M46 90 L74 14 L102 90" stroke="#000" stroke-width="19" fill="none" stroke-linecap="round" stroke-linejoin="round"/></mask></defs><path d="M16 90 L44 14 L72 90" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round" mask="url(#c)"/><path d="M46 90 L74 14 L102 90" stroke="#5BB4F5" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const MARK_SRC = `data:image/svg+xml;base64,${Buffer.from(MARK).toString("base64")}`;

/**
 * Comfortaa Bold, subset to the glyphs we draw. Fetched at build time like next/font does;
 * if the network is unavailable the image falls back to the default font.
 */
async function loadComfortaa(): Promise<ArrayBuffer | null> {
  "use cache";
  cacheLife("max");
  try {
    const text = encodeURIComponent(TAGLINE + WORDMARK);
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Comfortaa:wght@700&text=${text}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    return await (await fetch(url)).arrayBuffer();
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const font = await loadComfortaa();

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        background:
          "radial-gradient(circle at 78% 18%, rgba(91,180,245,0.35), transparent 45%), linear-gradient(135deg, #087FD1 0%, #063C9B 45%, #101B73 100%)",
        fontFamily: font ? "Comfortaa" : undefined,
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img */}
        <img src={MARK_SRC} width={153} height={130} alt="" />
        <div style={{ display: "flex", fontSize: 112, fontWeight: 700, letterSpacing: 10 }}>
          <span>A</span>
          <span style={{ color: "#5BB4F5" }}>X</span>
          <span>ELERA</span>
        </div>
      </div>
      <div style={{ fontSize: 52, fontWeight: 700, color: "rgba(255,255,255,0.88)" }}>
        {TAGLINE}
      </div>
    </div>,
    {
      ...size,
      fonts: font ? [{ name: "Comfortaa", data: font, weight: 700, style: "normal" }] : undefined,
    },
  );
}
