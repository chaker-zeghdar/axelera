"use client";

import { ArrowLeft, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/app/ErrorState";
import { inputClasses } from "@/components/app/forms/Field";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { StorageImage } from "@/components/app/StorageImage";
import { Button } from "@/components/ui/Button";
import { useConversation, useMessages, useSendMessage } from "@/hooks/useImports";
import { cn } from "@/lib/cn";
import { TripLine } from "./PartnerCard";
import { useBreadcrumb } from "@/components/app/shell/Breadcrumb";

/** One chat with an import partner: the request on top, messages live (Realtime). */
export function ChatPage({ id }: { id: number }) {
  const { t, localeTag } = useLocale();
  const p = t.partners;
  const conv = useConversation(id);
  const messages = useMessages(id);
  const send = useSendMessage(id);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const count = messages.data?.length ?? 0;
  useBreadcrumb(conv.data?.partner?.name);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count]);

  if (conv.isError)
    return <ErrorState message={p.chat.notFound} onRetry={() => void conv.refetch()} />;
  const partner = conv.data?.partner ?? null;
  const req = conv.data?.request ?? null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    send.mutate(body, { onSuccess: () => setText(""), onError: (err) => toast.error(err.message) });
  };

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/app/partners"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-deep hover:underline"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        {p.chat.back}
      </Link>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="flex min-h-[60vh] flex-col rounded-[28px] bg-white shadow-soft">
          <header className="border-b border-navy/10 p-4">
            <h2 className="text-lg font-bold text-navy">{partner?.name ?? "…"}</h2>
            {partner ? (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <TripLine partner={partner} />
                <span dir="ltr" className="text-xs font-bold text-navy/70">
                  {p.perKg(partner.price_per_kg_da.toLocaleString(localeTag))}
                </span>
              </div>
            ) : null}
            {partner?.is_demo ? (
              <p className="mt-2 text-[11px] text-amber-900">{p.chat.demoNote}</p>
            ) : null}
          </header>

          <ol className="flex flex-1 flex-col gap-3 overflow-y-auto p-4" aria-live="polite">
            {messages.isPending ? null : count === 0 ? (
              <li className="m-auto text-sm text-navy/60">{p.chat.empty}</li>
            ) : (
              (messages.data ?? []).map((m) => (
                <li
                  key={m.id}
                  className={cn(
                    "max-w-[85%] rounded-[18px] px-4 py-2.5 text-sm",
                    m.sender === "user"
                      ? "self-end rounded-ee-[6px] bg-deep text-white"
                      : "self-start rounded-es-[6px] bg-light text-navy",
                  )}
                >
                  <p dir="auto" className="whitespace-pre-wrap break-words">
                    {m.body}
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-end text-[10px]",
                      m.sender === "user" ? "text-white/70" : "text-navy/50",
                    )}
                  >
                    {new Date(m.created_at).toLocaleTimeString(localeTag, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </li>
              ))
            )}
            <div ref={endRef} />
          </ol>

          <form onSubmit={submit} className="flex items-end gap-2 border-t border-navy/10 p-3">
            <label htmlFor="chat-input" className="sr-only">
              {p.chat.placeholder}
            </label>
            <textarea
              id="chat-input"
              rows={1}
              maxLength={4000}
              value={text}
              placeholder={p.chat.placeholder}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              className={`${inputClasses} h-auto max-h-40 min-h-12 resize-y py-3`}
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={send.isPending || !text.trim()}
            >
              <Send className="size-4 rtl:rotate-180" aria-hidden />
              <span className="sr-only sm:not-sr-only">{p.chat.send}</span>
            </Button>
          </form>
        </section>

        {req ? (
          <aside className="h-fit rounded-[28px] bg-white p-4 shadow-soft">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-navy/70">
              {p.chat.request}
            </h3>
            <div className="mt-3 flex gap-3">
              <StorageImage
                src={req.image_url}
                alt=""
                className="size-16 shrink-0 rounded-[12px]"
              />
              <div className="min-w-0">
                <p dir="auto" className="line-clamp-3 text-sm font-bold text-navy">
                  {req.title ?? "—"}
                </p>
                <p className="mt-1 text-xs text-navy/70">
                  AX-{req.id} · {t.imports.section.qty(req.quantity.toLocaleString(localeTag))}
                  {req.color ? ` · ${req.color}` : ""}
                </p>
                <p className="mt-1 text-xs font-bold text-deep">{t.imports.statuses[req.status]}</p>
              </div>
            </div>
            {req.product_url ? (
              <a
                href={req.product_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 block truncate text-xs text-deep hover:underline"
              >
                {req.product_url}
              </a>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
