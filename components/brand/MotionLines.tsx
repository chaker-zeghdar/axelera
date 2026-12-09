import { cn } from "@/lib/cn";

interface MotionLinesProps {
  /** Number of parallel strokes. */
  count?: number;
  className?: string;
  /** Stroke colour; defaults to translucent white for blue grounds. */
  color?: string;
  opacity?: number;
}

/** Brand motion lines: parallel strokes leaning forward, echoing the mark. */
export function MotionLines({
  count = 7,
  className,
  color = "#ffffff",
  opacity = 0.16,
}: MotionLinesProps) {
  const gap = 26;
  const width = 220 + gap * (count - 1);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} 600`}
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none", className)}
    >
      {Array.from({ length: count }, (_, i) => (
        <line
          key={i}
          x1={i * gap}
          y1={600}
          x2={i * gap + 220}
          y2={0}
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={1.25}
        />
      ))}
    </svg>
  );
}
