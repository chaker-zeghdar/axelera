import { useId } from "react";
import { cn } from "@/lib/cn";

type ParcelTone = "blue" | "white";

interface ParcelBoxProps {
  tone?: ParcelTone;
  className?: string;
}

const faces: Record<
  ParcelTone,
  {
    top: [string, string];
    left: [string, string];
    right: [string, string];
    mark: string;
    markBack: string;
  }
> = {
  blue: {
    top: ["#7cc4f7", "#087fd1"],
    left: ["#087fd1", "#063c9b"],
    right: ["#063c9b", "#101b73"],
    mark: "#5bb4f5",
    markBack: "#ffffff",
  },
  white: {
    top: ["#ffffff", "#eaf4ff"],
    left: ["#f7f9fc", "#cfe3f7"],
    right: ["#e3effb", "#b4d3f0"],
    mark: "#087fd1",
    markBack: "#101b73",
  },
};

/**
 * A glossy isometric parcel carrying the AXELERA mark — our take on the
 * floating 3D objects. Pure SVG gradients, no 3D library.
 */
export function ParcelBox({ tone = "blue", className }: ParcelBoxProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const c = faces[tone];
  const id = (name: string) => `${name}-${uid}`;

  // Isometric cube in a 120×132 box. Right-face basis maps the unit square onto the face.
  const rightFace = "matrix(48,-24,0,52,60,58)";

  return (
    <svg
      viewBox="0 0 120 132"
      aria-hidden="true"
      focusable="false"
      className={cn("overflow-visible", className)}
    >
      <defs>
        <linearGradient id={id("top")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.top[0]} />
          <stop offset="1" stopColor={c.top[1]} />
        </linearGradient>
        <linearGradient id={id("left")} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={c.left[0]} />
          <stop offset="1" stopColor={c.left[1]} />
        </linearGradient>
        <linearGradient id={id("right")} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={c.right[0]} />
          <stop offset="1" stopColor={c.right[1]} />
        </linearGradient>
        <radialGradient id={id("shine")} cx="0.35" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("shadow")} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#101b73" stopOpacity="0.28" />
          <stop offset="1" stopColor="#101b73" stopOpacity="0" />
        </radialGradient>
        <mask id={id("cut")} maskUnits="userSpaceOnUse">
          <rect x="-10" y="-10" width="140" height="120" fill="#fff" />
          <path
            d="M46 90 L74 14 L102 90"
            stroke="#000"
            strokeWidth="19"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Soft contact shadow */}
      <ellipse cx="60" cy="122" rx="46" ry="8" fill={`url(#${id("shadow")})`} />

      <g strokeLinejoin="round" strokeWidth="7">
        <path
          d="M12 34 L60 58 L60 110 L12 86 Z"
          fill={`url(#${id("left")})`}
          stroke={`url(#${id("left")})`}
        />
        <path
          d="M60 58 L108 34 L108 86 L60 110 Z"
          fill={`url(#${id("right")})`}
          stroke={`url(#${id("right")})`}
        />
        <path
          d="M60 10 L108 34 L60 58 L12 34 Z"
          fill={`url(#${id("top")})`}
          stroke={`url(#${id("top")})`}
        />
      </g>

      {/* Tape across the lid */}
      <path
        d="M36 22 L84 46"
        stroke="#ffffff"
        strokeOpacity={tone === "blue" ? 0.28 : 0.9}
        strokeWidth="7"
        strokeLinecap="round"
      />

      {/* Gloss */}
      <path d="M60 10 L108 34 L60 58 L12 34 Z" fill={`url(#${id("shine")})`} opacity="0.7" />
      <path
        d="M14 33 L60 10 L106 33"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.75"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path d="M60 60 L60 108" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" />

      {/* Brand mark printed on the right face */}
      <g transform={`${rightFace} translate(0.27 0.26) scale(${0.46 / 118} ${0.5 / 100})`}>
        <path
          d="M16 90 L44 14 L72 90"
          stroke={c.markBack}
          strokeWidth="13"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          mask={`url(#${id("cut")})`}
        />
        <path
          d="M46 90 L74 14 L102 90"
          stroke={c.mark}
          strokeWidth="13"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
