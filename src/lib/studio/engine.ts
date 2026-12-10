import { assetStatusLine, effectiveResolutions, resolutionText } from "./decisions";
import { knownIssuesBlock, validateProject } from "./validate";
import czesciV3 from "./czesci-v3.md?raw";
import { MIGRATION_NOTES, activeCatalog, pinnedVersion, resolveRecord, SNAPSHOTS } from "./catalog";
import { SECTION_LABEL } from "./labels";
import { skillBlock } from "./skills";
import { applyScrollRevealPatch } from "./scroll-reveal-patch";
import { canonicalize, sha256 } from "./sha256";
import {
  BLOCK_ORDER,
  BLOCK_TITLE,
  CATALOG_VERSION,
  ENGINE_VERSION,
  MODEL_TOKEN_LIMIT,
  SCHEMA_VERSION,
  SEED,
  type AcCheck,
  type AssetGap,
  type BudgetReport,
  type Diagnostic,
  type EffectInstance,
  type EffectParams,
  type EffectRecord,
  type Intensity,
  type Project,
  type PromptBlockId,
  type Section,
  type Tech,
  type Tier,
  type VariantId,
} from "./types";

export type { AcCheck, AssetGap, BudgetReport, Diagnostic };

export type TraceEntry = {
  traceId: string;
  block: PromptBlockId;
  templateId: string;
  source: "template" | "user-edit" | "default" | "constraint" | "degradation";
  params: Record<string, string | number | boolean | null>;
  chars: number;
  fragmentHash: string;
};

export type A11yReport = {
  tier: Project["globalConstraints"]["accessibilityBaseline"]["tier"];
  locked: true;
  enforced: string[];
  warnings: string[];
};

export type PromptBlock = {
  id: PromptBlockId;
  title: string;
  body: string;
  edited: boolean;
};

export type ComposeResult = {
  prompt: string;
  blocks: PromptBlock[];
  jsonText: string;
  diagnostics: Diagnostic[];
  blocking: Diagnostic[];
  budget: BudgetReport;
  assets: AssetGap[];
  a11y: A11yReport;
  acceptance: AcCheck[];
  promptHash: string;
  catalogVersion: number;
  engineVersion: string;
  schemaVersion: string;
  seed: number;
  tier: Tier;
  variant: VariantId;
  trace: TraceEntry[];
  tokenEstimate: number;
  tokenLimit: number;
  snapshot: unknown;
  degradationNote: string;
};

export type MigrationChange = {
  effectId: string;
  name: string;
  fromVersion: string;
  toVersion: string;
  kind: "minor" | "major" | "patch";
  detail: string;
};

export type MigrationProposal = {
  from: number;
  to: number;
  changes: MigrationChange[];
  unchanged: string[];
  summary: string;
};

export type FeedbackRow = { id: string; pass: boolean; auto: boolean; detail: string };
export type DiffLine = { op: "eq" | "add" | "del"; text: string };

const COST_MS: Record<string, number> = { low: 80, medium: 180, high: 320 };
const COST_RANK: Record<string, number> = { low: 1, medium: 2, high: 3 };

const BUDGET_DISCLAIMER =
  "Szacunek, nie pomiar. Przedział to punkt środkowy ±30%. Współczynnik nakładania jest heurystyką: wspólny WebGL/canvas nie sumuje się liniowo, obce stosy sumują się prawie osobno. Milisekundy nie są budżetem kontraktowym. Kontrakt to progi performanceBudget. Ta liczba mówi tylko, czy próg wygląda na zagrożony.";

function fill(template: string, params: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => params[key] ?? "");
}

export function mergeParams(record: EffectRecord, intensity: Intensity, user: EffectParams): EffectParams {
  return { ...record.defaultParams, ...record.intensityPresets[intensity], ...user };
}

function sortedSections(sections: Section[]): Section[] {
  return sections
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((section) => ({
      ...section,
      effects: section.effects.map((effect) => ({
        ...effect,
        params: { ...effect.params },
        budgetOverride: effect.budgetOverride ? { ...effect.budgetOverride } : null,
      })),
    }));
}

function pairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

function shareFraction(a: Tech[], b: Tech[]): number {
  const left = new Set(a);
  const right = new Set(b);
  const shared = [...left].filter((tech) => right.has(tech));
  if (shared.includes("threejs") || shared.includes("webgl")) return 0.45;
  if (shared.includes("canvas")) return 0.4;
  if (shared.includes("css") || shared.includes("svg")) return 0.65;
  return 0.1;
}

type Live = { section: Section; instance: EffectInstance; record: EffectRecord };

function liveEffects(sections: Section[]): Live[] {
  const rows: Live[] = [];
  for (const section of sections) {
    for (const instance of section.effects) {
      const record = resolveRecord(instance.effectId, instance.effectVersion);
      if (record) rows.push({ section, instance, record });
    }
  }
  return rows;
}

function hardPairs(sections: Section[]): Array<{ a: Live; b: Live; reason: string; suggestion: string; id: string }> {
  const rows = liveEffects(sections);
  const found: Array<{ a: Live; b: Live; reason: string; suggestion: string; id: string }> = [];
  const seen = new Set<string>();
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i];
      const b = rows[j];
      const rules = [
        ...a.record.conflicts.filter((rule) => rule.withEffectId === b.record.id),
        ...b.record.conflicts.filter((rule) => rule.withEffectId === a.record.id),
      ];
      for (const rule of rules) {
        if (rule.severity !== "hard" && rule.severity !== "soft") continue;
        const sameSection = a.section.id === b.section.id;
        if (rule.condition === "same-section" && !sameSection) continue;
        if (rule.severity !== "hard") continue;
        const id = `hard:${pairKey(a.record.id, b.record.id)}:${sameSection ? a.section.id : "page"}`;
        if (seen.has(id)) continue;
        seen.add(id);
        found.push({ a, b, reason: rule.reason, suggestion: rule.suggestion, id });
      }
    }
  }
  return found;
}

function hardSameSection(record: EffectRecord, otherId: string, otherVersion: string): boolean {
  const other = resolveRecord(otherId, otherVersion);
  const rules = [
    ...record.conflicts.filter((rule) => rule.withEffectId === otherId),
    ...(other?.conflicts.filter((rule) => rule.withEffectId === record.id) ?? []),
  ];
  return rules.some((rule) => rule.severity === "hard" && rule.condition === "same-section");
}

