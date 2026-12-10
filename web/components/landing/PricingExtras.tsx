"use client";

import { Store, X } from "lucide-react";
import { useRef, useState, type MouseEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import type { PricingContent } from "@/content/pricing";
import { WaitlistForm } from "./WaitlistForm";

/** "Are you a wholesaler?" band. The marketplace isn't built: it says "Coming soon". */
export function WholesalerBand({ content }: { content: PricingContent }) {
  const w = content.wholesaler;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  // A new key per opening gives a fresh form each time.
  const [opened, setOpened] = useState(0);

  const open = (event: MouseEvent<HTMLButtonElement>) => {
    openerRef.current = event.currentTarget;
    setOpened((n) => n + 1);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <Reveal className="mt-14 rounded-card bg-light p-6 sm:p-9">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-tile bg-white text-primary shadow-soft">
              <Store aria-hidden className="size-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="text-xl text-navy sm:text-2xl">{w.title}</h3>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-deep ring-1 ring-primary/20">
                  {w.badge}
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-[15px] text-navy/75">{w.text}</p>
            </div>
          </div>
          <Button
            variant="navy"
            size="md"
            onClick={open}
            aria-haspopup="dialog"
            className="w-full shrink-0 lg:w-auto"
          >
            {w.cta}
          </Button>
        </div>
      </Reveal>

      <dialog
        ref={dialogRef}
        aria-labelledby="wholesaler-dialog-title"
        aria-describedby="wholesaler-dialog-text"
        onClose={() => openerRef.current?.focus()}
        onClick={(event) => {
          // Click on the backdrop closes.
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto w-[min(92vw,520px)] rounded-card bg-white p-0 text-navy shadow-lift backdrop:bg-navy/40 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={close}
            aria-label={w.close}
            className="absolute end-4 top-4 inline-flex size-10 items-center justify-center rounded-full bg-light text-navy transition-colors hover:bg-soft-white"
          >
            <X aria-hidden className="size-5" />
          </button>
          <span className="rounded-full bg-light px-2.5 py-0.5 text-[12px] font-bold text-deep">
            {w.badge}
          </span>
          <h3 id="wholesaler-dialog-title" className="mt-3 pe-10 text-2xl">
            {w.dialogTitle}
          </h3>
          <p id="wholesaler-dialog-text" className="mt-2 mb-6 text-[15px] text-navy/75">
            {w.dialogText}
          </p>
          {opened > 0 && (
            <WaitlistForm
              key={opened}
              source="wholesaler"
              labels={{ ...content.waitlist.form, ...w.form }}
            />
          )}
        </div>
      </dialog>
    </>
  );
}

/** Small "Not ready yet?" waitlist block (replaces the old Early access section). */
export function WaitlistBlock({ content }: { content: PricingContent }) {
  const block = content.waitlist;
  return (
    <Reveal className="mx-auto mt-6 max-w-5xl rounded-card border border-navy/[0.07] bg-white p-6 shadow-soft sm:p-9">
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
        <div>
          <h3 id="waitlist-title" className="text-xl text-navy sm:text-2xl">
            {block.title}
          </h3>
          <p className="mt-2 text-[15px] text-navy/75">{block.text}</p>
        </div>
        <section aria-labelledby="waitlist-title">
          <WaitlistForm labels={block.form} source="landing" />
        </section>
      </div>
    </Reveal>
  );
}
