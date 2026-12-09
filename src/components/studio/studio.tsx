import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bookmark, Check, Redo2, Shield, Undo2, Zap } from "lucide-react";
import { stepsFor } from "@/lib/studio/factory";
import { compose } from "@/lib/studio/engine";
import { VIEW_LABEL } from "@/lib/studio/labels";
import { useStudio } from "@/lib/studio/store";
import type { Project, View } from "@/lib/studio/types";
import { Wordmark } from "./chrome";
import { ContractView } from "./contract";
import { Dashboard, downloadProject } from "./dashboard";
import { PromptView } from "./prompt-view";
import { Btn } from "./ui";
import { VerifyView } from "./verify-view";
import { BriefView, ConstraintsView, EffectsView, MigrationBanner, StructureView } from "./wizard";

const HINT: Partial<Record<View, string>> = {
  brief: "Cel, język i model",
  effects: "Wybierz efekt",
  structure: "Sekcje i przypisania",
  constraints: "Tokeny i progi",
  prompt: "Złóż i skopiuj",
  verify: "Sprawdź wynik",
};

export function Studio() {
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const helpRef = useRef(false);
  helpRef.current = help;
  const view = useStudio((state) => state.view);
  const toast = useStudio((state) => state.toast);
  const setToast = useStudio((state) => state.setToast);
  const projects = useStudio((state) => state.projects);
  const activeId = useStudio((state) => state.activeId);
  const project = projects.find((item) => item.id === activeId) ?? null;

  useEffect(() => {
    void Promise.resolve(useStudio.persist.rehydrate());
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "s") {
        event.preventDefault();
        useStudio.getState().setToast("Zapisano w przeglądarce");
        return;
      }
      if (event.key === "Escape") {
        setHelp(false);
        return;
      }
      if (helpRef.current) return;
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable));
      if (typing) return;
      if (event.key === "?" ) {
        event.preventDefault();
        setHelp((open) => !open);
        return;
      }
      if (event.key === "/" && !meta) {
        event.preventDefault();
        useStudio.getState().setView("effects");
        window.setTimeout(() => {
          const field = document.getElementById("weps-effect-search");
          if (field instanceof HTMLInputElement) field.focus();
        }, 0);
        return;
      }
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) useStudio.getState().redo();
        else useStudio.getState().undo();
        return;
      }
      if (!event.altKey || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
      const state = useStudio.getState();
      const current = state.projects.find((item) => item.id === state.activeId);
      if (!current) return;
      const steps = stepsFor(current.mode);
      const index = steps.indexOf(state.view);
      const next = event.key === "ArrowRight" ? steps[index + 1] : steps[index - 1];
      if (!next) return;
      event.preventDefault();
      state.setView(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast, setToast]);

  const projectView = Boolean(project) && view !== "dashboard" && view !== "contract";

  return (
    <div className="min-h-screen bg-bg text-fg">
      <a className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-accent-ink" href="#tresc">
        Przejdź do treści
      </a>
      {view === "contract" ? (
        <div>
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <button onClick={() => useStudio.getState().setView("dashboard")}>
              <Wordmark />
            </button>
          </header>
          <main id="tresc" className="px-5 py-8">
            <ContractView />
          </main>
        </div>
      ) : null}
      {view !== "contract" && !projectView ? <Dashboard /> : null}
      {projectView && project ? <Workspace project={project} menu={menu} setMenu={setMenu} onHelp={() => setHelp(true)} /> : null}
      {view === "dashboard" ? (
        <button className="fixed bottom-4 left-4 z-40 min-h-11 rounded-full border border-line bg-surface px-4 text-sm text-fg" type="button" onClick={() => setHelp(true)}>
          Skróty
        </button>
      ) : null}
      {help ? <ShortcutHelp onClose={() => setHelp(false)} /> : null}
      {toast ? (
        <div role="status" aria-live="polite" className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-md rounded-xl border border-line bg-surface px-4 py-3 text-sm text-fg">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function Workspace({ project, menu, setMenu, onHelp }: { project: Project; menu: boolean; setMenu: (open: boolean) => void; onHelp: () => void }) {
  const view = useStudio((state) => state.view);
  const canUndo = useStudio((state) => state.past.length > 0);
  const canRedo = useStudio((state) => state.future.length > 0);
  const resolved = view === "structure" && project.mode === "single-effect" ? "effects" : view;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-bg/95 px-4 py-3 backdrop-blur lg:px-6">
        <button className="min-w-0" onClick={() => useStudio.getState().setView("dashboard")}>
          <Wordmark />
        </button>
        <div className="flex items-center gap-2">
          <button
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm text-muted disabled:opacity-40"
            disabled={!canUndo}
            onClick={() => useStudio.getState().undo()}
          >
            <Undo2 className="size-4" />
            Cofnij
          </button>
          <button
            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm text-muted disabled:opacity-40"
            disabled={!canRedo}
            onClick={() => useStudio.getState().redo()}
          >
            <Redo2 className="size-4" />
            Ponów
          </button>
          <button aria-label="Skróty klawiszowe" className="grid size-11 place-items-center rounded-lg text-sm text-muted" type="button" onClick={onHelp}>
            ?
          </button>
          {project.combinationOrigin ? (
            <button className="hidden min-h-11 rounded-lg px-2 text-sm text-muted sm:inline-flex" onClick={() => useStudio.getState().resetTemplate()}>
              Reset szablonu
            </button>
          ) : null}
          <span className="hidden text-xs text-faint sm:inline">Zapisano w przeglądarce</span>
          <a className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm text-accent" href="/wynik">
            Strona
          </a>
          <BudgetChip project={project} />
          <button
            className="hidden min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium sm:inline-flex"
            onClick={() => downloadProject(project)}
          >
            <Bookmark className="size-4 text-muted" />
            Eksport JSON
          </button>
          <button className="min-h-11 rounded-lg px-3 text-sm lg:hidden" onClick={() => setMenu(!menu)}>
            Kroki
          </button>
        </div>
      </header>
      <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <StepRail project={project} view={resolved} open={menu} onNavigate={() => setMenu(false)} />
        <div className="flex min-w-0 flex-col">
          <MobileSteps project={project} view={resolved} />
          <main id="tresc" className="px-4 py-6 pb-28 lg:px-8">
            <MigrationBanner project={project} />
            <div className={view === "brief" ? "" : "mt-4"}>
              {view === "brief" ? <BriefView project={project} /> : null}
              {view === "effects" || (view === "structure" && project.mode === "single-effect") ? <EffectsView project={project} /> : null}
              {view === "structure" && project.mode !== "single-effect" ? <StructureView project={project} /> : null}
              {view === "constraints" ? <ConstraintsView project={project} /> : null}
              {view === "prompt" ? <PromptView project={project} /> : null}
              {view === "verify" ? <VerifyView project={project} /> : null}
            </div>
          </main>
          <BottomBar project={project} view={resolved} />
        </div>
      </div>
    </div>
  );
}

function ShortcutHelp({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-bg/80 p-4" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="shortcuts-title" className="text-base font-semibold">
          Skróty
        </h2>
        <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
          <li>Ctrl lub Cmd + Z — cofnij</li>
          <li>Ctrl lub Cmd + Shift + Z — ponów</li>
          <li>Ctrl lub Cmd + S — zapis jest już w przeglądarce</li>
          <li>Alt + strzałki — poprzedni albo następny krok</li>
          <li>/ — szukaj efektu</li>
          <li>? — ten panel, Escape — zamknij</li>
        </ul>
        <button className="mt-4 min-h-11 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink" type="button" onClick={onClose}>
          Zamknij
        </button>
      </div>
    </div>
  );
}

function BudgetChip({ project }: { project: Project }) {
  const result = useMemo(() => compose(project), [project]);
  const max = project.globalConstraints.performanceBudget.maxTTIms || 1;
  const ratio = result.budget.midpointMs / max;
  const label = ratio < 0.5 ? "Niski" : ratio < 0.85 ? "Średni" : "Wysoki";
  return (
    <div className="hidden items-center gap-2 rounded-xl border border-line bg-surface px-3 py-1.5 sm:flex">
      <Shield className="size-4 text-accent" />
      <span className="leading-tight">
        <span className="block text-xs text-faint">Szacunek, nie pomiar</span>
        <span className="block text-sm font-medium text-fg">{label} · ±30%</span>
      </span>
      <span className="size-1.5 rounded-full bg-accent" />
    </div>
  );
}

function StepRail({ project, view, open, onNavigate }: { project: Project; view: View; open: boolean; onNavigate: () => void }) {
  const setView = useStudio((state) => state.setView);
  const steps = stepsFor(project.mode);
  const index = Math.max(0, steps.indexOf(view));
  return (
    <>
      {open ? <button aria-label="Zamknij kroki" className="fixed inset-0 z-30 bg-bg/70 lg:hidden" onClick={onNavigate} /> : null}
      <aside className={`${open ? "flex" : "hidden"} fixed inset-y-0 left-0 z-40 w-72 flex-col border-r border-line bg-bg px-4 py-6 lg:static lg:flex lg:w-auto`}>
        <p className="text-xs font-semibold tracking-kicker text-faint uppercase">
          Krok {index + 1} z {steps.length}
        </p>
        <ol className="mt-5 flex flex-col gap-1">
          {steps.map((step, stepIndex) => {
            const active = view === step;
            const done = stepIndex < index;
            return (
              <li key={step}>
                <button
                  className={`flex min-h-11 w-full items-center gap-3 rounded-2xl px-2 text-left ${active ? "bg-surface" : ""}`}
                  onClick={() => {
                    setView(step);
                    onNavigate();
                  }}
                >
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                      active ? "bg-accent text-accent-ink" : done ? "bg-accent/20 text-accent" : "bg-surface-2 text-faint"
                    }`}
                  >
                    {done ? <Check className="size-3.5" /> : stepIndex + 1}
                  </span>
                  <span>
                    <span className={`block text-sm font-medium ${active ? "text-accent" : "text-fg"}`}>{VIEW_LABEL[step]}</span>
                    <span className="block text-xs text-faint">{HINT[step]}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-auto rounded-2xl border border-line bg-surface p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-fg">
            <Zap className="size-4 text-accent" />
            Potrzebujesz inspiracji?
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">Kombinacje to gotowe zestawy. Kopiują się do projektu i nie żyją dalej jako referencja.</p>
          <button
            className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-fg"
            onClick={() => {
              useStudio.getState().close();
              onNavigate();
            }}
          >
            Wróć do startu
          </button>
        </div>
      </aside>
    </>
  );
}

function MobileSteps({ project, view }: { project: Project; view: View }) {
  const setView = useStudio((state) => state.setView);
  const steps = stepsFor(project.mode);
  return (
    <div className="flex gap-2 overflow-x-auto border-b border-line px-4 py-2 lg:hidden">
      {steps.map((step, stepIndex) => (
        <button
          key={step}
          className={`min-h-11 shrink-0 rounded-lg px-3 text-sm ${view === step ? "bg-accent text-accent-ink" : "text-muted"}`}
          onClick={() => setView(step)}
        >
          {stepIndex + 1}. {VIEW_LABEL[step]}
        </button>
      ))}
    </div>
  );
}

function BottomBar({ project, view }: { project: Project; view: View }) {
  const setView = useStudio((state) => state.setView);
  const setToast = useStudio((state) => state.setToast);
  const steps = stepsFor(project.mode);
  const index = Math.max(0, steps.indexOf(view));
  const prev = steps[index - 1];
  const next = steps[index + 1];
  const hard = useMemo(() => compose(project).diagnostics.filter((item) => item.severity === "hard"), [project]);
  const skipTarget = steps.includes("prompt") && steps.indexOf(view) < steps.indexOf("prompt") - 0 && next !== "prompt" && view !== "prompt" ? "prompt" : null;
  const goNext = () => {
    if (!next) return;
    if (view === "brief" && !project.brief.goal.trim()) {
      setToast("Dopisz cel. Jedno zdanie wystarczy.");
      return;
    }
    if (view === "structure" && hard.length > 0) {
      setToast(hard[0]?.message ?? "Są twarde braki. Uzupełnij je albo pomiń do promptu.");
      return;
    }
    setView(next);
  };
  return (
    <footer className="sticky bottom-0 z-20 border-t border-line bg-bg/95 px-4 py-3 pr-24 backdrop-blur lg:px-8 lg:pr-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Btn variant="ghost" data-testid="back" disabled={!prev} onClick={() => prev && setView(prev)}>
          <ArrowLeft className="size-4" />
          Wstecz
        </Btn>
        {view === "effects" ? (
          <p className="hidden text-center text-sm text-accent sm:block">
            {project.selections.length} w palecie · {project.sections.reduce((sum, section) => sum + section.effects.length, 0)} na stronie
          </p>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          {skipTarget ? (
            <Btn
              variant="ghost"
              onClick={() => {
                if (hard.length > 0) setToast("Pomiń nie uzupełnia braków. Kopiowanie promptu zostanie wstrzymane.");
                setView("prompt");
              }}
            >
              <span className="sm:hidden">Do promptu</span>
              <span className="hidden sm:inline">Pomiń do promptu</span>
            </Btn>
          ) : null}
          <Btn data-testid="next" disabled={!next} onClick={goNext}>
            Dalej
            <ArrowRight className="size-4" />
          </Btn>
        </div>
      </div>
    </footer>
  );
}