export function pickHost(sections: Section[], record: EffectRecord | undefined): Section | undefined {
  const ordered = sections.slice().sort((a, b) => a.order - b.order);
  if (ordered.length === 0) return undefined;
  if (!record) return ordered[0];
  const fitting = ordered.filter((section) => record.sectionFit.includes(section.type));
  const pool = fitting.length > 0 ? fitting : ordered;
  return pool.find((section) => !section.effects.some((effect) => hardSameSection(record, effect.effectId, effect.effectVersion))) ?? pool[0];
}

export function dropOrphanSelections(project: Project): Project {
  const live = new Set(project.sections.flatMap((section) => section.effects.map((effect) => effect.effectId)));
  const selections = project.selections.filter((item) => live.has(item.effectId));
  if (selections.length === project.selections.length) return project;
  return { ...project, selections };
}

function dropCost(row: Live): number {
  return COST_RANK[row.record.perfCost.desktop] * 10 + row.section.order;
}

export function derive(project: Project, tier: Tier): { main: Section[]; appendix: Section[]; dropped: string[]; note: string } {
  let sections = sortedSections(project.sections);
  const dropped: string[] = [];
  if (tier >= 2) {
    for (const section of sections) {
      section.effects = section.effects.filter((effect) => {
        if (effect.priority === "optional") {
          dropped.push(`${effect.effectId} (optional)`);
          return false;
        }
        return true;
      });
    }
  }
  if (tier >= 3) {
    for (const section of sections) {
      if (section.status !== "must-have") dropped.push(`sekcja ${SECTION_LABEL[section.type]}`);
    }
    sections = sections.filter((section) => section.status === "must-have");
    for (let guard = 0; guard < 24; guard++) {
      const pairs = hardPairs(sections);
      if (pairs.length === 0) break;
      const pair = pairs[0];
      const drop = dropCost(pair.a) >= dropCost(pair.b) ? pair.a : pair.b;
      dropped.push(`${drop.instance.effectId} (zdjęty, żeby rozciąć twardy konflikt)`);
      drop.section.effects = drop.section.effects.filter((effect) => effect.instanceId !== drop.instance.instanceId);
    }
  }
  if (tier === 4) {
    for (const section of sections) {
      for (const effect of section.effects) dropped.push(`${effect.effectId} (tier 4)`);
      section.effects = [];
    }
  }
  let main = sections;
  let appendix: Section[] = [];
  if (project.appendixNiceToHave && tier === 1) {
    appendix = sections.filter((section) => section.status === "nice-to-have");
    main = sections.filter((section) => section.status !== "nice-to-have");
  }
  const tierNote: Record<Tier, string> = {
    1: "Tier 1: pełny prompt ze wszystkich sekcji, które zostały po decyzji użytkownika.",
    2: "Tier 2: zdjęte tylko efekty opcjonalne. Must na sekcji nice-to-have zostaje. Sekcje nice-to-have spadają dopiero na tierze 3.",
    3: "Tier 3: zostały sekcje must-have. Twarde konflikty rozcięte przez zdjęcie droższego efektu z pary.",
    4: "Tier 4: sama struktura i treść. Efekty trzeba dodać ręcznie. To ostatni stopień, nie pusty wynik.",
  };
  const extra = dropped.length ? ` Zdjęte: ${[...new Set(dropped)].join("; ")}.` : "";
  return { main, appendix, dropped, note: tierNote[tier] + extra };
}

function mobileNote(record: EffectRecord, strategy: Project["globalConstraints"]["mobilePolicy"]["strategy"]): string {
  if (record.mobileSafe && strategy === "same") return "Effect is mobile-safe. Keep the same behavior.";
  if (strategy === "disabled-per-effect" && !record.mobileSafe) return "Disable this effect below 768px. Show the reduced-motion fallback.";
  if (strategy === "simplified" || !record.mobileSafe) return "Below 768px use the slow-network fallback. Do not run the full effect.";
  return "Keep the desktop behavior.";
}

function fragment(record: EffectRecord, instance: EffectInstance, section: Section, project: Project, variant: VariantId): { text: string; params: Record<string, string> } {
  const intensity: Intensity = variant === "lean" ? "subtle" : variant === "max" ? "strong" : instance.intensity;
  const merged = mergeParams(record, intensity, instance.params);
  const params: Record<string, string> = {
    version: record.version,
    sectionLabel: section.type,
    sectionType: section.type,
    group: section.group,
    sectionStatus: section.status,
    priority: instance.priority,
    intensity,
    trigger: instance.trigger,
    params: JSON.stringify(merged),
    reducedMotionPolicy: project.designTokens.reducedMotionPolicy,
    reducedMotion: record.fallbackStrategy.reducedMotion,
    noWebGL: record.fallbackStrategy.noWebGL,
    noJS: record.fallbackStrategy.noJS,
    slowNetwork: record.fallbackStrategy.slowNetwork,
    fallbackHint: record.fallbackHint,
    keyboard: record.a11y.keyboardNav,
    focus: record.a11y.focusManagement,
    sr: record.a11y.screenReaderNotes,
    contrast: record.a11y.contrastImpact,
    mobileStrategy: project.globalConstraints.mobilePolicy.strategy,
    mobileNote: mobileNote(record, project.globalConstraints.mobilePolicy.strategy),
    skillBlock: skillBlock(record.skill),
    skillName: record.skill.name,
    skillKind: record.skill.kind,
    integration: project.mode === "extend-existing" ? record.integrationRules.join(" ") : "Not applicable. This is a new page.",
    override: instance.budgetOverride
      ? `ACCEPTED ${instance.budgetOverride.acknowledgedAt}: ${instance.budgetOverride.reason}`
      : "none",
  };
  const template = variant === "lean" ? record.promptTemplateShort : record.promptTemplate;
  return { text: fill(template, params).trim(), params };
}

function sectionCopy(section: Section, verbose: boolean): string {
  const content = section.content.trim() || "(no copy provided — do not invent claims, names, prices, or metrics)";
  const lines = [
    `SECTION ${section.order}. ${section.type}`,
    `Group: ${section.group}. Status: ${section.status}.`,
    `Copy (use verbatim, do not embellish): ${content}`,
  ];
  if (!verbose) return lines.join("\n");
  lines.push("Required elements: one heading region, the copy above, and the effect hosts listed below. No extra sections.");
  return lines.join("\n");
}

