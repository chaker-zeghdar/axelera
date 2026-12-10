import {
  ClipboardCheck,
  LayoutDashboard,
  ScanSearch,
  Settings,
  Handshake,
  ShieldCheck,
  Star,
  Store,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { Messages } from "@/messages";

export type NavKey = keyof Pick<
  Messages["nav"],
  | "overview"
  | "search"
  | "products"
  | "results"
  | "watchlist"
  | "suppliers"
  | "partners"
  | "settings"
  | "admin"
>;

export interface NavItem {
  key: NavKey;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "overview", href: "/app", icon: LayoutDashboard },
  { key: "search", href: "/app/search", icon: ScanSearch },
  { key: "products", href: "/app/products", icon: Trophy },
  { key: "results", href: "/app/results", icon: ClipboardCheck },
  { key: "watchlist", href: "/app/watchlist", icon: Star },
  { key: "suppliers", href: "/app/suppliers", icon: Store },
  { key: "partners", href: "/app/partners", icon: Handshake },
  { key: "settings", href: "/app/settings", icon: Settings },
  { key: "admin", href: "/app/admin", icon: ShieldCheck, adminOnly: true },
];

/** The nav item a path belongs to (longest matching prefix; /app only matches exactly). */
export function activeNavKey(pathname: string): NavKey {
  const match = NAV_ITEMS.filter((item) =>
    item.href === "/app"
      ? pathname === "/app"
      : pathname === item.href || pathname.startsWith(`${item.href}/`),
  ).sort((a, b) => b.href.length - a.href.length)[0];
  return match?.key ?? "overview";
}
