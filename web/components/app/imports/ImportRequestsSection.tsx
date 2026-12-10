"use client";

import { MessageCircle, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { inputClasses } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { useConversations, useImportRequests, useUpdateImportRequest } from "@/hooks/useImports";
import { useWilayas } from "@/hooks/useReference";
import { IMPORT_STATUSES, type ImportRequest, type ImportStatus } from "@/lib/types";

function RefField({
  req,
  label,
  placeholder,
}: {
  req: ImportRequest;
  label: string;
  placeholder: string;
}) {
  const update = useUpdateImportRequest();
  const [value, setValue] = useState(req.partner_ref ?? "");
  const { t } = useLocale();
  const save = () => {
    const v = value.trim() || null;
    if (v === (req.partner_ref ?? null)) return;
    update.mutate(
      { id: req.id, partner_ref: v },
      { onSuccess: () => toast.success(t.imports.section.saved) },
    );
  };
  return (
    <label className="flex flex-col gap-1 text-xs font-bold text-navy">
      {label}
      <input
        className={`${inputClasses} h-10 text-sm`}
        value={value}
        placeholder={placeholder}
        maxLength={60}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      />
    </label>
  );
}

/** "Your import requests": partner, status, the partner's order number, and the chat. */
export function ImportRequestsSection() {
  const { t, localeTag } = useLocale();
  const m = t.imports;
  const requests = useImportRequests();
  const update = useUpdateImportRequest();
  const wilayas = useWilayas();
  const conversations = useConversations();
  const chatOf = (req: ImportRequest) =>
    (conversations.data ?? []).find((c) => c.import_request_id === req.id)?.id ?? null;

  return (
    <section
      className="rounded-[28px] bg-white p-4 shadow-soft sm:p-5"
      aria-labelledby="imports-title"
    >
      <h2 id="imports-title" className="flex items-center gap-2 text-lg font-bold text-navy">
        <Truck className="size-5 text-deep" aria-hidden />
        {m.section.title}
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-navy/75">{m.section.intro}</p>
      <div className="mt-4">
        {requests.isPending ? null : requests.isError ? (
          <ErrorState onRetry={() => void requests.refetch()} />
        ) : (requests.data ?? []).length === 0 ? (
          <EmptyState compact title={m.section.empty} />
        ) : (
          <ul className="flex flex-col gap-3">
            {(requests.data ?? []).map((req) => {
              const wilaya = (wilayas.data ?? []).find((w) => w.id === req.wilaya_id);
              const chat = chatOf(req);
              return (
                <li
                  key={req.id}
                  className="grid gap-3 rounded-[18px] bg-light/60 p-3 md:grid-cols-[auto_1fr_auto_auto] md:items-center"
                >
                  <StorageImage src={req.image_url} alt="" className="size-16 rounded-[12px]" />
                  <div className="min-w-0">
                    <p dir="auto" className="line-clamp-2 text-sm font-bold text-navy">
                      {req.title ?? "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-navy/70">
                      AX-{req.id} · {m.section.qty(req.quantity.toLocaleString(localeTag))}
                      {req.color ? ` · ${req.color}` : ""}
                      {wilaya ? ` · ${wilaya.name_fr}` : ""} ·{" "}
                      {new Date(req.created_at).toLocaleDateString(localeTag)}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-navy/80">
                      {m.section.partner(req.partner)}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 md:w-80">
                    <label className="flex flex-col gap-1 text-xs font-bold text-navy">
                      {m.section.status}
                      <select
                        className={`${inputClasses} h-10 text-sm`}
                        value={req.status}
                        onChange={(e) =>
                          update.mutate({ id: req.id, status: e.target.value as ImportStatus })
                        }
                      >
                        {IMPORT_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {m.statuses[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <RefField
                      req={req}
                      label={m.section.ref}
                      placeholder={m.section.refPlaceholder}
                    />
                  </div>
                  {chat ? (
                    <Link
                      href={`/app/partners/chat/${chat}`}
                      className="inline-flex items-center gap-1.5 justify-self-start rounded-full px-3 py-2 text-xs font-bold text-deep hover:bg-white"
                    >
                      <MessageCircle className="size-4" aria-hidden />
                      {m.section.openChat}
                    </Link>
                  ) : (
                    <span />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