function traceOf(block: PromptBlockId, templateId: string, source: TraceEntry["source"], params: TraceEntry["params"], text: string): TraceEntry {
  return {
    traceId: `${block}:${templateId}`,
    block,
    templateId,
    source,
    params,
    chars: text.length,
    fragmentHash: sha256(text).slice(0, 12),
  };
}

function aggregateBudget(rows: Live[]): BudgetReport {
  const ranked = rows.slice().sort((a, b) => COST_MS[b.record.perfCost.desktop] - COST_MS[a.record.perfCost.desktop]);
  const lines: string[] = [];
  let total = 0;
  ranked.forEach((row, index) => {
    const base = COST_MS[row.record.perfCost.desktop];
    if (index === 0) {
      total = base;
      lines.push(
        `${row.record.name}: baza ${base} ms (desktop ${row.record.perfCost.desktop}, mobile ${row.record.perfCost.mobile}). Liczony w całości jako najdroższy.`,
      );
      return;
    }
    const shares = ranked.slice(0, index).map((prev) => shareFraction(prev.record.tech, row.record.tech));
    const share = shares.reduce((sum, value) => sum + value, 0) / shares.length;
    const added = Math.round(base * (1 - share));
    total += added;
    lines.push(
      `${row.record.name}: baza ${base} ms, udział wspólnego runtime ${share.toFixed(2)}, doliczone ${added} ms. Desktop ${row.record.perfCost.desktop}, mobile ${row.record.perfCost.mobile}.`,
    );
  });
  if (ranked.length === 0) lines.push("Brak efektów w tym tierze. Narzut efektów: 0 ms.");
  const midpoint = total;
  const techs = new Set(rows.flatMap((row) => row.record.tech));
  let js = 16;
  if (techs.has("threejs")) js += 110 + Math.max(0, rows.filter((row) => row.record.tech.includes("threejs")).length - 1) * 8;
  else if (techs.has("webgl")) js += 28;
  if (techs.has("canvas")) js += 12;
  return {
    midpointMs: midpoint,
    lowMs: Math.round(midpoint * 0.7),
    highMs: Math.round(midpoint * 1.3),
    uncertainty: "±30%",
    disclaimer: BUDGET_DISCLAIMER,
    method:
      "Koszt bazowy: low 80 ms, medium 180 ms, high 320 ms (klasa desktop, nie pomiar). Najdroższy wchodzi w całości. Każdy następny dodaje bazę × (1 − udział). Udział: wspólny WebGL/Three 0.45, wspólny canvas 0.40, wspólny CSS/SVG 0.65, brak wspólnej technologii 0.10.",
    lines,
    overTTI: false,
    jsEstimateKB: js,
    jsLowKB: Math.round(js * 0.7),
    jsHighKB: Math.round(js * 1.3),
    jsOver: false,
    gpuCount: rows.filter((row) => row.record.perfCost.gpu).length,
  };
}

