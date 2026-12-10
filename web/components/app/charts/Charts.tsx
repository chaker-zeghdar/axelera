"use client";

import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  type LabelProps,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TooltipValueType,
} from "recharts";
type ValueType = TooltipValueType;
type NameType = string | number;
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilayas } from "@/hooks/useReference";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { isolate } from "@/lib/bidi";
import { formatRate } from "@/lib/money";
import type { WeekPoint, WilayaOrders } from "@/lib/outcomeStats";

/*
 * Single-series charts (dataviz rules): one brand hue that passes the palette checks on
 * white (primary #087FD1), no legend, 2px line, ≤ 24px bars with 4px rounded ends,
 * hairline solid grid, text in text tokens, a hover tooltip, and a screen-reader table
 * (the SVG itself is hidden from assistive tech, so nothing is read twice).
 */
const SERIES = "var(--primary)";
const GRID = "rgba(16, 27, 115, 0.08)";
const TICK = { fill: "rgba(16, 27, 115, 0.65)", fontSize: 12 };

function ChartTooltip({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="rounded-[14px] border border-navy/10 bg-white px-3 py-2 text-xs shadow-lift">
      <p className="font-bold text-navy">{title}</p>
      {lines.map((line) => (
        <p key={line} className="mt-0.5 text-navy/75">
          {line}
        </p>
      ))}
    </div>
  );
}

function weekLabel(week: string, localeTag: string) {
  return new Intl.DateTimeFormat(localeTag, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${week}T00:00:00Z`));
}

/** Delivered rate per week: a 2px line on a 10% wash, the latest value labelled at the end. */
export function DeliveredRateChart({
  points,
  title,
  height = 220,
}: {
  points: WeekPoint[];
  /** The chart's title, reused as the data table caption. */
  title: string;
  height?: number;
}) {
  const { t, localeTag, dir } = useLocale();
  const c = t.results.charts;
  const rtl = dir === "rtl";
  const data = points.map((p) => ({ ...p, label: weekLabel(p.week, localeTag) }));
  const last = data.length - 1;

  return (
    <div>
      <div aria-hidden style={{ height }} dir="ltr">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height }}>
          <ComposedChart
            data={data}
            margin={{ top: 22, right: 28, bottom: 0, left: 0 }}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis
              dataKey="label"
              reversed={rtl}
              tick={TICK}
              tickLine={false}
              axisLine={{ stroke: GRID }}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis
              domain={[0, 1]}
              ticks={[0, 0.25, 0.5, 0.75, 1]}
              tickFormatter={(v: number) => formatRate(v)}
              orientation={rtl ? "right" : "left"}
              tick={TICK}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ stroke: "rgba(16, 27, 115, 0.25)", strokeWidth: 1 }}
              content={({ active, payload }: TooltipContentProps<ValueType, NameType>) => {
                const p = payload?.[0]?.payload as (WeekPoint & { label: string }) | undefined;
                if (!active || !p) return null;
                return (
                  <ChartTooltip
                    title={c.week(p.label)}
                    lines={[
                      c.rateValue(isolate(formatRate(p.rate))),
                      c.ordersValue(isolate(p.orders.toLocaleString(localeTag))),
                    ]}
                  />
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="rate"
              stroke="none"
              fill={SERIES}
              fillOpacity={0.1}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="rate"
              stroke={SERIES}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={{ r: 4, fill: SERIES, stroke: "#fff", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: SERIES, stroke: "#fff", strokeWidth: 2 }}
            >
              <LabelList
                dataKey="rate"
                content={({ x, y, index, value }) =>
                  index === last && typeof x === "number" && typeof y === "number" ? (
                    <text
                      x={x}
                      y={y - 12}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={700}
                      fill="var(--navy)"
                    >
                      {formatRate(Number(value))}
                    </text>
                  ) : null
                }
              />
            </Line>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{c.tableCaption(title)}</caption>
        <tbody>
          {data.map((p) => (
            <tr key={p.week}>
              <th scope="row">{c.week(p.label)}</th>
              <td>{c.rateValue(formatRate(p.rate))}</td>
              <td>{c.ordersValue(p.orders.toLocaleString(localeTag))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Orders by wilaya: horizontal bars (names stay readable), the count at each bar's tip. */
export function OrdersByWilayaChart({ rows, title }: { rows: WilayaOrders[]; title: string }) {
  const { t, language, localeTag, dir } = useLocale();
  const c = t.results.charts;
  const rtl = dir === "rtl";
  const wilayas = useWilayas().data ?? [];
  const data = rows.map((r) => {
    const w = wilayas.find((x) => x.id === r.wilayaId);
    return { ...r, name: w ? wilayaLabel(w, language) : String(r.wilayaId) };
  });
  const height = Math.max(120, data.length * 40 + 24);

  return (
    <div>
      <div aria-hidden style={{ height }} dir="ltr">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height }}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: rtl ? 8 : 40, bottom: 0, left: rtl ? 40 : 8 }}
            barCategoryGap={8}
            accessibilityLayer={false}
          >
            <CartesianGrid horizontal={false} stroke={GRID} />
            <XAxis type="number" hide reversed={rtl} />
            <YAxis
              type="category"
              dataKey="name"
              orientation={rtl ? "right" : "left"}
              tick={{ ...TICK, fill: "var(--navy)" }}
              tickLine={false}
              axisLine={{ stroke: GRID }}
              width={96}
            />
            <Tooltip
              cursor={{ fill: "rgba(8, 127, 209, 0.06)" }}
              content={({ active, payload }: TooltipContentProps<ValueType, NameType>) => {
                const p = payload?.[0]?.payload as (WilayaOrders & { name: string }) | undefined;
                if (!active || !p) return null;
                return (
                  <ChartTooltip
                    title={p.name}
                    lines={[
                      c.ordersValue(isolate(p.orders.toLocaleString(localeTag))),
                      c.rateValue(isolate(formatRate(p.rate))),
                    ]}
                  />
                );
              }}
            />
            <Bar
              dataKey="orders"
              fill={SERIES}
              barSize={20}
              radius={rtl ? [4, 0, 0, 4] : [0, 4, 4, 0]}
            >
              <LabelList
                dataKey="orders"
                content={(props) => <BarEndLabel {...props} rtl={rtl} />}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{c.tableCaption(title)}</caption>
        <tbody>
          {data.map((r) => (
            <tr key={r.wilayaId}>
              <th scope="row">{r.name}</th>
              <td>{c.ordersValue(r.orders.toLocaleString(localeTag))}</td>
              <td>{c.rateValue(formatRate(r.rate))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Value at the free end of a horizontal bar. On a reversed (RTL) axis Recharts can report a
 * negative width, so built-in positions land on the axis side; work from the real edges instead.
 */
function BarEndLabel({ x, y, width, height, value, rtl }: LabelProps & { rtl: boolean }) {
  const [x0, w, y0, h] = [x, width, y, height].map(Number);
  if (![x0, w, y0, h].every(Number.isFinite)) return null;
  const towardsLeft = rtl;
  const end = towardsLeft ? Math.min(x0, x0 + w) - 6 : Math.max(x0, x0 + w) + 6;
  return (
    <text
      x={end}
      y={y0 + h / 2}
      dy="0.35em"
      textAnchor={towardsLeft ? "end" : "start"}
      fontSize={12}
      fontWeight={700}
      fill="var(--navy)"
    >
      {value}
    </text>
  );
}
