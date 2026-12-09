"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { FaqContent } from "@/content/types";
import { cn } from "@/lib/cn";

function FaqItem({
  q,
  a,
  open,
  onToggle,
}: {
  q: string;
  a: string;
  open: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  return (
    <div
      className={cn(
        "rounded-tile border bg-white transition-[border-color,box-shadow] duration-300",
        open ? "border-primary/25 shadow-soft" : "border-navy/[0.07]",
      )}
    >
      <h3 className="text-base">
        <button
          type="button"
          id={`${id}-button`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 rounded-tile px-5 py-4 text-start text-[15px] font-bold text-navy sm:px-6"
        >
          {q}
          <span
            aria-hidden="true"
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color] duration-300 ease-brand",
              open ? "rotate-45 bg-primary text-white" : "bg-light text-primary",
            )}
          >
            <Plus className="size-4" strokeWidth={2.6} />
          </span>
        </button>
      </h3>
      {/* grid-rows 0fr→1fr animates to the content's natural height without measuring it */}
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-button`}
        inert={!open}
        className="grid transition-[grid-template-rows] duration-300 ease-brand"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <p className="px-5 pb-5 text-[15px] leading-relaxed text-navy/75 sm:px-6">{a}</p>
        </div>
      </div>
    </div>
  );
}

export function Faq({ content }: { content: FaqContent }) {
  const [open, setOpen] = useState<number | null>(0);
  const half = Math.ceil(content.items.length / 2);
  const columns = [content.items.slice(0, half), content.items.slice(half)];

  return (
    <section id="faq" aria-labelledby="faq-title" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading head={content} id="faq-title" />
        <Reveal className="mt-14 grid gap-4 lg:mt-16 lg:grid-cols-2 lg:items-start">
          {columns.map((items, c) => (
            <div key={c} className="flex flex-col gap-4">
              {items.map((item, i) => {
                const index = c * half + i;
                return (
                  <FaqItem
                    key={item.q}
                    q={item.q}
                    a={item.a}
                    open={open === index}
                    onToggle={() => setOpen(open === index ? null : index)}
                  />
                );
              })}
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