function collectDiagnostics(project: Project, main: Section[], appendix: Section[], budget: BudgetReport): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const all = [...main, ...appendix];
  const rows = liveEffects(all);
  const strategy = project.globalConstraints.mobilePolicy.strategy;
  const gpuCount = rows.filter((row) => row.record.perfCost.gpu).length;
  const elevateGpu = gpuCount >= 3 && strategy !== "disabled-per-effect";

  const push = (diagnostic: Diagnostic) => {
    if (!diagnostics.some((item) => item.id === diagnostic.id)) diagnostics.push(diagnostic);
  };

  if (!project.brief.goal.trim()) {
    push({
      id: "soft:goal",
      severity: "soft",
      message: "Brief nie ma celu. Prompt opisze strukturę, ale model nie będzie wiedział, po co jest strona.",
      suggestion: "Dopisz jedno zdanie w polu cel.",
      elevated: false,
    });
  }
  if (project.mode === "extend-existing" && !project.brief.stackNotes.trim()) {
    push({
      id: "info:stack",
      severity: "info",
      message: "Nie napisałeś, czego nie ruszać. W prompcie zostają ogólne reguły integracji.",
      suggestion: "Dopisz pliki, komponenty albo klasy, jeśli istniejąca strona ma wyjątki. Puste pole nie blokuje kopiowania.",
      elevated: false,
    });
  }

  const empty = all.filter((section) => !section.content.trim());
  if (empty.length > 0) {
    push({
      id: "info:empty",
      severity: "info",
      message: `Bez treści: ${empty.map((section) => SECTION_LABEL[section.type]).join(", ")}. Model ma tego nie dopisywać.`,
      suggestion: "Wpisz copy na strukturze albo zostaw puste świadomie. To nie blokuje kopiowania.",
      elevated: false,
    });
  }

  for (const selection of project.selections) {
    const used = rows.some((row) => row.record.id === selection.effectId);
    const name = activeCatalog().find((effect) => effect.id === selection.effectId)?.name ?? selection.effectId;
    if (!used && project.mode !== "single-effect") {
      push({
        id: `hard:unassigned:${selection.effectId}`,
        severity: "hard",
        message: `${name} jest w palecie, ale nie leży na żadnej sekcji. Prompt by go pominął.`,
        suggestion: "Przypisz go albo odznacz. Tego nie da się zaakceptować, bo akceptacja nie wkłada efektu do tekstu.",
        elevated: false,
      });
    }
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.record.lifecycle === "yanked" && !project.yankedAccepted[row.record.id]) {
      push({
        id: `hard:yanked:${row.instance.instanceId}`,
        severity: "hard",
        message: `${row.record.name} jest yanked. Nowa generacja jest zablokowana, dopóki nie zaakceptujesz ryzyka.`,
        suggestion: "Podmień efekt albo zaakceptuj yanked na tym ekranie.",
        elevated: false,
        targetId: row.record.id,
      });
    }
    if (row.record.lifecycle === "deprecated") {
      push({
        id: `soft:deprecated:${row.record.id}`,
        severity: "soft",
        message: `${row.record.name} ${row.record.version} jest deprecated${row.record.replacedBy ? `. Następca: ${row.record.replacedBy}` : ""}.`,
        suggestion: "Zastosuj migrację katalogu albo zaakceptuj starą wersję.",
        elevated: false,
      });
    }
    const compat = row.record.targetModelCompat[project.brief.targetModel];
    if (compat === "none") {
      push({
        id: `hard:model:${row.record.id}`,
        severity: "hard",
        message: `Model „${project.brief.targetModel}” nie uniesie ${row.record.name}.`,
        suggestion: "Zmień model albo zdejmij efekt. Częściowe wsparcie tylko informuje, brak wsparcia blokuje.",
        elevated: false,
      });
    } else if (compat === "partial") {
      push({
        id: `info:model:${row.record.id}`,
        severity: "info",
        message: `Model „${project.brief.targetModel}” unosi ${row.record.name} częściowo. Fallback z szablonu zostaje w prompcie.`,
        suggestion: "To nie blokuje kopiowania. Zmień model, jeśli chcesz pełne wsparcie.",
        elevated: false,
      });
    }
    const stageOk = row.section.type === "stage" && project.mode === "single-effect";
    if (!stageOk && !row.record.sectionFit.includes(row.section.type)) {
      push({
        id: `soft:fit:${row.instance.instanceId}`,
        severity: "soft",
        message: `${row.record.name} słabo pasuje do sekcji ${SECTION_LABEL[row.section.type]}.`,
        suggestion: "Przenieś efekt albo zaakceptuj wyjątek.",
        elevated: false,
      });
    }
    if (!row.record.mobileSafe && strategy === "same") {
      push({
        id: `soft:mobile:${row.record.id}`,
        severity: "soft",
        message: `${row.record.name} nie jest mobile-safe, a polityka mobile to „tak samo jak desktop”.`,
        suggestion: "Ustaw politykę na uproszczoną albo wyłącz ten efekt na telefonie.",
        elevated: false,
      });
    }
    for (const question of row.record.contextQuestions) {
      const applies = question.sectionTypes === null || question.sectionTypes.includes(row.section.type);
      if (!applies || !question.required) continue;
      const value = row.instance.params[question.id];
      if (value === undefined || value === null || value === "") {
        push({
          id: `hard:param:${row.instance.instanceId}:${question.id}`,
          severity: "hard",
          message: `Brak parametru „${question.question}” w ${row.record.name} (sekcja ${SECTION_LABEL[row.section.type]}).`,
          suggestion: "Uzupełnij pole na karcie efektu albo w kroku Struktura. Silnik nie wymyśli etykiety.",
          elevated: false,
        });
      }
    }
    for (let j = i + 1; j < rows.length; j++) {
      const other = rows[j];
      const rules = [
        ...row.record.conflicts.filter((rule) => rule.withEffectId === other.record.id),
        ...other.record.conflicts.filter((rule) => rule.withEffectId === row.record.id),
      ];
      for (const rule of rules) {
        const same = row.section.id === other.section.id;
        if (rule.condition === "same-section" && !same) continue;
        const baseId = `${pairKey(row.record.id, other.record.id)}:${same ? row.section.id : "page"}`;
        const bothGpu = row.record.perfCost.gpu && other.record.perfCost.gpu;
        const elevated = rule.severity === "soft" && bothGpu && elevateGpu;
        const severity = rule.severity === "hard" || elevated ? "hard" : rule.severity;
        push({
          id: `${severity === "hard" ? "hard" : "soft"}:conflict:${baseId}`,
          severity,
          message: elevated ? `${rule.reason} Podniesione do twardego: ≥3 efekty GPU przy polityce mobile innej niż wyłączenie.` : rule.reason,
          suggestion: rule.suggestion,
          elevated,
        });
      }
    }
  }

  if (rows.some((row) => row.record.assetRequirements.length > 0)) {
    push({
      id: "info:assets",
      severity: "info",
      message: project.assetAck.checklist
        ? "Checklista assetów jest oznaczona. To nie wgrywa plików."
        : "Braki plików są wypisane w prompcie. Kopiowanie na to nie czeka.",
      suggestion: "Oznacz listę, jeśli ją widziałeś. Prompt i tak opisze format, wymiary i limit.",
      elevated: false,
    });
  }

  const limit = project.globalConstraints.performanceBudget;
  budget.overTTI = budget.midpointMs > limit.maxTTIms && rows.length > 0;
  budget.jsOver = budget.jsEstimateKB > limit.maxJSBundleKB && rows.length > 0;
  const overridden = rows.some((row) => row.instance.budgetOverride);
  if (budget.overTTI && !overridden) {
    push({
      id: "soft:budget:tti",
      severity: "soft",
      message: `Środek szacunku TTI (${budget.midpointMs} ms, przedział ${budget.lowMs}–${budget.highMs}) jest powyżej progu ${limit.maxTTIms} ms. To ±30%, nie pomiar.`,
      suggestion: "Zaakceptuj szacunek albo wpisz uzasadnienie przekroczenia przy efekcie.",
      elevated: false,
    });
  }
  if (budget.jsOver && !overridden) {
    push({
      id: "soft:budget:js",
      severity: "soft",
      message: `Szacunek JS (${budget.jsEstimateKB} KB, ±30%) wygląda na wyższy niż próg ${limit.maxJSBundleKB} KB.`,
      suggestion: "Zdejmij efekt Three.js albo podnieś próg świadomie.",
      elevated: false,
    });
  }
  if (elevateGpu) {
    push({
      id: "info:gpu-count",
      severity: "info",
      message: `${gpuCount} efekty GPU przy polityce „${strategy}”. Miękkie konflikty między nimi zostały podniesione.`,
      suggestion: "Wyłącz je na mobile albo zostań przy mniejszej liczbie.",
      elevated: true,
    });
  }

  return diagnostics;
}

