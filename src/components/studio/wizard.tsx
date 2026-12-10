import { useEffect, useMemo, useState } from "react";
import { activeCatalog, resolveRecord } from "@/lib/studio/catalog";
import { applyMigration, compose, derive, diffLines, migrationProposal } from "@/lib/studio/engine";
import {
  AMBITION_LABEL,
  CATEGORY_LABEL,
  DONOT_LABEL,
  GROUP_LABEL,
  INTENSITY_LABEL,
  MOBILE_LABEL,
  MODEL_LABEL,
  PRIORITY_LABEL,
  SECTION_LABEL,
  SECTION_STATUS_LABEL,
  STACK_OPTIONS,
  TRIGGER_LABEL,
} from "@/lib/studio/labels";
import { applicableDecisions, choiceId } from "@/lib/studio/decisions";
import { useStudio } from "@/lib/studio/store";
import type { Cost, DoNotCategory, Intensity, Project, SectionType } from "@/lib/studio/types";
import { Check, GripVertical, Home, Image as ImageIcon, Layers, Mail, Plus, User, X } from "lucide-react";
import { CostBadge, EFFECT_LINE, IntensityMeter, effectArt } from "./chrome";
import { Btn, control, Field, PageHead, Pill } from "./ui";

const SECTION_TYPES = Object.keys(SECTION_LABEL) as SectionType[];
const SECTION_BLURB: Partial<Record<SectionType, string>> = {
  hero: "Nagłówek i wezwanie do działania",
  about: "Kim jesteśmy i co robimy",
  features: "Co jest w środku",
  gallery: "Prace i kadry",
  pricing: "Cennik",
  cta: "Wezwanie",
  contact: "Kontakt i dojazd",
  footer: "Linki i stopka",
  stage: "Scena testowa",
  custom: "Własna sekcja",
};
const GOAL_HINTS = [
  "Strona jednej usługi. Hero, oferta i kontakt.",
  "Wizytówka: jeden efekt na hero, reszta spokojna.",
  "Landing produktu: tytuł, cechy i wezwanie.",
];
const CATALOG = activeCatalog();

export function Consequences({ project }: { project: Project }) {
  const result = useMemo(() => compose(project), [project]);
  const hard = result.diagnostics.filter((item) => item.severity === "hard").length;
  const soft = result.blocking.filter((item) => item.severity === "soft").length;
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3 text-sm">
      <p className="leading-relaxed text-muted">
        Konsekwencje przed promptem. Szacunek TTI {result.budget.lowMs}–{result.budget.highMs} ms (środek {result.budget.midpointMs}).{" "}
        {result.budget.uncertainty}, nie pomiar.
      </p>
      <p className="mt-2 text-fg">
        {hard} twarde · {soft} miękkie bez akceptacji · {result.tokenEstimate} tokenów orientacyjnie
      </p>
    </div>
  );
}

