import { cn } from "@/lib/cn";

export type ProductKind = "blender" | "mirror" | "mount" | "kitchen";

/** Simple illustrated product thumbnails: flat brand-coloured shapes, no photos. */
export function ProductArt({ kind, className }: { kind: ProductKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      {kind === "blender" && (
        <g>
          <rect x="22" y="10" width="20" height="5" rx="2.5" fill="var(--navy)" />
          <path
            d="M20 16 H44 L40.5 44 H23.5 Z"
            fill="#ffffff"
            stroke="var(--primary)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M22.4 30 H41.6 L40.5 44 H23.5 Z" fill="var(--accent)" opacity="0.85" />
          <path
            d="M25 19 L24 38"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.9"
          />
          <rect x="18" y="44" width="28" height="12" rx="4" fill="var(--navy)" />
          <circle cx="32" cy="50" r="2.4" fill="var(--accent)" />
        </g>
      )}
      {kind === "mirror" && (
        <g>
          <circle cx="32" cy="26" r="16" fill="#ffffff" stroke="var(--primary)" strokeWidth="2.4" />
          <circle cx="32" cy="26" r="11.5" fill="var(--light)" />
          <path
            d="M26 21 Q29 17 34 18"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            const cx = Math.round((32 + Math.cos(a) * 14) * 100) / 100;
            const cy = Math.round((26 + Math.sin(a) * 14) * 100) / 100;
            return <circle key={i} cx={cx} cy={cy} r="1.3" fill="var(--accent)" />;
          })}
          <rect x="30" y="42" width="4" height="8" rx="2" fill="var(--navy)" />
          <rect x="21" y="50" width="22" height="5" rx="2.5" fill="var(--navy)" />
        </g>
      )}
      {kind === "mount" && (
        <g>
          <rect x="21" y="9" width="22" height="38" rx="5" fill="var(--navy)" />
          <rect x="24" y="13" width="16" height="28" rx="2.5" fill="var(--accent)" opacity="0.9" />
          <rect x="15" y="24" width="6" height="12" rx="3" fill="var(--primary)" />
          <rect x="43" y="24" width="6" height="12" rx="3" fill="var(--primary)" />
          <rect x="29" y="47" width="6" height="7" fill="var(--primary)" />
          <circle cx="32" cy="56" r="5" fill="var(--navy)" />
        </g>
      )}
      {kind === "kitchen" && (
        <g>
          <rect x="15" y="9" width="9" height="20" rx="4.5" fill="var(--accent)" />
          <rect x="18" y="28" width="3" height="27" rx="1.5" fill="var(--navy)" />
          <ellipse cx="32" cy="16" rx="5" ry="7" fill="var(--primary)" />
          <rect x="30.5" y="22" width="3" height="33" rx="1.5" fill="var(--navy)" />
          <path d="M40 9 h9 v12 a4.5 4.5 0 0 1 -9 0 Z" fill="var(--accent)" opacity="0.8" />
          <rect x="43" y="25" width="3" height="30" rx="1.5" fill="var(--navy)" />
        </g>
      )}
    </svg>
  );
}