function acceptanceFor(rows: Live[], project: Project): AcCheck[] {
  const budget = project.globalConstraints.performanceBudget;
  const items: AcCheck[] = [
    {
      id: "AC-01",
      type: "lighthouse",
      auto: false,
      yaml: [`- id: AC-01`, `  type: lighthouse`, `  metric: LCP`, `  threshold: "<${budget.maxLCPms}ms"`, `  scope: mobile-4G`].join("\n"),
    },
    {
      id: "AC-02",
      type: "lighthouse",
      auto: false,
      yaml: [`- id: AC-02`, `  type: lighthouse`, `  metric: CLS`, `  threshold: "<${budget.maxCLS}"`, `  scope: mobile-4G`].join("\n"),
    },
    {
      id: "AC-03",
      type: "rule",
      auto: true,
      marker: "prefers-reduced-motion",
      yaml: [`- id: AC-03`, `  type: rule`, `  rule: "for each [data-effect], if prefers-reduced-motion, the effect is disabled and the documented fallback shows"`].join("\n"),
    },
  ];
  let n = 4;
  const seen = new Set<string>();
  for (const row of rows) {
    if (row.instance.priority !== "must" || seen.has(row.record.id)) continue;
    seen.add(row.record.id);
    const id = `AC-${String(n).padStart(2, "0")}`;
    n += 1;
    items.push({
      id,
      type: "presence",
      auto: true,
      marker: `data-effect="${row.record.id}"`,
      yaml: [`- id: ${id}`, `  type: presence`, `  marker: data-effect="${row.record.id}"`, `  comment: "effect:${row.record.id}@${row.record.version}"`, `  required: true`].join("\n"),
    });
  }
  for (const row of rows) {
    if (row.record.motionBudget.maxLoops == null) continue;
    const id = `AC-${String(n).padStart(2, "0")}`;
    n += 1;
    items.push({
      id,
      type: "manual",
      auto: false,
      yaml: [`- id: ${id}`, `  type: manual`, `  description: "${row.record.name} runs at most ${row.record.motionBudget.maxLoops} time, then stops"`].join("\n"),
    });
  }
  return items;
}

function buildSnapshot(project: Project, tier: Tier, variant: VariantId, main: Section[], appendix: Section[], edits: Partial<Record<PromptBlockId, string>>) {
  const versions: Record<string, string> = {};
  for (const section of [...main, ...appendix]) {
    for (const effect of section.effects) versions[`${effect.effectId}@${effect.instanceId}`] = effect.effectVersion;
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    engineVersion: ENGINE_VERSION,
    catalogVersion: project.catalogVersion,
    seed: SEED,
    tier,
    variant,
    mode: project.mode,
    name: project.metadata.name,
    combinationOrigin: project.combinationOrigin,
    brief: project.brief,
    designTokens: project.designTokens,
    main,
    appendix,
    appendixNiceToHave: project.appendixNiceToHave,
    constraints: project.globalConstraints,
    softAccepted: project.softAccepted,
    assetAck: project.assetAck,
    yankedAccepted: project.yankedAccepted,
    resolutions: effectiveResolutions(project),
    exportDespiteRisk: Boolean(project.exportDespiteRisk),
    blockEdits: edits,
    effectVersions: versions,
  };
}

