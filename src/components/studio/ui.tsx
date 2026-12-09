import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const control =
  "min-h-11 w-full rounded-lg border border-line bg-surface-2 px-3 text-base text-fg outline-none placeholder:text-faint";

export function Btn({
  variant = "primary",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "quiet" }) {
  return (
    <button
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors duration-200 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:disabled:transform-none",
        variant === "primary" && "bg-accent text-accent-ink hover:bg-accent/90",
        variant === "ghost" && "border border-line bg-surface text-fg hover:border-line-strong",
        variant === "quiet" && "text-muted hover:bg-surface hover:text-fg",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-sm">
      <span className="font-medium text-fg">{label}</span>
      {children}
      {hint ? <span className="text-xs leading-relaxed text-faint">{hint}</span> : null}
    </label>
  );
}

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "accent" | "solid" }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-md px-2 text-xs font-semibold",
        tone === "accent" && "bg-accent/15 text-accent",
        tone === "solid" && "bg-accent text-accent-ink",
        tone === "muted" && "border border-line text-muted",
      )}
    >
      {children}
    </span>
  );
}

export function PageHead({ kicker, title, lede }: { kicker: string; title: string; lede: string }) {
  return (
    <header>
      <p className="text-xs font-semibold tracking-kicker text-accent uppercase">{kicker}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{lede}</p>
    </header>
  );
}
