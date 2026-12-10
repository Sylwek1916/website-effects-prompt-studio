import { useEffect, useRef, useState } from "react";
import { Globe, Layers, PenLine, Plus, Sparkles } from "lucide-react";
import { COMBINATIONS, STARTERS } from "@/lib/studio/catalog";
import { MODE_LABEL, STATUS_LABEL } from "@/lib/studio/labels";
import { useStudio } from "@/lib/studio/store";
import type { Mode, Project } from "@/lib/studio/types";
import { Mark, Wordmark } from "./chrome";
import { Btn, control } from "./ui";

export function downloadProject(project: Project) {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safe = project.metadata.name.replace(/[^\w\dąćęłńóśźżĄĆĘŁŃÓŚŹŻ -]+/g, "").trim() || "projekt";
  link.href = url;
  link.download = `${safe}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function ago(iso: string) {
  const delta = Date.now() - new Date(iso).getTime();
  const min = Math.max(0, Math.round(delta / 60000));
  if (min < 1) return "przed chwilą";
  if (min < 60) return `${min} min temu`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} godz. temu`;
  const days = Math.round(hours / 24);
  if (days === 1) return "wczoraj";
  if (days < 14) return `${days} dni temu`;
  return new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium" }).format(new Date(iso));
}

const CARDS: { mode: Mode; title: string; hint: string; icon: typeof Globe }[] = [
  { mode: "full-page", title: "Pełna strona", hint: "Efekty na całą stronę, od briefu do promptu.", icon: Globe },
  { mode: "single-effect", title: "Pojedynczy efekt", hint: "Jeden efekt, jedna scena, prompt testowy.", icon: Sparkles },
  { mode: "from-combination", title: "Z kombinacji", hint: "Gotowy zestaw skopiowany do nowego projektu.", icon: Layers },
  { mode: "extend-existing", title: "Rozszerzenie", hint: "Dokleja efekty do istniejącej strony. Nie przepisuje jej.", icon: PenLine },
];

