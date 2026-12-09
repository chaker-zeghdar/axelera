import {
  BarChart3,
  Bell,
  Calculator,
  Check,
  CircleHelp,
  Gauge,
  Languages,
  Map,
  Megaphone,
  Package,
  RefreshCcw,
  Rocket,
  Scale,
  Sparkles,
  Store,
  Target,
  Truck,
  Zap,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import type { IconName } from "@/content/types";

const icons: Record<IconName, LucideIcon> = {
  store: Store,
  megaphone: Megaphone,
  rocket: Rocket,
  chart: BarChart3,
  truck: Truck,
  target: Target,
  sparkles: Sparkles,
  languages: Languages,
  gauge: Gauge,
  map: Map,
  bell: Bell,
  package: Package,
  refresh: RefreshCcw,
  calculator: Calculator,
  scale: Scale,
  help: CircleHelp,
  check: Check,
  zap: Zap,
};

/** Renders a lucide icon from a content-level icon name. Decorative by default. */
export function Icon({ name, ...props }: { name: IconName } & LucideProps) {
  const Component = icons[name];
  return <Component aria-hidden {...props} />;
}