export function compose(project: Project, opts?: { tier?: Tier; variant?: VariantId }): ComposeResult {
  const tier = opts?.tier ?? project.tier;
  const variant = opts?.variant ?? project.variant;
  const derived = derive(project, tier);
  const verbose = variant !== "lean";
  const rows = liveEffects([...derived.main, ...derived.appendix]);
  const budget = aggregateBudget(rows);
  const diagnostics = collectDiagnostics(project, derived.main, derived.appendix, budget);
  for (const finding of validateProject(project)) {
    if (diagnostics.some((item) => item.id === finding.id)) continue;
    diagnostics.push({
      id: finding.id,
      severity: finding.weight === "error" ? "hard" : "info",
      message: `${finding.id}. ${finding.message}`,
      suggestion: finding.suggestion,
      elevated: false,
    });
  }
  const assets: AssetGap[] = [];
  for (const row of rows) {
    row.record.assetRequirements.forEach((asset, index) => {
      const key = `${row.instance.instanceId}:${index}`;
      assets.push({
        key,
        effectId: row.record.id,
        effectName: row.record.name,
        kind: asset.kind,
        format: asset.format,
        dimensions: asset.dimensions,
        maxSizeKB: asset.maxSizeKB,
        notes: asset.notes,
        acked: Boolean(project.assetAck.checklist),
      });
    });
  }
  const a11y: A11yReport = {
    tier: project.globalConstraints.accessibilityBaseline.tier,
    locked: true,
    enforced: [
      "prefers-reduced-motion fallback przy każdym efekcie ruchu",
      "kontrast tekstu na statycznym i na ruchomym tle",
      "focus nie znika przy przejściu sekcji",
      "interaktywne efekty mają nazwę dostępną i obsługę klawiatury, jeśli szablon tego wymaga",
      "baseline nie da się wyłączyć",
    ],
    warnings: rows
      .filter((row) => row.record.a11y.contrastImpact !== "none")
      .map((row) => `${row.record.name}: kontrast ${row.record.a11y.contrastImpact}.`),
  };
  if (project.globalConstraints.accessibilityBaseline.tier === "very-strict") {
    a11y.enforced.push("Dodatkowo: kontrakt traktuj jak WCAG AAA dla tekstu na efekcie. Nie obniżaj baseline.");
  }

  const trace: TraceEntry[] = [];
  const edits = project.blockEdits[variant] ?? {};
  const snapshot = buildSnapshot(project, tier, variant, derived.main, derived.appendix, edits);
  const promptHash = sha256(canonicalize(snapshot));
  const acceptance = acceptanceFor(rows, project);
  const lang =
    project.brief.promptLanguage === "pl" ? "Polish" : project.brief.promptLanguage === "en" ? "English" : project.brief.promptLanguage;
  const pageLang = project.brief.pageLanguage || "pl";
  const generated: Record<PromptBlockId, string> = {
    project: [
      `Name: ${project.metadata.name || "Untitled"}`,
      `Mode: ${project.mode}`,
      `Goal: ${project.brief.goal.trim() || "(missing — do not invent a business goal)"}`,
      `Business context: ${project.brief.businessContext.trim() || "(none provided)"}`,
      `Ambition: ${project.brief.ambition}`,
      `Write user-visible copy in ${lang}. Keep identifiers, markers, and code in English.`,
      `Page language: ${pageLang}.`,
      `Use only the copy given in PAGE STRUCTURE. Do not invent prices, reviews, awards, addresses, or client names.`,
      `Degradation: ${derived.note}`,
      `Determinism tuple: catalogVersion ${project.catalogVersion}, engineVersion ${ENGINE_VERSION}, schemaVersion ${SCHEMA_VERSION}, seed ${SEED}, promptHash ${promptHash}.`,
      `A different tuple is not comparable with this prompt.`,
      project.combinationOrigin ? `Loaded from combination ${project.combinationOrigin.id}@${project.combinationOrigin.version} as a copy, not a live link.` : "No combination template.",
    ].join("\n"),
    stack: [
      `Target model: ${project.brief.targetModel}.`,
      `Stack: ${project.brief.stack || "unspecified"}.`,
      project.mode === "extend-existing"
        ? `INTEGRATION RULES: extend the existing page. Do not rewrite routes, rename classes, or replace working handlers.\nNotes from the user: ${project.brief.stackNotes.trim() || "(none)"}`
        : "Greenfield page. Build only the sections listed. Do not add a framework the stack line does not name.",
      "Effect code must be deletable without taking the copy with it.",
    ].join("\n"),
    tokens: [
      `background: ${project.designTokens.background}`,
      `foreground: ${project.designTokens.foreground}`,
      `primary: ${project.designTokens.primary}`,
      `secondary: ${project.designTokens.secondary}`,
      `accent: ${project.designTokens.accent}`,
      `heading family: ${project.designTokens.headingFamily}`,
      `body family: ${project.designTokens.bodyFamily}`,
      `type scale: ${project.designTokens.scale}`,
      `weights: ${project.designTokens.weights}`,
      `spacing: ${project.designTokens.spacingScale}px grid`,
      "Do not introduce colors outside this list.",
    ].join("\n"),
    motion: [
      `Default duration: ${project.designTokens.motionDurationMs}ms.`,
      `Default easing: ${project.designTokens.motionEasing}.`,
      `Reduced motion policy: ${project.designTokens.reducedMotionPolicy}. This is mandatory.`,
      "Accessible motion skill: iart-ai/web-animation-skills accessible-animation. Vestibular motion is removed under reduced motion, not softened.",
      "URL: https://www.skills.sh/iart-ai/web-animation-skills/accessible-animation",
      "Checklist: thedaviddias/front-end-checklist reduced-motion. Nothing may flash more than 3 times in one second.",
      "Hover motion only inside @media (hover: hover) and (pointer: fine). Touch uses tap or the still state.",
      "Do not add GSAP, Framer Motion, or Lenis to satisfy motion or reduced-motion rules.",
      variant === "max" ? "Strong variant: use the strong intensity preset already merged into each effect. Do not go past maxDurationMs." : "Do not add motion that no effect template asked for.",
    ].join("\n"),
    constraints: [
      "### performance",
      `maxJSBundleKB: ${project.globalConstraints.performanceBudget.maxJSBundleKB}`,
      `maxImageKB: ${project.globalConstraints.performanceBudget.maxImageKB}`,
      `maxNetworkRequests: ${project.globalConstraints.performanceBudget.maxNetworkRequests}`,
      `maxDOMNodes: ${project.globalConstraints.performanceBudget.maxDOMNodes}`,
      `maxTotalTransferKB: ${project.globalConstraints.performanceBudget.maxTotalTransferKB}`,
      `maxTTIms: ${project.globalConstraints.performanceBudget.maxTTIms}`,
      `maxLCPms: ${project.globalConstraints.performanceBudget.maxLCPms}`,
      `maxCLS: ${project.globalConstraints.performanceBudget.maxCLS}`,
      `Effect cost estimate (NOT a measurement, ±30%): midpoint ${budget.midpointMs} ms, range ${budget.lowMs}–${budget.highMs} ms.`,
      `JS estimate (NOT a measurement, ±30%): midpoint ${budget.jsEstimateKB} KB, range ${budget.jsLowKB}–${budget.jsHighKB} KB.`,
      BUDGET_DISCLAIMER,
      "### accessibility",
      `Tier: ${a11y.tier}. Baseline is locked on.`,
      ...a11y.enforced.map((line) => `- ${line}`),
      "### mobile policy",
      project.globalConstraints.mobilePolicy.strategy,
      "### i18n / language",
      `UI copy language: ${lang}. Page language tag: ${pageLang}.`,
    ].join("\n"),
    structure: "",
    assets: "",
    donot: "",
    acceptance: acceptance.map((item) => item.yaml).join("\n"),
    appendix: "",
  };

  const writeSection = (section: Section) => {
    const parts = [sectionCopy(section, verbose)];
    if (section.effects.length === 0) {
      parts.push("Assigned effects: none.");
    }
    for (const instance of section.effects) {
      const record = resolveRecord(instance.effectId, instance.effectVersion);
      if (!record) {
        parts.push(`MISSING RECORD ${instance.effectId}@${instance.effectVersion}`);
        continue;
      }
      const piece = fragment(record, instance, section, project, variant);
      parts.push(piece.text);
      trace.push(traceOf("structure", `${record.id}@${record.version}:${instance.instanceId}`, "template", piece.params, piece.text));
    }
    return parts.join("\n\n");
  };

  const structureParts = derived.main.map(writeSection);
  if (derived.appendix.length && tier === 1) {
    structureParts.push(
      "Nice-to-have sections moved to APPENDIX by an explicit user decision. They are not in the primary build.",
    );
  }
  generated.structure = structureParts.join("\n\n") || "No sections.";
  generated.appendix = derived.appendix.length
    ? derived.appendix.map(writeSection).join("\n\n")
    : "None. Every remaining section is in PAGE STRUCTURE.";

  generated.assets = assets.length
    ? assets
        .map(
          (asset) =>
            `- ${asset.effectName} (${asset.effectId}): ${asset.kind}, ${asset.format}, ${asset.dimensions}, max ${asset.maxSizeKB} KB. ${asset.notes} Status: ${assetStatusLine(project, asset.acked)}.`,
        )
        .join("\n")
    : "No binary assets required by the surviving effects.";

  const rules = project.globalConstraints.doNotRules;
  const donot = (category: string) =>
    rules
      .filter((rule) => rule.category === category)
      .map((rule) => `- ${rule.rule}`)
      .join("\n");
  generated.donot = [`### DO NOT — technical`, donot("technical") || "- (none)", `### DO NOT — visual`, donot("visual") || "- (none)", `### DO NOT — behavioral`, donot("behavioral") || "- (none)"].join("\n");

  const accepted = diagnostics.filter((item) => item.severity === "soft" && project.softAccepted[item.id]);
  const unaccepted = diagnostics.filter((item) => item.severity === "soft" && !project.softAccepted[item.id]);
  const hard = diagnostics.filter((item) => item.severity === "hard");
  if (accepted.length || unaccepted.length || hard.length) {
    generated.constraints += [
      "",
      "### decision log",
      hard.length ? `UNRESOLVED HARD CONFLICTS:\n${hard.map((item) => `- ${item.message}`).join("\n")}` : "Unresolved hard conflicts: none.",
      accepted.length
        ? `ACCEPTED SOFT WARNINGS:\n${accepted.map((item) => `- ${item.id} at ${project.softAccepted[item.id]}: ${item.message}`).join("\n")}`
        : "Accepted soft warnings: none.",
      unaccepted.length
        ? `UNACKNOWLEDGED SOFT WARNINGS (do not treat these as approved):\n${unaccepted.map((item) => `- ${item.message}`).join("\n")}`
        : "Unacknowledged soft warnings: none.",
    ].join("\n");
  }

  const resolved = resolutionText(project);
  if (resolved) generated.constraints += `\n### resolutions\n${resolved}`;

  const blocks: PromptBlock[] = BLOCK_ORDER.map((id) => {
    const edited = edits[id];
    const body = edited ?? generated[id];
    const source = edited ? "user-edit" : id === "constraints" || id === "donot" ? "constraint" : id === "project" ? "degradation" : "template";
    trace.push(traceOf(id, `block:${id}`, source, { edited: Boolean(edited) }, body));
    return { id, title: BLOCK_TITLE[id], body, edited: Boolean(edited) };
  });

  const header = [
    "# Website Effects Prompt",
    `# promptHash: ${promptHash}`,
    `# catalogVersion: ${project.catalogVersion}`,
    `# engineVersion: ${ENGINE_VERSION}`,
    `# schemaVersion: ${SCHEMA_VERSION}`,
    `# seed: ${SEED}`,
    `# tier: ${tier}`,
    `# variant: ${variant}`,
    "# Comparable only when catalogVersion, engineVersion, schemaVersion, seed, and the canonical snapshot hash all match.",
  ].join("\n");
  let prompt = `${header}\n\n${blocks.map((block) => `## ${block.title}\n${block.body}`).join("\n\n")}\n`;
  const edited = Object.values(edits).some((value) => typeof value === "string" && value.trim().length > 0);
  if (project.combinationOrigin?.id === "scroll-reveal" && !edited) {
    prompt = applyScrollRevealPatch(prompt);
  }
  if (project.combinationOrigin?.id === "czesci-samochodowe") {
    prompt = czesciV3.endsWith("\n") ? czesciV3 : `${czesciV3}\n`;
  }
  if (project.exportDespiteRisk) {
    const issues = knownIssuesBlock(validateProject(project).filter((item) => item.weight === "error"));
    if (issues) prompt += issues;
  }
  const tokenEstimate = Math.ceil(prompt.length / 4);
  const tokenLimit = MODEL_TOKEN_LIMIT[project.brief.targetModel];
  let issued = prompt;
  const lockedComplete = project.combinationOrigin?.id === "czesci-samochodowe";
  if (tokenEstimate > tokenLimit && !lockedComplete) {
    diagnostics.push({
      id: "soft:length",
      severity: "soft",
      message: `Szacunek długości to około ${tokenEstimate} tokenów (znaki/4) przy orientacyjnym limicie ${tokenLimit} dla ${project.brief.targetModel}. To nie jest tokenizer modelu.`,
      suggestion: project.appendixNiceToHave
        ? "Limit nadal wygląda na przekroczony. Skróć treść albo zejdź na niższy tier."
        : "Możesz przenieść sekcje nice-to-have do APPENDIX. Silnik nie zrobi tego sam.",
      elevated: false,
    });
    issued = issued.replace(
      "# Comparable",
      `# LENGTH ESTIMATE: about ${tokenEstimate} tokens (chars/4) against a soft limit of ${tokenLimit}. Not a model tokenizer.\n# Comparable`,
    );
  }
  const blocking = diagnostics.filter((item) => {
    if (project.exportDespiteRisk && item.id.startsWith("V-")) return false;
    if (item.severity === "hard") return true;
    if (item.severity === "soft" && !project.softAccepted[item.id]) return true;
    return false;
  });
  const jsonText = JSON.stringify(
    {
      promptHash,
      catalogVersion: project.catalogVersion,
      engineVersion: ENGINE_VERSION,
      schemaVersion: SCHEMA_VERSION,
      seed: SEED,
      tier,
      variant,
      tokenEstimate,
      blocks: Object.fromEntries(blocks.map((block) => [block.id, block.body])),
      acceptance,
      diagnostics,
      budget,
      trace,
    },
    null,
    2,
  );

  return {
    prompt: issued,
    blocks,
    jsonText,
    diagnostics,
    blocking,
    budget,
    assets,
    a11y,
    acceptance,
    promptHash,
    catalogVersion: project.catalogVersion,
    engineVersion: ENGINE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    seed: SEED,
    tier,
    variant,
    trace,
    tokenEstimate,
    tokenLimit,
    snapshot,
    degradationNote: derived.note,
  };
}

