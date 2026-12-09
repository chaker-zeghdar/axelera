"use client";

import { useReducedMotionSafe } from "@/lib/useReducedMotionSafe";
import {
  Bell,
  ClipboardCheck,
  LayoutGrid,
  MapPin,
  Megaphone,
  Package,
  Search,
  Store,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { LogoMark } from "@/components/brand/Logo";
import { IllustrativeTag } from "@/components/ui/Tag";
import type { HeroContent } from "@/content/landing";
import { cn } from "@/lib/cn";
import { easeBrand } from "@/lib/motion";
import { ProductArt, type ProductKind } from "./ProductArt";

const navIcons: LucideIcon[] = [LayoutGrid, Package, Store, Megaphone, ClipboardCheck];
const rowArt: ProductKind[] = ["blender", "mirror", "mount", "kitchen"];

const formatDa = (value: number) => `+${value.toLocaleString("en-US")} DA`;

/** Illustrative AXELERA dashboard shown in the hero. All data is sample data. */
export function DashboardMock({
  content,
  illustrative,
  delay = 0,
}: {
  content: HeroContent["dashboard"];
  illustrative: string;
  delay?: number;
}) {
  const reduce = useReducedMotionSafe();
  const maxChart = Math.max(...content.chartValues);

  return (
    <div
      role="img"
      aria-label={content.ariaLabel}
      className="overflow-hidden rounded-card border border-white/70 bg-white shadow-[0_60px_120px_-40px_rgba(16,27,115,.55)]"
    >
      <div className="grid md:grid-cols-[190px_1fr] lg:grid-cols-[210px_1fr]">
        {/* Sidebar */}
        <aside className="relative hidden flex-col bg-navy p-4 text-white md:flex">
          <div className="flex items-center gap-2 px-2 pb-6 pt-1">
            <LogoMark variant="dark" size={16} />
            <span className="text-[13px] font-bold tracking-[0.09em]">
              A<span className="text-accent">X</span>ELERA
            </span>
          </div>
          <ul className="flex flex-col gap-1">
            {content.nav.map((item, i) => {
              const Icon = navIcons[i] ?? LayoutGrid;
              return (
                <li
                  key={item}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-bold",
                    i === 0 ? "bg-primary text-white" : "text-white/65",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {item}
                </li>
              );
            })}
          </ul>
          <div className="mt-auto rounded-2xl bg-white/10 p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">
              {content.wilayaLabel}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold">
              <MapPin className="size-3.5 text-accent" aria-hidden />
              {content.wilaya}
            </p>
          </div>
        </aside>

        {/* Main */}
        <div className="bg-soft-white p-4 sm:p-5 lg:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 flex-1 items-center gap-2 rounded-full border border-navy/[0.06] bg-white px-3.5 text-[12px] text-navy/45">
              <Search className="size-3.5" aria-hidden />
              <span className="truncate">{content.search}</span>
            </div>
            <IllustrativeTag label={illustrative} />
            <span className="hidden size-9 items-center justify-center rounded-full bg-white text-navy sm:flex">
              <Bell className="size-4" aria-hidden />
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[17px] font-bold leading-tight text-navy sm:text-lg">
                {content.heading}
              </p>
              <p className="mt-1 text-[12px] text-navy/55">{content.subheading}</p>
            </div>
            <div className="hidden gap-1.5 sm:flex">
              {content.filters.map((f, i) => (
                <span
                  key={f}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11px] font-bold",
                    i === 0 ? "bg-navy text-white" : "bg-white text-navy/60",
                  )}
                >
                  {f}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_250px]">
            {/* Ranked products */}
            <div className="rounded-tile bg-white p-2 sm:p-3">
              <div className="hidden grid-cols-[1fr_130px_70px_100px] gap-3 whitespace-nowrap px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-navy/40 lg:grid">
                <span>{content.columns.product}</span>
                <span>{content.columns.score}</span>
                <span>{content.columns.delivered}</span>
                <span className="text-end">{content.columns.profit}</span>
              </div>
              <ul className="flex flex-col">
                {content.rows.map((row, i) => (
                  <li
                    key={row.name}
                    className={cn(
                      "grid grid-cols-[1fr_120px] items-center gap-3 rounded-2xl px-2 py-2.5 lg:grid-cols-[1fr_130px_70px_100px]",
                      i === 0 && "bg-light/70",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-light">
                        <ProductArt kind={rowArt[i] ?? "blender"} className="size-8" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold text-navy">{row.name}</p>
                        <p className="truncate text-[11px] text-navy/50">{row.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-light">
                        <motion.span
                          className="block h-full origin-left rounded-full bg-gradient-to-r from-accent to-primary rtl:origin-right"
                          style={{ width: `${row.score}%` }}
                          initial={{ scaleX: reduce ? 1 : 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 1.1, delay: delay + 0.15 * i, ease: easeBrand }}
                        />
                      </span>
                      <span className="w-6 text-end text-[13px] font-bold text-navy">
                        {row.score}
                      </span>
                    </div>
                    <span className="hidden text-[13px] font-bold text-navy/70 lg:block">
                      {row.deliveredRate}%
                    </span>
                    <span className="hidden text-end text-[13px] font-bold text-primary lg:block">
                      {formatDa(row.profitDa)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Weekly chart */}
            <div className="flex flex-col rounded-tile bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="whitespace-nowrap text-[13px] font-bold text-navy">
                  {content.chartTitle}
                </p>
                <IllustrativeTag label={illustrative} />
              </div>
              <div className="mt-4 flex h-32 items-end gap-2 lg:mt-auto lg:h-40">
                {content.chartValues.map((v, i) => (
                  <div
                    key={content.chartDays[i]}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <motion.span
                      className={cn(
                        "block w-full origin-bottom rounded-lg",
                        i === content.chartValues.length - 1 ? "bg-primary" : "bg-light",
                      )}
                      style={{ height: `${(v / maxChart) * 100}%`, minHeight: 6 }}
                      initial={{ scaleY: reduce ? 1 : 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.9, delay: delay + 0.3 + 0.07 * i, ease: easeBrand }}
                    />
                    <span className="text-[10px] font-bold text-navy/40">
                      {content.chartDays[i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