export function Dashboard({ onHelp }: { onHelp?: () => void }) {
  const projects = useStudio((state) => state.projects);
  const create = useStudio((state) => state.create);
  const loadSample = useStudio((state) => state.loadSample);
  const open = useStudio((state) => state.open);
  const remove = useStudio((state) => state.remove);
  const duplicate = useStudio((state) => state.duplicate);
  const archive = useStudio((state) => state.archive);
  const restore = useStudio((state) => state.restore);
  const importJson = useStudio((state) => state.importJson);
  const setView = useStudio((state) => state.setView);
  const [comboOpen, setComboOpen] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const renameProject = useStudio((state) => state.renameProject);
  const favorites = useStudio((state) => state.favorites);
  const toggleFavorite = useStudio((state) => state.toggleFavorite);
  const saveAsTemplate = useStudio((state) => state.saveAsTemplate);
  const [list, setList] = useState<"all" | "favorites">("all");
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (comboOpen) scrollToId("kombinacje");
  }, [comboOpen]);
  const listed = list === "favorites" ? projects.filter((project) => favorites.includes(project.id)) : projects;
  const recent = showAll ? listed : listed.slice(0, 6);

  const scrollToId = (id: string) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const start = (mode: Mode) => {
    if (mode === "from-combination") {
      setComboOpen(true);
      return;
    }
    create(mode);
  };

  return (
    <div className="min-h-screen bg-bg">
      <header className="flex items-center justify-between gap-3 px-5 py-5 lg:px-8">
        <Wordmark />
        <nav aria-label="Nawigacja" className="flex flex-wrap items-center justify-end gap-1">
          <button className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-muted hover:text-fg" onClick={() => setView("contract")}>
            Kontrakt
          </button>
          <a className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-muted hover:text-fg" href="/wynik">
            Przykład
          </a>
          <a className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-muted hover:text-fg" href="/prywatnosc">
            Prywatność
          </a>
          {onHelp ? (
            <button className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-muted hover:text-fg" type="button" onClick={onHelp}>
              Skróty
            </button>
          ) : null}
        </nav>
      </header>
      <main id="tresc" className="mx-auto w-full max-w-6xl px-5 py-12 lg:px-8 lg:py-16">
        <section className="max-w-3xl">
          <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-fg sm:text-5xl lg:text-6xl lg:leading-[1.05]">
            Zbuduj efekt dla swojej strony
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Wybierasz efekty i dostajesz jeden prompt, który wklejasz do modelu.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Btn className="px-5 shadow-[0_10px_25px_rgba(0,0,0,0.2)]" onClick={() => scrollToId("szablony")}>
              Zacznij od szablonu
            </Btn>
            <Btn variant="ghost" className="px-5" data-testid="new-project" onClick={() => start("full-page")}>
              <Plus className="size-4" />
              Stwórz pierwszy prompt
            </Btn>
          </div>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted" title="Hash to skrót zapisanych wyborów. Nie jest losowy.">
            Nic tu nie jest losowe. Ten sam zestaw wyborów daje zawsze ten sam prompt. Hash to skrót tego zestawu.
          </p>
        </section>

        {projects.length === 0 ? (
          <section className="glass mt-12 max-w-xl rounded-3xl px-6 py-8" aria-label="Pusty stan">
            <span className="grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent" aria-hidden="true">
              <Sparkles className="size-7" />
            </span>
            <h2 className="mt-5 text-2xl font-semibold text-fg">Tu zaczniesz pierwszy projekt</h2>
            <p className="mt-2 text-base leading-relaxed text-muted">
              Wybierz efekty z listy poniżej lub wczytaj gotowy szablon, aby zobaczyć, jak to działa.
            </p>
            <Btn className="mt-6" onClick={() => scrollToId("szablony")}>
              Wybierz szablon
            </Btn>
          </section>
        ) : null}

        <section id="szablony" className="mt-16 scroll-mt-8">
          <h2 className="text-2xl font-semibold text-fg">Szablony</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Pięć gotowych układów. Użyj kopiuje zestaw do nowego projektu. Późniejsza zmiana szablonu go nie ruszy.
          </p>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            <StarterList onUse={(id) => create("from-combination", id)} />
          </ul>
        </section>

        <section className="mt-16">
          <h2 className="text-2xl font-semibold text-fg">Od czego zacząć</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">Cztery drogi. Każda otwiera projekt i zostawia go w tej przeglądarce.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.mode}
                  data-testid={`mode-${card.mode}`}
                  onClick={() => start(card.mode)}
                  title={card.hint}
                  className="glass lift min-h-11 rounded-2xl p-5 text-left"
                >
                  <Icon className="size-6 text-accent" aria-hidden="true" />
                  <span className="mt-6 block text-base font-semibold text-fg">{card.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted">{card.hint}</span>
                </button>
              );
            })}
          </div>
          {comboOpen ? (
            <div id="kombinacje" className="glass mt-6 scroll-mt-8 rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-base font-medium">Wybierz kombinację</h3>
                <Btn variant="quiet" onClick={() => setComboOpen(false)}>
                  Zamknij
                </Btn>
              </div>
              <p className="mb-3 text-sm text-muted">Szablon jest kopiowany. Późniejsza zmiana kombinacji go nie ruszy.</p>
              <div className="grid gap-3 md:grid-cols-2">
                {COMBINATIONS.map((combo) => (
                  <button
                    key={combo.id}
                    data-testid={`combo-${combo.id}`}
                    onClick={() => create("from-combination", combo.id)}
                    className="min-h-11 rounded-xl border border-line bg-surface/80 p-4 text-left hover:border-accent"
                  >
                    <span className="font-medium text-fg">{combo.name}</span>
                    <span className="mt-1 block text-sm text-muted">{combo.description}</span>
                    <span className="mt-2 block text-xs text-muted">
                      {combo.industry} · {combo.version}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="mt-16" aria-label="Projekty">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold text-fg">Twoje projekty</h2>
            {projects.length > 6 ? (
              <button className="min-h-11 text-sm font-medium text-accent" onClick={() => setShowAll((value) => !value)}>
                {showAll ? "Mniej" : "Wszystkie"}
              </button>
            ) : (
              <span className="text-sm text-muted">{projects.length}</span>
            )}
          </div>
          {projects.length > 0 ? (
            <ul className="grid gap-3 md:grid-cols-2">
              <li className="flex gap-2 md:col-span-2">
                <button
                  aria-pressed={list === "all"}
                  className={`min-h-11 rounded-lg px-3 text-sm ${list === "all" ? "bg-accent text-accent-ink" : "text-muted"}`}
                  onClick={() => setList("all")}
                >
                  Wszystkie
                </button>
                <button
                  aria-pressed={list === "favorites"}
                  className={`min-h-11 rounded-lg px-3 text-sm ${list === "favorites" ? "bg-accent text-accent-ink" : "text-muted"}`}
                  onClick={() => setList("favorites")}
                >
                  Ulubione
                </button>
              </li>
              {recent.length === 0 ? (
                <li className="rounded-2xl border border-line bg-surface px-4 py-4 text-sm text-muted md:col-span-2">
                  Brak ulubionych. Gwiazdka przy projekcie zostawia go na tej liście.
                </li>
              ) : null}
              {recent.map((project) => (
                <li key={project.id} className="glass lift rounded-2xl">
                  <div className="flex items-center gap-3 px-3 py-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-accent">
                      <Mark className="size-4" />
                    </span>
                    <button className="min-h-11 min-w-0 flex-1 text-left" onClick={() => open(project.id)}>
                      <span className="block truncate text-sm font-medium text-fg">{project.metadata.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {ago(project.metadata.updatedAt)} · {MODE_LABEL[project.mode]}
                      </span>
                    </button>
                    <button
                      aria-label={favorites.includes(project.id) ? "Usuń z ulubionych" : "Dodaj do ulubionych"}
                      title={favorites.includes(project.id) ? "Usuń z ulubionych" : "Dodaj do ulubionych"}
                      className={`grid size-11 place-items-center rounded-lg ${favorites.includes(project.id) ? "text-accent" : "text-muted"}`}
                      onClick={() => toggleFavorite(project.id)}
                    >
                      ★
                    </button>
                    <button
                      aria-label="Akcje projektu"
                      title="Akcje projektu"
                      className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg"
                      onClick={() => {
                        setConfirmId(null);
                        setNameDraft(project.metadata.name);
                        setMenuId(menuId === project.id ? null : project.id);
                      }}
                    >
                      Więcej
                    </button>
                  </div>
                  {menuId === project.id ? (
                    <div className="flex flex-col gap-2 border-t border-line px-3 py-3">
                      <label className="text-sm text-muted">
                        Nazwa
                        <input className={`${control} mt-1`} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} />
                      </label>
                      <div className="flex flex-wrap gap-1">
                        <Btn variant="quiet" onClick={() => renameProject(project.id, nameDraft)}>
                          Zmień nazwę
                        </Btn>
                        <Btn variant="quiet" onClick={() => open(project.id)}>
                          Otwórz
                        </Btn>
                        <Btn variant="quiet" onClick={() => duplicate(project.id)}>
                          Wariant
                        </Btn>
                        <Btn variant="quiet" onClick={() => saveAsTemplate(project.id)}>
                          Jako szablon
                        </Btn>
                        <Btn variant="quiet" onClick={() => downloadProject(project)}>
                          Eksport
                        </Btn>
                        <Btn variant="quiet" onClick={() => (project.status === "archived" ? restore(project.id) : archive(project.id))}>
                          {project.status === "archived" ? "Przywróć" : "Archiwizuj"}
                        </Btn>
                        <Btn
                          variant="quiet"
                          onClick={() => {
                            if (confirmId !== project.id) {
                              setConfirmId(project.id);
                              return;
                            }
                            remove(project.id);
                            setConfirmId(null);
                            setMenuId(null);
                          }}
                        >
                          {confirmId === project.id ? "Potwierdź usunięcie" : "Usuń"}
                        </Btn>
                        <span className="px-2 py-2 text-sm text-muted">{STATUS_LABEL[project.status]}</span>
                      </div>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Lista jest pusta, dopóki nie zapiszesz projektu.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn variant="ghost" onClick={() => fileRef.current?.click()}>
              Import JSON
            </Btn>
            <Btn variant="quiet" data-testid="sample-migration" onClick={loadSample}>
              Przykład migracji v1
            </Btn>
            <input
              ref={fileRef}
              className="sr-only"
              type="file"
              hidden
              accept="application/json"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void file.text().then(importJson);
                event.target.value = "";
              }}
            />
          </div>
        </section>
      </main>
    </div>
  );
}

function StarterList({ onUse }: { onUse: (id: string) => void }) {
  return (
    <>
      {STARTERS.map((starter) => {
        const combo = COMBINATIONS.find((item) => item.id === starter.id);
        if (!combo) return null;
        return (
          <li key={combo.id} className="glass lift rounded-2xl p-5">
            <p className="text-lg font-semibold text-fg">{starter.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{combo.description}</p>
            {combo.blocked ? <p className="mt-2 text-sm text-fg">{combo.blockedMessage}</p> : null}
            <Btn className="mt-4" variant="ghost" disabled={Boolean(combo.blocked)} onClick={() => onUse(combo.id)}>
              {combo.blocked ? "Zablokowany" : "Użyj"}
            </Btn>
          </li>
        );
      })}
    </>
  );
}