export function recommendTier(project: Project): Tier {
  const current = compose(project);
  const needsAPerson = current.diagnostics.some(
    (item) =>
      item.severity === "hard" &&
      (item.id.startsWith("hard:param") || item.id.startsWith("hard:unassigned") || item.id.startsWith("hard:yanked") || item.id.startsWith("hard:model")),
  );
  if (needsAPerson) return project.tier;
  const tiers: Tier[] = [1, 2, 3, 4];
  for (const tier of tiers) {
    const result = compose(project, { tier, variant: project.variant });
    if (!result.diagnostics.some((item) => item.severity === "hard")) return tier;
  }
  return 4;
}

export function migrationProposal(project: Project): MigrationProposal | null {
  if (project.catalogVersion >= CATALOG_VERSION) return null;
  const fromSnap = SNAPSHOTS[project.catalogVersion];
  const toSnap = SNAPSHOTS[CATALOG_VERSION];
  if (!fromSnap || !toSnap) return null;
  const changes: MigrationChange[] = [];
  const unchanged: string[] = [];
  for (const effectId of Object.keys(toSnap)) {
    const fromVersion = fromSnap[effectId];
    const toVersion = toSnap[effectId];
    const onPage = [
      ...new Set(
        project.sections.flatMap((section) =>
          section.effects.filter((effect) => effect.effectId === effectId).map((effect) => effect.effectVersion),
        ),
      ),
    ].filter((version) => version !== toVersion);
    if ((!fromVersion || fromVersion === toVersion) && onPage.length === 0) {
      unchanged.push(effectId);
      continue;
    }
    const fromShown = onPage[0] ?? fromVersion;
    const note = MIGRATION_NOTES[`${effectId}@${fromVersion}->${toVersion}`];
    const record = resolveRecord(effectId, toVersion);
    const live = resolveRecord(effectId, fromShown);
    const drift = onPage.length > 0 && fromShown !== fromVersion ? ` Na stronie jest ${onPage.join(", ")}${live?.lifecycle === "yanked" ? ", status yanked" : ""}.` : "";
    changes.push({
      effectId,
      name: record?.name ?? effectId,
      fromVersion: fromShown,
      toVersion,
      kind: live?.lifecycle === "yanked" ? "major" : (note?.kind ?? "minor"),
      detail: `${note?.detail ?? `${effectId} ${fromVersion} → ${toVersion}.`}${drift}`,
    });
  }
  return {
    from: project.catalogVersion,
    to: CATALOG_VERSION,
    changes,
    unchanged,
    summary: changes.length
      ? `Propozycja, nie wykonana zmiana. Katalog ${project.catalogVersion} → ${CATALOG_VERSION}. Historia promptów zostaje przy swoich wersjach.`
      : `Katalog ${project.catalogVersion} nie ma różnic efektów względem ${CATALOG_VERSION}. Można podnieść sam numer katalogu.`,
  };
}

