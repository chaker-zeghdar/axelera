"use client";

import { Copy, Heart, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BudgetBanner } from "@/components/app/BudgetBanner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { IllustrativeTag } from "@/components/app/IllustrativeTag";
import { ListSkeleton, Skeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { TabPanel, Tabs } from "@/components/app/ui/Segmented";
import { wilayaLabel } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import {
  useAdKitCosts,
  useAdKitFavorite,
  useAdKits,
  useGenerateAdKit,
} from "@/hooks/useProductPage";
import { useWilayas } from "@/hooks/useReference";
import { cn } from "@/lib/cn";
import { WorkerError } from "@/lib/data/worker";
import { formatDateTime } from "@/lib/dates";
import { isDemoMode } from "@/lib/env";
import { formatDA, formatUsdCost } from "@/lib/money";
import { AD_LANGUAGES, AD_TONES, type AdKit, type AdLanguage, type AdTone } from "@/lib/types";
import { useTypewriter } from "@/lib/useTypewriter";
import { ProductSection } from "./Section";

/** The kit's own language and direction, whatever the UI language is. */
const KIT_LANG: Record<AdLanguage, { lang: string; dir: "rtl" | "ltr" }> = {
  darija: { lang: "ar-DZ", dir: "rtl" },
  ar: { lang: "ar", dir: "rtl" },
  fr: { lang: "fr", dir: "ltr" },
};

function kitText(kit: AdKit): string {
  return [kit.hook, kit.body, kit.cta, (kit.hashtags ?? []).join(" ")].filter(Boolean).join("\n\n");
}

/** Section 7: generate ad copy by language and tone, with history and the cost of each kit. */
export function AdKitSection({ productId }: { productId: string }) {
  const { t } = useLocale();
  const a = t.product.adKit;
  const [language, setLanguage] = useState<AdLanguage>("darija");
  const [tone, setTone] = useState<AdTone>("friendly");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [typingId, setTypingId] = useState<number | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const kits = useAdKits(productId);
  const costs = useAdKitCosts(kits.data);
  const generate = useGenerateAdKit(productId);
  const favorite = useAdKitFavorite(productId);
  const budget = generate.error instanceof WorkerError && generate.error.isBudgetReached;

  const list = kits.data ?? [];
  const selected =
    list.find((k) => k.id === selectedId) ?? list.find((k) => k.language === language) ?? null;
  const history = favoritesOnly ? list.filter((k) => k.is_favorite) : list;

  const run = (lang: AdLanguage, kitTone: AdTone) =>
    generate.mutate(
      { language: lang, tone: kitTone },
      {
        onSuccess: (kit) => {
          setSelectedId(kit.id);
          setTypingId(kit.id);
        },
        onError: (e) => {
          if (!(e instanceof WorkerError && e.isBudgetReached)) toast.error(e.message);
        },
      },
    );

  const pickLanguage = (lang: AdLanguage) => {
    setLanguage(lang);
    setSelectedId(null);
  };

  const copy = async (kit: AdKit) => {
    try {
      await navigator.clipboard.writeText(kitText(kit));
      toast.success(a.copied);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ProductSection id="ad-kit" title={a.title} intro={a.intro}>
      <Tabs
        label={a.language}
        idPrefix="ad-lang"
        value={language}
        onChange={pickLanguage}
        tabs={AD_LANGUAGES.map((value) => ({
          value,
          label: (
            <span lang={value === "fr" ? "fr" : value === "ar" ? "ar" : undefined}>
              {a.languages[value]}
            </span>
          ),
        }))}
      />
      <TabPanel idPrefix="ad-lang" value={language} className="pt-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-bold text-navy">
            {a.tone}
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as AdTone)}
              className="h-10 min-w-40 rounded-full border border-navy/15 bg-white px-4 text-sm font-bold text-navy"
            >
              {AD_TONES.map((value) => (
                <option key={value} value={value}>
                  {a.tones[value]}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => run(language, tone)}
            disabled={generate.isPending}
          >
            <Sparkles className="size-4" aria-hidden />
            {generate.isPending ? a.generating : a.generate}
          </Button>
        </div>

        {budget ? <BudgetBanner className="mt-4" /> : null}

        <div className="mt-5" aria-live="polite" aria-busy={generate.isPending}>
          {generate.isPending ? (
            <div className="rounded-[22px] border border-navy/10 p-5">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-deep">
                <Sparkles className="size-4 animate-pulse" aria-hidden />
                {a.generating}
              </p>
              <Skeleton className="mt-4 h-6 w-2/3" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-5/6" />
            </div>
          ) : kits.isPending ? (
            <Skeleton className="h-56 rounded-[22px]" />
          ) : kits.isError ? (
            <ErrorState onRetry={() => void kits.refetch()} />
          ) : selected ? (
            <KitCard
              key={selected.id}
              kit={selected}
              animate={selected.id === typingId}
              cost={costs.data?.[selected.id]}
              onCopy={() => void copy(selected)}
              onFavorite={() =>
                favorite.mutate({ id: selected.id, favorite: !selected.is_favorite })
              }
              onRegenerate={() => run(selected.language, (selected.tone as AdTone | null) ?? tone)}
              regenerating={generate.isPending}
            />
          ) : (
            <EmptyState compact title={a.empty} />
          )}
        </div>
      </TabPanel>

      <div className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-navy">{a.history}</h3>
          {list.some((k) => k.is_favorite) ? (
            <label className="inline-flex items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                checked={favoritesOnly}
                onChange={(e) => setFavoritesOnly(e.target.checked)}
                className="size-4 accent-deep"
              />
              {a.favoritesOnly}
            </label>
          ) : null}
        </div>
        {kits.isPending ? (
          <ListSkeleton rows={2} />
        ) : history.length === 0 ? (
          <p className="text-sm text-navy/65">{a.historyEmpty}</p>
        ) : (
          <KitHistory
            kits={history}
            selectedId={selected?.id ?? null}
            costs={costs.data}
            onShow={(kit) => {
              setLanguage(kit.language);
              setSelectedId(kit.id);
              setTypingId(null);
            }}
          />
        )}
      </div>
    </ProductSection>
  );
}

function KitCard({
  kit,
  animate,
  cost,
  onCopy,
  onFavorite,
  onRegenerate,
  regenerating,
}: {
  kit: AdKit;
  animate: boolean;
  cost: number | undefined;
  onCopy: () => void;
  onFavorite: () => void;
  onRegenerate: () => void;
  regenerating: boolean;
}) {
  const { t, language, localeTag } = useLocale();
  const a = t.product.adKit;
  const wilayas = useWilayas().data ?? [];
  const hook = kit.hook ?? "";
  const cta = kit.cta ?? "";
  // Hook, then body, then CTA type out in turn after a fresh generation.
  const typedHook = useTypewriter(hook, animate, 28);
  const typedBody = useTypewriter(kit.body, animate && typedHook.done, 14);
  const typedCta = useTypewriter(cta, animate && typedBody.done, 28);
  const done = !animate || typedCta.done;
  const show = (typed: { output: string }, full: string) => (animate ? typed.output : full);
  const kitLang = KIT_LANG[kit.language];
  const targets = kit.target_wilaya_ids
    .map((id) => wilayas.find((w) => w.id === id))
    .flatMap((w) => (w ? [wilayaLabel(w, language)] : []));

  return (
    <article className="overflow-hidden rounded-[22px] border border-navy/10">
      <div lang={kitLang.lang} dir={kitLang.dir} className="bg-soft-white p-5 text-start">
        {hook ? (
          <p className="text-xl font-bold text-navy">
            <span className="sr-only">{a.hook}: </span>
            {show(typedHook, hook)}
          </p>
        ) : null}
        <p className="mt-3 whitespace-pre-line leading-relaxed text-navy/90">
          <span className="sr-only">{a.body}: </span>
          {show(typedBody, kit.body)}
          {!done ? (
            <span
              className="ms-0.5 inline-block h-4 w-0.5 animate-pulse bg-deep align-middle"
              aria-hidden
            />
          ) : null}
        </p>
        {cta && (!animate || typedBody.done) ? (
          <p className="mt-4">
            <span className="sr-only">{a.cta}: </span>
            <span className="inline-flex rounded-full bg-deep px-4 py-2 text-sm font-bold text-white">
              {show(typedCta, cta)}
            </span>
          </p>
        ) : null}
      </div>

      <div
        className={cn(
          "grid gap-4 border-t border-navy/10 p-5 transition-opacity duration-300 sm:grid-cols-3",
          done ? "opacity-100" : "opacity-0",
        )}
      >
        <div>
          <h4 className="text-xs font-bold text-navy/70">{a.hashtags}</h4>
          <ul dir="ltr" className="mt-1.5 flex flex-wrap justify-start gap-1.5">
            {(kit.hashtags ?? []).map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-light px-2.5 py-0.5 text-xs font-bold text-deep"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold text-navy/70">{a.price}</h4>
          <p dir="ltr" className="mt-1 text-start text-lg font-bold tabular-nums text-navy">
            {kit.suggested_price_da != null ? formatDA(kit.suggested_price_da) : "—"}
          </p>
        </div>
        <div>
          <h4 className="text-xs font-bold text-navy/70">{a.targets}</h4>
          <p className="mt-1 text-sm font-bold text-navy">
            {targets.length ? targets.join(" · ") : "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-navy/10 px-5 py-3">
        <Button type="button" variant="soft" size="sm" onClick={onCopy} disabled={!done}>
          <Copy className="size-4" aria-hidden />
          {a.copy}
        </Button>
        <button
          type="button"
          onClick={onFavorite}
          aria-pressed={kit.is_favorite}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition",
            kit.is_favorite ? "bg-red-50 text-red-700" : "bg-light text-navy hover:bg-white",
          )}
        >
          <Heart className={cn("size-4", kit.is_favorite && "fill-current")} aria-hidden />
          {a.favorite}
        </button>
        <Button
          type="button"
          variant="soft"
          size="sm"
          onClick={onRegenerate}
          disabled={regenerating}
        >
          <RefreshCw className="size-4" aria-hidden />
          {a.regenerate}
        </Button>
        <p className="ms-auto flex items-center gap-2 text-xs text-navy/60">
          {formatDateTime(kit.created_at, localeTag)}
          {cost !== undefined ? <span>· {a.cost(formatUsdCost(cost))}</span> : null}
          {isDemoMode ? <IllustrativeTag /> : null}
        </p>
      </div>
    </article>
  );
}

function KitHistory({
  kits,
  selectedId,
  costs,
  onShow,
}: {
  kits: AdKit[];
  selectedId: number | null;
  costs: Record<number, number> | undefined;
  onShow: (kit: AdKit) => void;
}) {
  const { t, localeTag } = useLocale();
  const a = t.product.adKit;
  return (
    <ul className="flex flex-col gap-2">
      {kits.map((kit) => {
        const date = formatDateTime(kit.created_at, localeTag);
        const cost = costs?.[kit.id];
        return (
          <li
            key={kit.id}
            className={cn(
              "flex items-center gap-3 rounded-[16px] p-3",
              kit.id === selectedId ? "bg-light" : "bg-soft-white",
            )}
          >
            <div className="min-w-0 flex-1">
              <p
                lang={KIT_LANG[kit.language].lang}
                dir={KIT_LANG[kit.language].dir}
                className="truncate text-start text-sm font-bold text-navy"
              >
                {kit.hook ?? kit.body}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-navy/65">
                <span>{a.languages[kit.language]}</span>
                {kit.tone ? <span>· {a.tones[kit.tone as AdTone] ?? kit.tone}</span> : null}
                <span>· {date}</span>
                {cost !== undefined ? <span>· {a.cost(formatUsdCost(cost))}</span> : null}
                {kit.is_favorite ? (
                  <span className="inline-flex items-center">
                    <Heart className="size-3.5 fill-current text-red-600" aria-hidden />
                    <span className="sr-only">{a.favorite}</span>
                  </span>
                ) : null}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onShow(kit)}
              aria-label={a.showLabel(date)}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold text-deep hover:bg-white"
            >
              {a.show}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
