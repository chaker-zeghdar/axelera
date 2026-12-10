"use client";

import { MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field, inputClasses } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useCreateImportRequest } from "@/hooks/useImports";
import { useAppSettings, useWilayas } from "@/hooks/useReference";
import { useViewer } from "@/hooks/useViewer";
import { importMessage, importWhatsappUrl } from "@/lib/data/imports";
import type { SupplierOffer } from "@/lib/types";
import { SITE_LABELS } from "@/components/app/search/sites";

/** "Import with our partner": quantity, colour, wilaya, notes → saved, then sent on WhatsApp. */
export function ImportForm({
  offer,
  productId,
  onDone,
}: {
  offer: SupplierOffer;
  productId: string | null;
  onDone: () => void;
}) {
  const { t } = useLocale();
  const m = t.imports;
  const partner = useAppSettings().data?.importPartner ?? null;
  const viewer = useViewer();
  const wilayas = useWilayas();
  const { wilayaId: pageWilaya } = useWilaya();
  const create = useCreateImportRequest();

  const [quantity, setQuantity] = useState(String(Math.max(offer.moq ?? 1, 1)));
  const [color, setColor] = useState("");
  const [wilayaId, setWilayaId] = useState<number | null>(
    pageWilaya ?? viewer.data?.profile.home_wilaya_id ?? null,
  );
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!partner) return <p className="text-sm text-navy/75">{m.noPartner}</p>;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (!/^\d+$/.test(quantity.trim()) || qty < 1) {
      setError(m.invalidQuantity);
      return;
    }
    setError(null);
    // Open the tab now, inside the click: browsers block windows opened after an await.
    const win = window.open("about:blank", "_blank");
    create.mutate(
      { offer, productId, quantity: qty, color, wilayaId, notes },
      {
        onSuccess: (req) => {
          const wilaya = (wilayas.data ?? []).find((w) => w.id === req.wilaya_id) ?? null;
          const text = importMessage(req, wilaya, viewer.data?.profile.full_name ?? null, {
            site: SITE_LABELS[offer.site],
            moq: offer.moq,
            priceMaxUsd: offer.price_max_usd,
          });
          const url = importWhatsappUrl(partner, text);
          if (url && win) win.location.href = url;
          else win?.close();
          toast.success(m.sent);
          onDone();
        },
        onError: (err) => {
          win?.close();
          toast.error(err.message);
        },
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <p className="text-sm text-navy/75">{m.description}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={m.quantity}
          inputMode="numeric"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          error={error ?? undefined}
          hint={offer.moq ? m.quantityHint(offer.moq.toLocaleString()) : undefined}
        />
        <Field
          label={m.color}
          placeholder={m.colorPlaceholder}
          value={color}
          maxLength={120}
          onChange={(e) => setColor(e.target.value)}
        />
      </div>
      <WilayaSelect label={m.wilaya} value={wilayaId} onChange={setWilayaId} />
      <div>
        <label htmlFor="import-notes" className="mb-1.5 block text-sm font-bold text-navy">
          {m.notes}
        </label>
        <textarea
          id="import-notes"
          rows={3}
          maxLength={1000}
          placeholder={m.notesPlaceholder}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={`${inputClasses} h-auto py-3`}
        />
      </div>
      <p className="text-xs text-navy/70">{m.consent(partner.name)}</p>
      {partner.placeholder ? (
        <p className="rounded-[14px] bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
          {m.placeholderNote}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="soft" size="sm" onClick={onDone}>
          {m.cancel}
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={create.isPending}>
          <MessageCircle className="size-4" aria-hidden />
          {create.isPending ? m.sending : m.send}
        </Button>
      </div>
    </form>
  );
}