export function MigrationBanner({ project }: { project: Project }) {
  const proposal = migrationProposal(project);
  const apply = useStudio((state) => state.applyCatalogMigration);
  const defer = useStudio((state) => state.deferMigration);
  const reopen = useStudio((state) => state.reopenMigration);
  if (!proposal) return null;
  if (project.migrationDeferred) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
        <p className="text-muted">
          Katalog projektu: v{proposal.from}. Aktualny: v{proposal.to}. Migracja odłożona.
        </p>
        <Btn variant="ghost" onClick={reopen}>
          Pokaż propozycję
        </Btn>
      </div>
    );
  }
  return (
    <section className="rounded-xl border border-accent bg-surface p-4">
      <h2 className="text-base font-medium text-fg">Migracja katalogu</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{proposal.summary}</p>
      <ul className="mt-3 flex flex-col gap-2">
        {proposal.changes.map((change) => (
          <li key={change.effectId} className="rounded-xl bg-surface-2 px-3 py-3 text-sm">
            <span className="font-medium text-fg">
              {change.name} {change.fromVersion} → {change.toVersion} ({change.kind})
            </span>
            <span className="mt-1 block text-muted">{change.detail}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">
        Nic nie zmienia się samo. Poniżej jest różnica tekstu promptu, nie tylko numer wersji. Stare hashe w historii zostają.
      </p>
      <MigrationDiff project={project} />
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn data-testid="apply-migration" onClick={apply}>
          Zastosuj migrację
        </Btn>
        <Btn variant="ghost" onClick={defer}>
          Zostaw katalog v{proposal.from}
        </Btn>
      </div>
    </section>
  );
}

function MigrationDiff({ project }: { project: Project }) {
  const current = useMemo(() => compose(project), [project]);
  const next = useMemo(() => compose(applyMigration(project, "preview").project), [project]);
  const lines = useMemo(() => diffLines(current.prompt, next.prompt).filter((line) => line.op !== "eq").slice(0, 24), [current.prompt, next.prompt]);
  if (current.promptHash === next.promptHash) {
    return <p className="mt-3 text-sm text-muted">Tekst promptu się nie zmieni. Podniesie się tylko catalogVersion, więc hash i tak będzie inny.</p>;
  }
  return (
    <div className="mt-3">
      <p className="text-xs text-faint">
        Hash teraz {current.promptHash.slice(0, 12)} → po migracji {next.promptHash.slice(0, 12)}
      </p>
      <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-bg p-3 font-mono text-xs leading-relaxed">
        {lines.length === 0 ? "Brak różnic w liniach." : null}
        {lines.map((line, index) => (
          <div key={`${line.op}-${index}`} className={line.op === "add" ? "text-accent" : "text-faint"}>
            {line.op === "add" ? "+ " : "− "}
            {line.text}
          </div>
        ))}
      </pre>
    </div>
  );
}

export function BriefView({ project }: { project: Project }) {
  const rename = useStudio((state) => state.rename);
  const patchBrief = useStudio((state) => state.patchBrief);
  const brief = project.brief;
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <PageHead kicker="Krok 1" title="Brief" lede="Cel i język trafiają do promptu dosłownie. Puste pola nie są uzupełniane." />
      <Field label="Nazwa projektu">
        <input className={control} value={project.metadata.name} onChange={(event) => rename(event.target.value)} />
      </Field>
      <Field label="Cel" hint="Jedno zdanie. Bez tego Dalej nie puszcza dalej.">
        <textarea className={`${control} min-h-24 py-3`} value={brief.goal} onChange={(event) => patchBrief({ goal: event.target.value })} />
      </Field>
      <p className="text-xs text-faint">{brief.goal.length} znaków</p>
      <div className="flex flex-col gap-2">
        <p className="text-xs text-faint">Podpowiedzi zastępują cel. Nie dopisują nic same.</p>
        <div className="flex flex-wrap gap-2">
          {GOAL_HINTS.map((hint) => (
            <button key={hint} className="min-h-11 rounded-full border border-line px-3 text-left text-xs text-muted" type="button" onClick={() => patchBrief({ goal: hint })}>
              {hint}
            </button>
          ))}
        </div>
      </div>
      {!brief.goal.trim() ? (
        <p className="rounded-xl border border-accent/40 bg-surface px-4 py-3 text-sm text-muted">
          Cel jest pusty. Dalej tu zostaje. Pomiń do promptu nadal skacze, ale kopiowanie poczeka na to zdanie.
        </p>
      ) : null}
      <Field label="Kontekst">
        <textarea
          className={`${control} min-h-24 py-3`}
          value={brief.businessContext}
          onChange={(event) => patchBrief({ businessContext: event.target.value })}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Język strony">
          <input className={control} value={brief.pageLanguage} onChange={(event) => patchBrief({ pageLanguage: event.target.value })} />
        </Field>
        <Field label="Język treści w prompcie" hint="Nagłówki bloków zostają po angielsku. To język tekstu dla ludzi.">
          <select className={control} value={brief.promptLanguage} onChange={(event) => patchBrief({ promptLanguage: event.target.value })}>
            <option value="pl">Polski</option>
            <option value="en">English</option>
          </select>
        </Field>
        <Field label="Model docelowy" hint="Universal oznacza WebGL jako częściowy. To informacja w prompcie, nie blokada. Blokuje tylko brak wsparcia.">
          <select className={control} value={brief.targetModel} onChange={(event) => patchBrief({ targetModel: event.target.value as Project["brief"]["targetModel"] })}>
            {Object.entries(MODEL_LABEL).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ambicja" hint="Ustawia domyślną intensywność nowych efektów. Nie dopisuje efektów.">
          <select className={control} value={brief.ambition} onChange={(event) => patchBrief({ ambition: event.target.value as Project["brief"]["ambition"] })}>
            {Object.entries(AMBITION_LABEL).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Stack">
        <select className={control} value={brief.stack} onChange={(event) => patchBrief({ stack: event.target.value })}>
          {STACK_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      {project.mode === "extend-existing" ? (
        <Field label="Czego nie ruszać" hint="Trafia do INTEGRATION RULES. Puste pole zostawia reguły ogólne.">
          <textarea className={`${control} min-h-28 py-3`} value={brief.stackNotes} onChange={(event) => patchBrief({ stackNotes: event.target.value })} />
        </Field>
      ) : null}
      <Consequences project={project} />
    </div>
  );
}

export function EffectsView({ project }: { project: Project }) {
  const toggle = useStudio((state) => state.toggleEffect);
  const setPriority = useStudio((state) => state.setEffectPriority);
  const setIntensity = useStudio((state) => state.setPaletteIntensity);
  const moveInstance = useStudio((state) => state.moveInstance);
  const patchInstance = useStudio((state) => state.patchInstance);
  const [kind, setKind] = useState<"all" | "skill" | "reference">("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [mobile, setMobile] = useState<"all" | Cost>("all");
  const [drafts, setDrafts] = useState<Record<string, Intensity>>({});
  const selected = new Set(project.selections.map((item) => item.effectId));
  const cards = CATALOG.filter((effect) => {
    const hay = `${effect.name} ${effect.description} ${effect.skill.name} ${effect.skill.source} ${effect.skill.stack}`.toLowerCase();
    if (query && !hay.includes(query.toLowerCase())) return false;
    if (kind !== "all" && effect.skill.kind !== kind) return false;
    if (category !== "all" && effect.category !== category) return false;
    if (mobile !== "all" && effect.perfCost.mobile !== mobile) return false;
    return true;
  });
  const stage = project.sections[0];
  const stepCount = project.mode === "single-effect" ? 5 : 6;
  const placedNow = project.sections.reduce((sum, section) => sum + section.effects.length, 0);
  const keptNow = [...derive(project, project.tier).main, ...derive(project, project.tier).appendix].reduce((sum, section) => sum + section.effects.length, 0);

  const levelOf = (id: string): Intensity => {
    const live = project.sections.flatMap((section) => section.effects).find((item) => item.effectId === id);
    return live?.intensity ?? project.selections.find((item) => item.effectId === id)?.intensity ?? drafts[id] ?? "standard";
  };

  const cycle = (id: string) => {
    const order: Intensity[] = ["subtle", "standard", "strong"];
    const next = order[(order.indexOf(levelOf(id)) + 1) % order.length] ?? "standard";
    if (selected.has(id)) setIntensity(id, next);
    else setDrafts((current) => ({ ...current, [id]: next }));
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHead
        kicker={`Krok 2 z ${stepCount}`}
        title="Wybór efektów"
        lede={
          project.mode === "single-effect"
            ? "Jeden efekt, jedna scena testowa."
            : "Zaznaczenie kładzie efekt jako must na pasującej sekcji i omija twardy konflikt. Opcjonalny ustawiasz sam: tier 2 go zdejmuje."
        }
      />
      <p className="text-sm text-muted">
        W prompcie na tym tierze: {keptNow} z {placedNow}.{" "}
        {keptNow < placedNow ? "Reszta jest opcjonalna albo leży na sekcji, którą ten tier zdejmuje." : "Nic nie odpada."}
      </p>
      <div className="flex gap-2 overflow-x-auto">
        {(
          [
            ["all", "Wszystkie"],
            ["skill", "Skille"],
            ["reference", "Wzorce"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-medium ${kind === value ? "bg-accent text-accent-ink" : "border border-line text-muted"}`}
            onClick={() => setKind(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <input id="weps-effect-search" className={control} placeholder="Szukaj efektu" value={query} onChange={(event) => setQuery(event.target.value)} />
        <select className={control} value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="all">Wszystkie kategorie</option>
          {[...new Set(CATALOG.map((effect) => effect.category))].map((item) => (
            <option key={item} value={item}>
              {CATEGORY_LABEL[item]}
            </option>
          ))}
        </select>
        <select className={control} value={mobile} onChange={(event) => setMobile(event.target.value as "all" | Cost)}>
          <option value="all">Koszt mobile</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((effect) => {
          const on = selected.has(effect.id);
          const host = project.sections.find((section) => section.effects.some((item) => item.effectId === effect.id));
          const instance = host?.effects.find((item) => item.effectId === effect.id);
          const priority = project.selections.find((item) => item.effectId === effect.id)?.priority;
          const level = levelOf(effect.id);
          return (
            <article key={effect.id} className={`flex flex-col rounded-2xl border bg-surface p-3 ${on ? "fx-on" : "border-line"}`}>
              <div className="flex items-start justify-between gap-2 px-1">
                <button data-testid={`effect-${effect.id}`} className="flex min-h-11 items-center gap-2 text-left" onClick={() => toggle(effect.id, level)}>
                  {on ? <Check className="size-4 text-accent" /> : <span className="size-4" />}
                  <span className="text-sm font-semibold text-fg">{effect.name}</span>
                </button>
                <button
                  aria-label={on ? "Odznacz efekt" : "Zaznacz efekt"}
                  className={`grid size-5 place-items-center rounded border ${on ? "border-accent bg-accent text-accent-ink" : "border-line-strong bg-bg"}`}
                  onClick={() => toggle(effect.id, level)}
                >
                  {on ? <Check className="size-3" /> : null}
                </button>
              </div>
              <button className="mt-2 overflow-hidden rounded-xl" onClick={() => toggle(effect.id, level)}>
                <img src={effectArt(effect.id)} alt="" width={640} height={360} loading="lazy" className="aspect-video w-full object-cover" />
              </button>
              <div className="flex flex-col">
              <p className="mt-3 px-1 text-sm leading-relaxed text-muted">{effect.description}</p>
              <p className="mt-2 px-1 text-xs leading-relaxed text-faint">
                {effect.skill.kind === "skill" ? "Skill" : "Wzorzec"}: {effect.skill.name}. {effect.skill.stack}
              </p>
              <details className="px-1 text-xs leading-relaxed text-faint">
                <summary className="flex min-h-11 cursor-pointer items-center text-muted">Reguły w prompcie</summary>
                <ul className="flex flex-col gap-1 pb-1">
                  {effect.skill.rules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              </details>
              {on && project.mode !== "single-effect" ? (
                <p className={`mt-2 px-1 text-xs font-medium ${host ? "text-faint" : "text-accent"}`}>
                  {host ? `Na sekcji ${SECTION_LABEL[host.type]}` : "W palecie, nie na stronie"}
                  {priority === "optional" && project.tier >= 2 ? " · wypada z tego tieru" : ""}
                  {host && host.status !== "must-have" && project.tier >= 3 ? " · sekcja wypada od tieru 3" : ""}
                </p>
              ) : null}
              {on && instance && project.mode !== "single-effect" ? (
                <select
                  className={`${control} mt-2`}
                  aria-label={`Sekcja dla ${effect.name}`}
                  value={host?.id ?? ""}
                  onChange={(event) => moveInstance(instance.instanceId, event.target.value)}
                >
                  {project.sections
                    .slice()
                    .sort((a, b) => a.order - b.order)
                    .map((section) => {
                      const clash = section.effects.some((other) => {
                        if (other.effectId === effect.id) return false;
                        const otherRecord = resolveRecord(other.effectId, other.effectVersion);
                        const rules = [
                          ...effect.conflicts.filter((rule) => rule.withEffectId === other.effectId && rule.severity === "hard" && rule.condition === "same-section"),
                          ...(otherRecord?.conflicts.filter((rule) => rule.withEffectId === effect.id && rule.severity === "hard" && rule.condition === "same-section") ?? []),
                        ];
                        return rules.length > 0;
                      });
                      return (
                        <option key={section.id} value={section.id}>
                          {SECTION_LABEL[section.type]}
                          {clash ? " · konflikt" : ""}
                        </option>
                      );
                    })}
                </select>
              ) : null}
              <div className="mt-3 flex items-center justify-between px-1">
                <span className="text-xs font-medium text-faint">Intensywność</span>
                <CostBadge cost={effect.perfCost.mobile} />
              </div>
              <button className="mt-2 flex min-h-11 items-center px-1" aria-label="Zmień intensywność" onClick={() => cycle(effect.id)}>
                <IntensityMeter level={level} />
              </button>
              <p className="mt-1 px-1 text-xs leading-relaxed text-faint">{EFFECT_LINE[effect.id] ?? effect.fallbackHint}</p>
              {on && project.mode !== "single-effect" ? (
                <select
                  className={`${control} mt-3`}
                  value={priority}
                  onChange={(event) => setPriority(effect.id, event.target.value as "must" | "optional")}
                >
                  <option value="must">{PRIORITY_LABEL.must}</option>
                  <option value="optional">{PRIORITY_LABEL.optional}</option>
                </select>
              ) : null}
              {on && host && instance && project.mode !== "single-effect" ? (
                <QuestionFields
                  requiredOnly
                  sectionId={host.id}
                  sectionType={host.type}
                  instanceId={instance.instanceId}
                  effectId={instance.effectId}
                  version={instance.effectVersion}
                  params={instance.params}
                />
              ) : null}
              </div>
            </article>
          );
        })}
      </div>
      {cards.length === 0 ? <p className="text-sm text-muted">Żaden efekt nie pasuje do filtra.</p> : null}
      {project.mode === "single-effect" && stage
        ? stage.effects.map((instance) => {
            const record = resolveRecord(instance.effectId, instance.effectVersion);
            if (!record) return null;
            return (
              <section key={instance.instanceId} className="rounded-2xl border border-line bg-surface p-4">
                <h2 className="font-medium">Parametry sceny · {record.name}</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Trigger">
                    <select className={control} value={instance.trigger} onChange={(event) => patchInstance(stage.id, instance.instanceId, { trigger: event.target.value as "hover" | "scroll" | "click" | "always" | "in-view" })}>
                      {Object.entries(TRIGGER_LABEL).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <QuestionFields sectionId={stage.id} sectionType={stage.type} instanceId={instance.instanceId} params={instance.params} effectId={instance.effectId} version={instance.effectVersion} />
              </section>
            );
          })
        : null}
    </div>
  );
}

function QuestionFields({
  sectionId,
  sectionType,
  instanceId,
  effectId,
  version,
  params,
  requiredOnly = false,
}: {
  sectionId: string;
  sectionType: SectionType;
  instanceId: string;
  effectId: string;
  version: string;
  params: Project["sections"][number]["effects"][number]["params"];
  requiredOnly?: boolean;
}) {
  const setParam = useStudio((state) => state.setParam);
  const record = resolveRecord(effectId, version);
  if (!record) return null;
  const questions = record.contextQuestions.filter((question) => {
    const applies = question.sectionTypes === null || question.sectionTypes.includes(sectionType);
    return applies && (!requiredOnly || question.required);
  });
  if (questions.length === 0) return null;
  return (
    <div className="mt-3 grid gap-3">
      {questions.map((question) => (
        <Field key={question.id} label={question.question} hint={question.required ? "Wymagane. Puste blokuje tier z tym efektem." : "Opcjonalne. Puste zostawia wartość z presetu."}>
          {question.type === "enum" ? (
            <select
              className={control}
              value={String(params[question.id] ?? "")}
              onChange={(event) => setParam(sectionId, instanceId, question.id, event.target.value || null)}
            >
              <option value="">Preset</option>
              {question.options?.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input
              className={control}
              type={question.type === "number" ? "number" : "text"}
              min={question.min}
              max={question.max}
              value={params[question.id] === undefined || params[question.id] === null ? "" : String(params[question.id])}
              onChange={(event) => {
                const raw = event.target.value;
                setParam(sectionId, instanceId, question.id, question.type === "number" ? (raw === "" ? null : Number(raw)) : raw);
              }}
            />
          )}
        </Field>
      ))}
    </div>
  );
}

function sectionIcon(type: SectionType) {
  if (type === "hero") return Home;
  if (type === "about") return User;
  if (type === "gallery") return ImageIcon;
  if (type === "contact") return Mail;
  return Layers;
}

export function StructureView({ project }: { project: Project }) {
  const addSection = useStudio((state) => state.addSection);
  const patchSection = useStudio((state) => state.patchSection);
  const removeSection = useStudio((state) => state.removeSection);
  const moveSection = useStudio((state) => state.moveSection);
  const reorderSections = useStudio((state) => state.reorderSections);
  const addInstance = useStudio((state) => state.addInstance);
  const removeInstance = useStudio((state) => state.removeInstance);
  const patchInstance = useStudio((state) => state.patchInstance);
  const [open, setOpen] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [draftType, setDraftType] = useState<SectionType>("features");
  const sections = project.sections.slice().sort((a, b) => a.order - b.order);
  const current = sections.find((section) => section.id === active) ?? sections[0];
  const assigned = sections.reduce((sum, section) => sum + section.effects.length, 0);

  useEffect(() => {
    if (!focus) return;
    document.getElementById(`inst-${focus}`)?.scrollIntoView({ block: "nearest" });
  }, [focus]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHead kicker="Krok 3" title="Struktura strony" lede="Przeciągnij uchwyt, żeby zmienić kolejność. Podgląd pokazuje układ, nie animację." />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-line bg-elev p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-semibold tracking-kicker text-faint uppercase">
              <Layers className="size-4" />
              Sekcje
            </h2>
            <Btn variant="ghost" onClick={() => addSection(draftType)}>
              <Plus className="size-4" />
              Dodaj sekcję
            </Btn>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-muted">Na telefonie kolejność zmieniasz przyciskami. Przeciąganie uchwytu działa na szerszym ekranie.</p>
          <div className="flex flex-col gap-2">
            {sections.map((section) => {
              const Icon = sectionIcon(section.type);
              const on = current?.id === section.id;
              return (
                <div
                  key={section.id}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setOver(section.id);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const source = event.dataTransfer.getData("text/plain");
                    if (source) reorderSections(source, section.id);
                    setOver(null);
                  }}
                  className={`rounded-2xl border bg-surface p-3 ${over === section.id ? "fx-on" : on ? "border-accent" : "border-line"}`}
                >
                  <div className="flex items-center gap-2">
                    <button
                      draggable
                      aria-label="Przeciągnij sekcję"
                      className="grid size-11 shrink-0 cursor-grab place-items-center rounded-lg text-muted active:cursor-grabbing"
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", section.id);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                    >
                      <GripVertical className="size-4" />
                    </button>
                    <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setActive(section.id)}>
                      <span className="h-10 w-1 rounded-full bg-accent" />
                      <Icon className="size-4 shrink-0 text-accent" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-fg">{SECTION_LABEL[section.type]}</span>
                        <span className="block text-xs text-faint">#{section.type}</span>
                        <span className="block truncate text-xs text-muted">{section.content.trim() || SECTION_BLURB[section.type] || "Sekcja"}</span>
                        {project.tier >= 2 && section.effects.some((effect) => effect.priority === "optional") ? (
                          <span className="block text-xs text-accent">Opcjonalne efekty wypadają z tego tieru.</span>
                        ) : null}
                        {project.tier >= 3 && section.status !== "must-have" ? (
                          <span className="block text-xs text-accent">Od tieru 3 ta sekcja nie wchodzi do promptu.</span>
                        ) : null}
                      </span>
                      <span className="shrink-0 rounded-full border border-line px-2 py-1 text-xs text-muted">{section.effects.length}</span>
                    </button>
                  </div>
                  <div className="mt-2 flex gap-1 pl-8">
                    <Btn variant="quiet" onClick={() => moveSection(section.id, -1)}>
                      Wyżej
                    </Btn>
                    <Btn variant="quiet" onClick={() => moveSection(section.id, 1)}>
                      Niżej
                    </Btn>
                    <Btn variant="quiet" onClick={() => removeSection(section.id)}>
                      Usuń
                    </Btn>
                  </div>
                </div>
              );
            })}
            <div className="rounded-2xl border border-dashed border-accent/50 p-4">
              <p className="mb-3 text-center text-sm text-accent">Nowa sekcja</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select className={control} value={draftType} onChange={(event) => setDraftType(event.target.value as SectionType)}>
                  {SECTION_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {SECTION_LABEL[type]}
                    </option>
                  ))}
                </select>
                <Btn variant="ghost" onClick={() => addSection(draftType)}>
                  Dodaj
                </Btn>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-elev p-4">
          <h2 className="text-xs font-semibold tracking-kicker text-faint uppercase">Przypisane efekty</h2>
          <p className="mt-1 text-sm text-muted">Klik w nazwę otwiera parametry. Krzyżyk zdejmuje efekt.</p>
          <div className="mt-4 flex flex-col gap-3">
            {sections.map((section) => (
              <div key={section.id} className="rounded-xl bg-surface px-3 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    {SECTION_LABEL[section.type]} <span className="text-faint">#{section.type}</span>
                  </p>
                  <button className="min-h-11 text-sm text-accent" onClick={() => setOpen(open === section.id ? null : section.id)}>
                    + Dodaj efekt
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {section.effects.length === 0 ? <span className="text-xs text-faint">Brak efektów</span> : null}
                  {section.effects.map((instance) => {
                    const record = resolveRecord(instance.effectId, instance.effectVersion);
                    return (
                      <span key={instance.instanceId} className="inline-flex items-center rounded-lg border border-accent/40 bg-accent/10 text-xs font-medium text-accent">
                        <button
                          className="min-h-11 px-2"
                          onClick={() => {
                            setActive(section.id);
                            setFocus(instance.instanceId);
                          }}
                        >
                          {record?.name ?? instance.effectId}
                        </button>
                        <button aria-label={`Zdejmij ${record?.name ?? instance.effectId}`} className="grid size-11 place-items-center" onClick={() => removeInstance(section.id, instance.instanceId)}>
                          <X className="size-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
                {open === section.id ? (
                  <div className="mt-2 grid gap-1">
                    {CATALOG.map((effect) => (
                      <button
                        key={effect.id}
                        className="min-h-11 rounded-lg px-2 text-left text-sm hover:bg-surface-2"
                        onClick={() => {
                          addInstance(section.id, effect.id);
                          setOpen(null);
                          setActive(section.id);
                        }}
                      >
                        {effect.name}
                        <span className="ml-2 text-faint">{effect.sectionFit.includes(section.type) ? "" : "· słabe dopasowanie"}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-elev p-4">
        <h2 className="text-sm font-medium">Podgląd układu</h2>
        <p className="mt-1 text-sm text-muted">Kolory i krój biorą się z tokenów. To nadal nie jest render efektu.</p>
        <div
          className="mx-auto mt-4 max-w-md overflow-hidden rounded-2xl border"
          style={{
            background: project.designTokens.background,
            color: project.designTokens.foreground,
            borderColor: project.designTokens.secondary,
            fontFamily: project.designTokens.bodyFamily,
            fontSize: `${Math.min(1.4, Math.max(0.85, Number(project.designTokens.scale) || 1))}rem`,
          }}
        >
          <div
            className="border-b px-4 py-3 font-semibold"
            style={{ borderColor: project.designTokens.secondary, fontFamily: project.designTokens.headingFamily, color: project.designTokens.primary }}
          >
            {project.metadata.name}
          </div>
          {sections.map((section) => (
            <div key={section.id} className="border-b px-4 py-4 last:border-b-0" style={{ borderColor: project.designTokens.secondary, padding: `${Number(project.designTokens.spacingScale) || 8}px` }}>
              <p className="text-xs font-semibold tracking-kicker uppercase" style={{ color: project.designTokens.secondary }}>
                {SECTION_LABEL[section.type]}
              </p>
              <p className="mt-1">{section.content.trim() || "Brak treści. Model nie ma jej dopisywać."}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {section.effects.length === 0 ? <span className="text-xs" style={{ color: project.designTokens.secondary }}>Bez efektu</span> : null}
                {section.effects.map((instance) => (
                  <span key={instance.instanceId} className="rounded-md px-2 py-0.5 text-xs" style={{ background: project.designTokens.accent, color: project.designTokens.background }}>
                    {resolveRecord(instance.effectId, instance.effectVersion)?.name ?? instance.effectId}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {current ? (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-medium">Edycja · {SECTION_LABEL[current.type]}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <select className={control} value={current.type} onChange={(event) => patchSection(current.id, { type: event.target.value as SectionType })}>
              {SECTION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {SECTION_LABEL[type]}
                </option>
              ))}
            </select>
            <select className={control} value={current.group} onChange={(event) => patchSection(current.id, { group: event.target.value as "main" | "footer" | "modal" })}>
              {Object.entries(GROUP_LABEL).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <select className={control} value={current.status} onChange={(event) => patchSection(current.id, { status: event.target.value as "must-have" | "nice-to-have" })}>
              {Object.entries(SECTION_STATUS_LABEL).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            className={`${control} mt-3 min-h-24 py-3`}
            placeholder="Treść sekcji. Puste znaczy: nie wymyślaj."
            value={current.content}
            onChange={(event) => patchSection(current.id, { content: event.target.value })}
          />
          <ul className="mt-3 flex flex-col gap-3">
            {current.effects.map((instance) => {
              const record = resolveRecord(instance.effectId, instance.effectVersion);
              return (
                <li key={instance.instanceId} id={`inst-${instance.instanceId}`} className={`rounded-xl border bg-elev p-3 ${focus === instance.instanceId ? "border-accent" : "border-line"}`}>
                  <p className="text-sm font-medium">
                    {record?.name ?? instance.effectId} · {instance.effectVersion}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <select className={control} value={instance.priority} onChange={(event) => patchInstance(current.id, instance.instanceId, { priority: event.target.value as "must" | "optional" })}>
                      <option value="must">Must-have</option>
                      <option value="optional">Opcjonalny</option>
                    </select>
                    <select className={control} value={instance.intensity} onChange={(event) => patchInstance(current.id, instance.instanceId, { intensity: event.target.value as "subtle" | "standard" | "strong" })}>
                      {Object.entries(INTENSITY_LABEL).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <select className={control} value={instance.trigger} onChange={(event) => patchInstance(current.id, instance.instanceId, { trigger: event.target.value as "hover" | "scroll" | "click" | "always" | "in-view" })}>
                      {Object.entries(TRIGGER_LABEL).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <QuestionFields
                    sectionId={current.id}
                    sectionType={current.type}
                    instanceId={instance.instanceId}
                    effectId={instance.effectId}
                    version={instance.effectVersion}
                    params={instance.params}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <p className="text-sm text-muted">
        {sections.length} sekcji · {assigned} efektów
      </p>
    </div>
  );
}

export function Resolutions({ project }: { project: Project }) {
  const setResolution = useStudio((state) => state.setResolution);
  const setAnswer = useStudio((state) => state.setAnswer);
  const decisions = useMemo(() => applicableDecisions(project), [project]);
  if (decisions.length === 0) return null;
  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <h2 className="font-medium">Braki do wyboru</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Każdy punkt ma alternatywy. Wybrana wchodzi do promptu i wygrywa ze sprzeczną linijką szablonu. Nic nie jest dopisywane jako fakt, którego nie wybrano.
      </p>
      <div className="mt-4 flex flex-col gap-5">
        {decisions.map((decision) => {
          const selected = choiceId(project, decision);
          return (
            <fieldset key={decision.id} className="flex flex-col gap-2">
              <legend className="text-sm font-medium text-fg">{decision.title}</legend>
              <p className="text-sm text-muted">{decision.why}</p>
              {decision.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected === option.id}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm ${selected === option.id ? "border-accent bg-accent/10 text-fg" : "border-line text-muted"}`}
                  onClick={() => setResolution(decision.id, option.id)}
                >
                  {option.label}
                </button>
              ))}
              {decision.id === "contact" && (selected === "mailto" || selected === "tel") ? (
                <Field label={selected === "tel" ? "Numer telefonu" : "Adres e-mail"} hint="Puste pole zostawia błąd V-COPY-01.">
                  <input className={control} value={project.answers?.email ?? ""} onChange={(event) => setAnswer({ email: event.target.value })} />
                </Field>
              ) : null}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}

export function ConstraintsView({ project }: { project: Project }) {
  const patchTokens = useStudio((state) => state.patchTokens);
  const patchBudget = useStudio((state) => state.patchBudget);
  const setA11y = useStudio((state) => state.setA11y);
  const setMobile = useStudio((state) => state.setMobile);
  const addRule = useStudio((state) => state.addRule);
  const removeRule = useStudio((state) => state.removeRule);
  const setOverride = useStudio((state) => state.setOverride);
  const [category, setCategory] = useState<DoNotCategory>("technical");
  const [rule, setRule] = useState("");
  const tokens = project.designTokens;
  const budget = project.globalConstraints.performanceBudget;
  const colorFields = [
    ["background", "Tło"],
    ["foreground", "Tekst"],
    ["primary", "Primary"],
    ["secondary", "Secondary"],
    ["accent", "Akcent"],
  ] as const;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHead kicker="Limity" title="Limity i tokeny" lede="Baseline dostępności jest włączony. Da się go zaostrzyć, nie wyłączyć." />
      <Resolutions project={project} />
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">Design tokens</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {colorFields.map(([key, label]) => (
            <Field key={key} label={label}>
              <span className="flex gap-2">
                <input className={control} value={tokens[key]} onChange={(event) => patchTokens({ [key]: event.target.value })} />
                <input aria-label={label} className="h-11 w-14 shrink-0 rounded-xl border border-line bg-surface-2" type="color" value={toColor(tokens[key])} onChange={(event) => patchTokens({ [key]: event.target.value })} />
              </span>
            </Field>
          ))}
          <Field label="Krój nagłówków">
            <input className={control} value={tokens.headingFamily} onChange={(event) => patchTokens({ headingFamily: event.target.value })} />
          </Field>
          <Field label="Krój tekstu">
            <input className={control} value={tokens.bodyFamily} onChange={(event) => patchTokens({ bodyFamily: event.target.value })} />
          </Field>
          <Field label="Skala typografii">
            <input className={control} value={tokens.scale} onChange={(event) => patchTokens({ scale: event.target.value })} />
          </Field>
          <Field label="Grubości">
            <input className={control} value={tokens.weights} onChange={(event) => patchTokens({ weights: event.target.value })} />
          </Field>
          <Field label="Siatka odstępów (px)">
            <input className={control} value={tokens.spacingScale} onChange={(event) => patchTokens({ spacingScale: event.target.value })} />
          </Field>
          <Field label="Prędkość (ms)" hint="Szybko, standard albo wolno ustawia czas. Liczba zostaje w tokenach promptu.">
            <div className="mb-2 flex flex-wrap gap-2">
              {(
                [
                  [180, "Szybko"],
                  [420, "Standard"],
                  [720, "Wolno"],
                ] as const
              ).map(([ms, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={tokens.motionDurationMs === ms}
                  className={`min-h-11 rounded-lg px-3 text-sm ${tokens.motionDurationMs === ms ? "bg-accent text-accent-ink" : "border border-line text-muted"}`}
                  onClick={() => patchTokens({ motionDurationMs: ms })}
                >
                  {label}
                </button>
              ))}
            </div>
            <input className={control} type="number" value={tokens.motionDurationMs} onChange={(event) => patchTokens({ motionDurationMs: Number(event.target.value) })} />
          </Field>
          <Field label="Easing" hint="Krzywa czasu. Preset albo własny zapis CSS.">
            <input className={control} list="easing-presets" value={tokens.motionEasing} onChange={(event) => patchTokens({ motionEasing: event.target.value })} />
            <datalist id="easing-presets">
              <option value="ease" />
              <option value="ease-in" />
              <option value="ease-out" />
              <option value="ease-in-out" />
              <option value="linear" />
              <option value="cubic-bezier(0.22, 1, 0.36, 1)" />
            </datalist>
          </Field>
          <Field label="Reduced motion" hint="Nie da się ustawić „brak”. To część baseline.">
            <select className={control} value={tokens.reducedMotionPolicy} onChange={(event) => patchTokens({ reducedMotionPolicy: event.target.value as "static" | "instant" | "no-op" })}>
              <option value="static">Statyczny obraz</option>
              <option value="instant">Stan końcowy</option>
              <option value="no-op">Bez efektu</option>
            </select>
          </Field>
        </div>
      </section>
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">Budżet wydajności</h2>
        <p className="mt-1 text-sm text-muted">Progi są kontraktem. Szacunek efektów na ekranie promptu ma osobno ±30% i nie jest pomiarem.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["maxJSBundleKB", "Max JS (KB)"],
              ["maxImageKB", "Max obraz (KB)"],
              ["maxNetworkRequests", "Max żądań"],
              ["maxDOMNodes", "Max węzłów DOM"],
              ["maxTotalTransferKB", "Max transfer (KB)"],
              ["maxTTIms", "Max TTI (ms)"],
              ["maxLCPms", "Max LCP (ms)"],
              ["maxCLS", "Max CLS"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <input className={control} type="number" step={key === "maxCLS" ? "0.01" : "1"} value={budget[key]} onChange={(event) => patchBudget({ [key]: Number(event.target.value) })} />
            </Field>
          ))}
        </div>
      </section>
      <section className="grid gap-3 sm:grid-cols-2">
        <Field label="Dostępność">
          <select className={control} value={project.globalConstraints.accessibilityBaseline.tier} onChange={(event) => setA11y(event.target.value as "strict" | "very-strict")}>
            <option value="strict">Baseline, włączony</option>
            <option value="very-strict">Zaostrzony</option>
          </select>
        </Field>
        <Field label="Polityka mobile">
          <select className={control} value={project.globalConstraints.mobilePolicy.strategy} onChange={(event) => setMobile(event.target.value as "same" | "simplified" | "disabled-per-effect")}>
            {Object.entries(MOBILE_LABEL).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </section>
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">DO NOT</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {project.globalConstraints.doNotRules.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
              <span>
                <span className="text-faint">{DONOT_LABEL[item.category]}. </span>
                <span className="text-fg">{item.rule}</span>
              </span>
              {item.system ? <Pill>Stała</Pill> : <Btn variant="quiet" onClick={() => removeRule(item.id)}>Usuń</Btn>}
            </li>
          ))}
        </ul>
        <div className="mt-3 grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
          <select className={control} value={category} onChange={(event) => setCategory(event.target.value as DoNotCategory)}>
            {Object.entries(DONOT_LABEL).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <input className={control} value={rule} placeholder="Własna reguła" onChange={(event) => setRule(event.target.value)} />
          <Btn
            variant="ghost"
            onClick={() => {
              if (!rule.trim()) return;
              addRule(category, rule.trim());
              setRule("");
            }}
          >
            Dodaj
          </Btn>
        </div>
      </section>
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">Przekroczenie budżetu</h2>
        <p className="mt-1 text-sm text-muted">Override jest jawny w prompcie, razem z czasem akceptacji. Bez uzasadnienia nie powstaje.</p>
        {project.sections.flatMap((section) =>
          section.effects.map((instance) => (
            <OverrideRow key={instance.instanceId} name={resolveRecord(instance.effectId, instance.effectVersion)?.name ?? instance.effectId} reason={instance.budgetOverride?.reason ?? ""} onSave={(reason) => setOverride(section.id, instance.instanceId, reason)} />
          )),
        )}
      </section>
      <Consequences project={project} />
    </div>
  );
}

function OverrideRow({ name, reason, onSave }: { name: string; reason: string; onSave: (reason: string | null) => void }) {
  const [text, setText] = useState(reason);
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
      <Field label={name}>
        <input className={control} value={text} placeholder="Dlaczego ten efekt może przekroczyć próg" onChange={(event) => setText(event.target.value)} />
      </Field>
      <div className="flex items-end gap-2">
        <Btn variant="ghost" onClick={() => text.trim() && onSave(text.trim())}>
          Zapisz
        </Btn>
        <Btn variant="quiet" onClick={() => { setText(""); onSave(null); }}>
          Cofnij
        </Btn>
      </div>
    </div>
  );
}

function toColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000";
}
