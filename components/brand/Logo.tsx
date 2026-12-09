import { useId } from "react";
import { cn } from "@/lib/cn";

export type LogoVariant = "light" | "dark" | "mono";

interface LogoProps {
  /** light: navy + primary · dark: white + accent · mono: one colour (currentColor). */
  variant?: LogoVariant;
  /** Show the "AXELERA" wordmark next to the mark. */
  wordmark?: boolean;
  /** Mark height in px. The wordmark scales with it. */
  size?: number;
  className?: string;
}

const palette: Record<LogoVariant, { back: string; front: string; text: string; x: string }> = {
  light: { back: "var(--navy)", front: "var(--primary)", text: "var(--navy)", x: "var(--primary)" },
  dark: { back: "#ffffff", front: "var(--accent)", text: "#ffffff", x: "var(--accent)" },
  mono: { back: "currentColor", front: "currentColor", text: "currentColor", x: "currentColor" },
};

/** The AXELERA mark: two rounded A strokes, the second pushed forward to form an X. */
export function LogoMark({
  variant = "light",
  size = 28,
  className,
  title,
}: {
  variant?: LogoVariant;
  size?: number;
  className?: string;
  title?: string;
}) {
  const maskId = `axl-cut-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const colors = palette[variant];
  const width = (size * 118) / 100;

  return (
    <svg
      viewBox="0 0 118 100"
      width={width}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse">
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
      <path
        d="M16 90 L44 14 L72 90"
        stroke={colors.back}
        strokeWidth="13"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        mask={`url(#${maskId})`}
      />
      <path
        d="M46 90 L74 14 L102 90"
        stroke={colors.front}
        strokeWidth="13"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Horizontal logo: mark + "AXELERA" wordmark with the X in brand blue. */
export function Logo({ variant = "light", wordmark = true, size = 28, className }: LogoProps) {
  const colors = palette[variant];

  if (!wordmark) {
    return <LogoMark variant={variant} size={size} className={className} title="AXELERA" />;
  }

  return (
    <span className={cn("inline-flex items-center", className)} style={{ gap: size * 0.4 }}>
      <LogoMark variant={variant} size={size} />
      <span className="sr-only">AXELERA</span>
      <span
        aria-hidden="true"
        className="font-bold leading-none"
        style={{ fontSize: size * 0.78, letterSpacing: "0.09em", color: colors.text }}
      >
        A<span style={{ color: colors.x }}>X</span>ELERA
      </span>
    </span>
  );
}
