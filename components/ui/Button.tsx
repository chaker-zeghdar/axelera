import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Magnetic } from "./Magnetic";

export type ButtonVariant = "navy" | "primary" | "white" | "glass" | "soft";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  navy: "bg-navy text-white hover:bg-deep shadow-[0_14px_30px_-14px_rgba(16,27,115,.7)]",
  primary: "bg-primary text-white hover:bg-deep shadow-[0_14px_30px_-14px_rgba(8,127,209,.8)]",
  white: "bg-white text-navy hover:bg-light shadow-[0_18px_40px_-18px_rgba(16,27,115,.6)]",
  glass: "glass-dark text-white hover:bg-white/25",
  soft: "bg-light text-navy hover:bg-white",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-5 text-sm gap-2",
  md: "h-12 px-6 text-[15px] gap-2.5",
  lg: "h-14 px-7 text-base gap-3",
};

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Follow the pointer slightly on hover. Use on primary CTAs only. */
  magnetic?: boolean;
  className?: string;
  children: ReactNode;
}

type AnchorProps = BaseProps & { href: string } & Omit<
    AnchorHTMLAttributes<HTMLAnchorElement>,
    keyof BaseProps | "href"
  >;
type NativeButtonProps = BaseProps & { href?: undefined } & Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    keyof BaseProps
  >;

export type ButtonProps = AnchorProps | NativeButtonProps;

export function buttonClasses(variant: ButtonVariant = "navy", size: ButtonSize = "md") {
  return cn(
    "inline-flex select-none items-center justify-center whitespace-nowrap rounded-full font-bold",
    "transition-[background-color,box-shadow,transform] duration-300 ease-brand",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    variants[variant],
    sizes[size],
  );
}

/** Pill button. Renders an <a> when `href` is set, otherwise a <button>. */
export function Button(props: ButtonProps) {
  const { variant = "navy", size = "md", magnetic = false, className, children } = props;
  const classes = cn(buttonClasses(variant, size), className);

  let element: ReactNode;
  if (props.href !== undefined) {
    const { variant: _v, size: _s, magnetic: _m, className: _c, children: _ch, ...rest } = props;
    element = (
      <a {...rest} className={classes}>
        {children}
      </a>
    );
  } else {
    const {
      variant: _v,
      size: _s,
      magnetic: _m,
      className: _c,
      children: _ch,
      type = "button",
      ...rest
    } = props;
    element = (
      <button {...rest} type={type} className={classes}>
        {children}
      </button>
    );
  }

  return magnetic ? <Magnetic>{element}</Magnetic> : element;
}
