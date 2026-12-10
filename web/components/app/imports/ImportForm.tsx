"use client";

import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field, inputClasses } from "@/components/app/forms/Field";
import { PartnerCard } from "@/components/app/partners/PartnerCard";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { useWilaya } from "@/components/app/providers/WilayaProvider";
import { SITE_LABELS } from "@/components/app/search/sites";
import { WilayaSelect } from "@/components/app/WilayaSelect";
import { Button } from "@/components/ui/Button";
import { useImportPartners, useStartImportChat } from "@/hooks/useImports";
import { useWilayas } from "@/hooks/useReference";
import { useViewer } from "@/hooks/useViewer";
import { cn } from "@/lib/cn";
import type { SupplierOffer } from "@/lib/types";

/** "Import with our partner": pick a partner, quantity, colour, wilaya, notes → chat opens. */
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
  const router = useRouter();
  const partners = useImportPartners();
  const viewer = useViewer();
  const wilayas = useWilayas();
  const { wilayaId: pageWilaya } = useWilaya();
  const start = useStartImportChat();

  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(String(Math.max(offer.moq ?? 1, 1)));
  const [color, setColor] = useState("");
  const [wilayaId, setWilayaId] = useState<number | null>(
    pageWilaya ?? viewer.data?.profile.home_wilaya_id ?? null,
  );
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<{ partner?: string; quantity?: string }>({});

  const list = partners.data ?? [];
  if (!partners.isPending && list.length === 0) {
    return <p className="text-sm text-navy/75">{m.noPartner}</p>;
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    const next: typeof errors = {};
    if (!partnerId) next.partner = m.pickPartner;
    if (!/^\d+$/.test(quantity.trim()) || qty < 1) next.quantity = m.invalidQuantity;
    setErrors(next);
    const partner = list.find((p) => p.id === partnerId);
    if (next.partner || next.quantity || !partner) return;
    start.mutate(
      {
        offer,
        productId,
        partnerId: partner.id,
        partnerName: partner.name,
        quantity: qty,
        color,
        wilayaId,
        notes,
        wilaya: (wilayas.data ?? []).find((w) => w.id === wilayaId) ?? null,
        sellerName: viewer.data?.profile.full_name ?? null,
        site: SITE_LABELS[offer.site],
      },
      {
        onSuccess: (conversationId) => {
          toast.success(m.sent);
          onDone();
          router.push(`/app/partners/chat/${conversationId}`);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <p className="text-sm text-navy/75">{m.description}</p>

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-navy">{m.choose}</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {list.map((partner) => (
            <label key={partner.id} className="cursor-pointer">
              <input
                type="radio"
                name="import-partner"
                value={partner.id}
                checked={partnerId === partner.id}
                onChange={() => setPartnerId(partner.id)}
                className="peer sr-only"
              />
              <div className="h-full rounded-[22px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                <PartnerCard partner={partner} compact selected={partnerId === partner.id} />
              </div>
            </label>
          ))}
        </div>
        {errors.partner ? (
          <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
            {errors.partner}
          </p>
        ) : null}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={m.quantity}
          inputMode="numeric"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          error={errors.quantity}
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
          className={cn(inputClasses, "h-auto py-3")}
        />
      </div>
      <p className="text-xs text-navy/70">{m.consent}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="soft" size="sm" onClick={onDone}>
          {m.cancel}
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={start.isPending}>
          <MessageCircle className="size-4" aria-hidden />
          {start.isPending ? m.sending : m.send}
        </Button>
      </div>
    </form>
  );
}
