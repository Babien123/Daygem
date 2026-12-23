import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import s from "./Button.module.css";

type Variant = "primary" | "accent" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

interface Common {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  className?: string;
  /** Stretch to the container width. */
  block?: boolean;
}

type AsButton = Common & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type AsLink = Common & { href: string; "aria-label"?: string; "data-testid"?: string };

export function Button(props: AsButton | AsLink) {
  const { variant = "secondary", size = "md", block, className, children } = props;
  const cls = [s.btn, s[variant], s[size], block && s.block, className].filter(Boolean).join(" ");
  if (props.href !== undefined) {
    return (
      <Link href={props.href} className={cls} aria-label={props["aria-label"]} data-testid={props["data-testid"]}>
        {children}
      </Link>
    );
  }
  const { variant: _v, size: _s, block: _b, className: _c, children: _ch, type = "button", ...rest } = props;
  return (
    <button type={type} className={cls} {...rest}>
      {children}
    </button>
  );
}
