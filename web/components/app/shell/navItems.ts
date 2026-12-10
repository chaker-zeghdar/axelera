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

export type NavGroup = "discover" | "sell" | "account";

export interface NavItem {
  key: NavKey;
  href: string;
  icon: LucideIcon;
  group: NavGroup;
  adminOnly?: boolean;
}

export const NAV_GROUPS: readonly NavGroup[] = ["discover", "sell", "account"];

export const NAV_ITEMS: NavItem[] = [
  { key: "overview", href: "/app", icon: LayoutDashboard, group: "discover" },
  { key: "search", href: "/app/search", icon: ScanSearch, group: "discover" },
  { key: "products", href: "/app/products", icon: Trophy, group: "discover" },
  { key: "results", href: "/app/results", icon: ClipboardCheck, group: "sell" },
  { key: "watchlist", href: "/app/watchlist", icon: Star, group: "sell" },
  { key: "suppliers", href: "/app/suppliers", icon: Store, group: "sell" },
  { key: "partners", href: "/app/partners", icon: Handshake, group: "sell" },
  { key: "settings", href: "/app/settings", icon: Settings, group: "account" },
  { key: "admin", href: "/app/admin", icon: ShieldCheck, group: "account", adminOnly: true },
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
