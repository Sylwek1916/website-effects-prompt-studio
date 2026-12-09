import type { ReactNode } from "react";
import { Wordmark } from "./chrome";

export function PlainPage({ title, lede, children }: { title: string; lede: string; children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg text-fg">
      <a className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-accent-ink" href="#tresc">
        Przejdź do treści
      </a>
      <header className="flex items-center justify-between px-5 py-5">
        <a className="inline-flex min-h-11 items-center" href="/">
          <Wordmark />
        </a>
        <a className="inline-flex min-h-11 items-center text-sm text-muted" href="/">
          Kreator
        </a>
      </header>
      <main id="tresc" className="mx-auto w-full max-w-2xl px-5 pb-16">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">{lede}</p>
        {children ? <div className="mt-6 flex flex-col gap-4 text-sm leading-relaxed text-muted">{children}</div> : null}
      </main>
    </div>
  );
}