export function applyMigration(project: Project, at: string): { project: Project; notes: string[] } {
  const proposal = migrationProposal(project);
  if (!proposal) return { project, notes: [] };
  const notes = proposal.changes.map((change) => change.detail);
  const next: Project = {
    ...project,
    catalogVersion: proposal.to,
    migrationDeferred: false,
    sections: project.sections.map((section) => ({
      ...section,
      effects: section.effects.map((effect) => {
        const pinned = pinnedVersion(proposal.to, effect.effectId);
        return pinned ? { ...effect, effectVersion: pinned } : effect;
      }),
    })),
    migrationLog: [...project.migrationLog, { from: proposal.from, to: proposal.to, at, notes }],
    status: project.status === "archived" ? "archived" : "draft",
  };
  return { project: next, notes };
}

function outsideNoise(code: string): string {
  const withoutComments = code.replace(/<!--[\s\S]*?-->/g, "");
  const withoutTags = withoutComments.replace(/<[^>]+>/g, " ");
  return withoutTags.replace(/"(?:\\.|[^"\\])*"/g, "\"\"").replace(/'(?:\\.|[^'\\])*'/g, "''");
}

function tagsOf(code: string): string {
  const withoutComments = code.replace(/<!--[\s\S]*?-->/g, "");
  return (withoutComments.match(/<[^>]+>/g) ?? []).join("\n");
}

function hasExactAttr(tags: string, marker: string): boolean {
  const parsed = marker.match(/^([A-Za-z_:][\w:.-]*)="([^"]*)"$/);
  if (!parsed) return marker.length > 0 && tags.includes(marker);
  const name = parsed[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const value = parsed[2].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[\\s])${name}="${value}"(?=[\\s/>])`).test(tags);
}

export function checkFeedback(code: string, result: ComposeResult, manual: Record<string, boolean>): FeedbackRow[] {
  const quiet = outsideNoise(code);
  const tags = tagsOf(code);
  return result.acceptance.map((item) => {
    if (item.type === "presence") {
      const marker = item.marker ?? "";
      const attr = hasExactAttr(tags, marker);
      const commentNeedle = item.yaml.match(/effect:[^\s"]+/)?.[0] ?? "";
      const commentOk = commentNeedle.length > 0 && new RegExp(`<!--[\\s\\S]*?${commentNeedle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?-->`).test(code);
      const pass = attr && commentOk;
      return {
        id: item.id,
        pass,
        auto: true,
        detail: pass
          ? "Atrybut ma dokładną wartość w tagu, a marker jest w komentarzu HTML."
          : "Dłuższa wartość, string albo sam komentarz nie liczą się. Potrzebny jest tag z dokładnym atrybutem i osobny komentarz <!-- effect:id@version -->.",
      };
    }
    if (item.type === "rule") {
      const pass = /@media\s*\(\s*prefers-reduced-motion\s*:/.test(quiet);
      return {
        id: item.id,
        pass,
        auto: true,
        detail: pass
          ? "Jest @media (prefers-reduced-motion: …) poza komentarzem i poza cudzysłowem."
          : "Zapytanie w komentarzu, w stringu albo samo słowo nie liczy się.",
      };
    }
    const pass = Boolean(manual[item.id]);
    return {
      id: item.id,
      pass,
      auto: false,
      detail: pass ? "Oznaczone ręcznie jako spełnione." : "Wymaga ręcznej oceny. Silnik nie udaje pomiaru Lighthouse.",
    };
  });
}

export function diffLines(a: string, b: string): DiffLine[] {
  const left = a.split("\n");
  const right = b.split("\n");
  if (left.length * right.length > 400000) {
    return [{ op: "eq", text: "Diff skrócony: bloki są za długie, porównaj je obok siebie." }];
  }
  const dp: number[][] = Array.from({ length: left.length + 1 }, () => Array(right.length + 1).fill(0));
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      dp[i][j] = left[i] === right[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      out.push({ op: "eq", text: left[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ op: "del", text: left[i] });
      i += 1;
    } else {
      out.push({ op: "add", text: right[j] });
      j += 1;
    }
  }
  while (i < left.length) out.push({ op: "del", text: left[i++] });
  while (j < right.length) out.push({ op: "add", text: right[j++] });
  return out;
}

export function estimateOverLimit(result: ComposeResult): boolean {
  return result.tokenEstimate > result.tokenLimit;
}
