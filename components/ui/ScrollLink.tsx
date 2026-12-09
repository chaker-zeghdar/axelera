"use client";

import type { MouseEvent, ReactNode } from "react";
import { useScrollToSection } from "@/lib/useScrollToSection";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";

interface ScrollLinkProps {
  /** Target section id (without #). */
  to: string;
  children: ReactNode;
  className?: string;
  /** Render as a pill Button with this variant; plain link when omitted. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  magnetic?: boolean;
}

/** In-page link that smooth-scrolls (Lenis) and moves focus; works as a normal anchor without JS. */
export function ScrollLink({ to, children, className, variant, size, magnetic }: ScrollLinkProps) {
  const scrollTo = useScrollToSection();
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    scrollTo(to);
  };
  if (variant) {
    return (
      <Button
        href={`#${to}`}
        onClick={onClick}
        variant={variant}
        size={size}
        magnetic={magnetic}
        className={className}
      >
        {children}
      </Button>
    );
  }
  return (
    <a href={`#${to}`} onClick={onClick} className={className}>
      {children}
    </a>
  );
}
