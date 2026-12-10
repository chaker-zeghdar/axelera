"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/EmptyState";
import { ErrorState } from "@/components/app/ErrorState";
import { CardGridSkeleton } from "@/components/app/PageSkeletons";
import { useLocale } from "@/components/app/providers/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { useConversations, useImportPartners, useStartConversation } from "@/hooks/useImports";
import { PartnerCard } from "./PartnerCard";

/** Import partners (price per kg, next flight…) and your chats with them. */
export function PartnersPage() {
  const { t, localeTag } = useLocale();
  const p = t.partners;
  const router = useRouter();
  const partners = useImportPartners();
  const conversations = useConversations();
  const start = useStartConversation();

  const contact = (partnerId: string) =>
    start.mutate(partnerId, {
      onSuccess: (id) => router.push(`/app/partners/chat/${id}`),
      onError: (e) => toast.error(e.message),
    });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="max-w-2xl text-sm text-navy/75">{p.intro}</p>
        <p className="mt-1 max-w-2xl text-xs text-navy/60">{p.howTo}</p>
      </div>

      <section aria-labelledby="partners-list">
        <h2 id="partners-list" className="sr-only">
          {p.list}
        </h2>
        {partners.isPending ? (
          <CardGridSkeleton count={3} />
        ) : partners.isError ? (
          <ErrorState onRetry={() => void partners.refetch()} />
        ) : (partners.data ?? []).length === 0 ? (
          <EmptyState title={t.imports.noPartner} />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {(partners.data ?? []).map((partner) => (
              <li key={partner.id}>
                <PartnerCard
                  partner={partner}
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="w-full"
                      disabled={start.isPending && start.variables === partner.id}
                      onClick={() => contact(partner.id)}
                    >
                      <MessageCircle className="size-4" aria-hidden />
                      {p.contact}
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className="rounded-[28px] bg-white p-4 shadow-soft sm:p-5"
        aria-labelledby="partners-chats"
      >
        <h2 id="partners-chats" className="text-lg font-bold text-navy">
          {p.conversations}
        </h2>
        <div className="mt-3">
          {conversations.isPending ? null : conversations.isError ? (
            <ErrorState onRetry={() => void conversations.refetch()} />
          ) : (conversations.data ?? []).length === 0 ? (
            <EmptyState compact title={p.noConversations} />
          ) : (
            <ul className="divide-y divide-navy/10">
              {(conversations.data ?? []).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/app/partners/chat/${c.id}`}
                    className="flex items-center gap-3 rounded-[14px] px-2 py-3 transition hover:bg-light/60"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-light text-sm font-bold text-deep">
                      {(c.partner?.name ?? "?").slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-bold text-navy">
                          {c.partner?.name ?? "—"}
                          {c.request ? (
                            <span className="font-normal text-navy/60"> · AX-{c.request.id}</span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-[11px] text-navy/55">
                          {new Date(c.last_message_at).toLocaleString(localeTag, {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </span>
                      <span dir="auto" className="block truncate text-xs text-navy/70">
                        {c.last
                          ? `${c.last.sender === "user" ? `${p.you} : ` : ""}${c.last.body.split("\n")[0]}`
                          : p.noMessage}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
