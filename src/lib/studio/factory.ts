import { getCombination, pinnedVersion } from "./catalog";
import {
  CATALOG_VERSION,
  SCHEMA_VERSION,
  type Brief,
  type DesignTokens,
  type DoNotRule,
  type EffectInstance,
  type Mode,
  type PerformanceBudget,
  type Priority,
  type Project,
  type Section,
  type SectionType,
  type View,
} from "./types";

export function uid(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function defaultTokens(): DesignTokens {
  return {
    primary: "#f3f3f3",
    secondary: "#a3a3a3",
    accent: "#ff6b35",
    background: "#0c0c0c",
    foreground: "#f3f3f3",
    headingFamily: "system-ui",
    bodyFamily: "system-ui",
    scale: "1.25",
    weights: "500 / 600",
    spacingScale: "8",
    motionDurationMs: 220,
    motionEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    reducedMotionPolicy: "static",
  };
}

export function defaultBudget(): PerformanceBudget {
  return {
    maxJSBundleKB: 180,
    maxImageKB: 400,
    maxNetworkRequests: 24,
    maxDOMNodes: 1500,
    maxTotalTransferKB: 900,
    maxTTIms: 3500,
    maxLCPms: 2500,
    maxCLS: 0.1,
  };
}

export function systemRules(): DoNotRule[] {
  return [
    { id: "sys-tech-1", category: "technical", system: true, rule: "Do not add a second WebGL context." },
    { id: "sys-tech-2", category: "technical", system: true, rule: "Do not import an animation library the effect template does not name." },
    { id: "sys-tech-3", category: "technical", system: true, rule: "Do not block first paint on effect code." },
    { id: "sys-vis-1", category: "visual", system: true, rule: "Do not add colors, typefaces, or sections that are not listed." },
    { id: "sys-vis-2", category: "visual", system: true, rule: "Do not use purple gradients, glassmorphism blobs, or generic hero meshes." },
    { id: "sys-beh-1", category: "behavioral", system: true, rule: "Do not autoplay sound." },
    { id: "sys-beh-2", category: "behavioral", system: true, rule: "Do not trap scroll." },
    { id: "sys-beh-3", category: "behavioral", system: true, rule: "Do not disable the accessibility baseline." },
  ];
}

export function emptyBrief(mode: Mode): Brief {
  return {
    goal: "",
    businessContext: "",
    pageLanguage: "pl",
    promptLanguage: "pl",
    targetModel: "universal",
    ambition: "balanced",
    stack: mode === "extend-existing" ? "existing-react" : "greenfield-html",
    stackNotes: "",
  };
}

function blankProject(mode: Mode, name: string): Project {
  const stamp = nowIso();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: uid(),
    status: "draft",
    parentProjectId: null,
    variantOf: null,
    combinationOrigin: null,
    metadata: { name, createdAt: stamp, updatedAt: stamp },
    mode,
    catalogVersion: CATALOG_VERSION,
    migrationDeferred: false,
    brief: emptyBrief(mode),
    designTokens: defaultTokens(),
    selections: [],
    sections: [],
    globalConstraints: {
      performanceBudget: defaultBudget(),
      accessibilityBaseline: { tier: "strict" },
      mobilePolicy: { strategy: "simplified" },
      doNotRules: systemRules(),
    },
    softAccepted: {},
    assetAck: {},
    yankedAccepted: {},
    resolutions: {},
    answers: {},
    exportDespiteRisk: false,
    appendixNiceToHave: false,
    tier: 1,
    variant: "standard",
    blockEdits: {},
    history: [],
    feedbackCode: "",
    manualAc: {},
    feedback: [],
    migrationLog: [],
  };
}

function makeSection(type: SectionType, order: number, status: Section["status"], content: string, group: Section["group"] = type === "footer" ? "footer" : "main"): Section {
  return { id: uid(), type, group, order, status, content, effects: [] };
}

function makeInstance(effectId: string, catalogVersion: number, priority: Priority, partial?: Partial<EffectInstance>): EffectInstance {
  const version = pinnedVersion(catalogVersion, effectId) ?? "1.0.0";
  return {
    instanceId: uid(),
    effectId,
    effectVersion: version,
    priority,
    intensity: partial?.intensity ?? "standard",
    trigger: partial?.trigger ?? "in-view",
    params: partial?.params ? { ...partial.params } : {},
    budgetOverride: null,
  };
}

export function stepsFor(mode: Mode): View[] {
  if (mode === "single-effect") return ["brief", "effects", "constraints", "prompt", "verify"];
  return ["brief", "effects", "structure", "constraints", "prompt", "verify"];
}

export function createProject(mode: Mode, combinationId?: string): Project {
  const combo = combinationId ? getCombination(combinationId) : undefined;
  const project = blankProject(mode, combo ? combo.name : "Nowy projekt");
  if (combo) {
    project.mode = "from-combination";
    project.combinationOrigin = { id: combo.id, version: combo.version };
    project.brief.ambition = combo.ambition;
    project.brief.businessContext = combo.recommendedFor;
    project.brief.goal = combo.recommendedFor;
    project.sections = combo.sections.map((section, index) => {
      const created = makeSection(section.type, index + 1, section.status, section.content, section.group);
      created.effects = section.effects.map((effect) =>
        makeInstance(effect.effectId, project.catalogVersion, effect.priority, {
          intensity: effect.intensity,
          trigger: effect.trigger,
          params: effect.params,
        }),
      );
      return created;
    });
  } else if (mode === "single-effect") {
    project.sections = [makeSection("stage", 1, "must-have", "Jedna scena testowa. Treść podana tutaj, bez dorabiania.")];
  } else if (mode === "extend-existing") {
    project.sections = [
      makeSection("hero", 1, "must-have", "Istniejący hero. Dopisz tylko to, co już jest na stronie."),
      makeSection("about", 2, "must-have", "Istniejący blok treści."),
      makeSection("contact", 3, "must-have", "Istniejący kontakt."),
    ];
  } else {
    project.sections = [
      makeSection("hero", 1, "must-have", ""),
      makeSection("about", 2, "must-have", ""),
      makeSection("gallery", 3, "nice-to-have", ""),
      makeSection("contact", 4, "must-have", ""),
    ];
  }
  project.selections = selectionsFrom(project.sections);
  return project;
}

export function selectionsFrom(sections: Section[]): Project["selections"] {
  const map = new Map<string, Priority>();
  for (const section of sections) {
    for (const effect of section.effects) {
      const prev = map.get(effect.effectId);
      map.set(effect.effectId, prev === "must" || effect.priority === "must" ? "must" : "optional");
    }
  }
  return [...map.entries()].map(([effectId, priority]) => ({ effectId, priority }));
}

export function createMigrationSample(): Project {
  const project = createProject("full-page");
  project.metadata.name = "Przykład migracji v1";
  project.catalogVersion = 1;
  project.brief.goal = "Landing jednego produktu. Bez opinii, cen i nagród, których nie ma w treści.";
  project.brief.businessContext = "Projekt zapisany przy katalogu v1. Venom Button jest przypięty do wyrzuconej 0.9.0.";
  project.brief.targetModel = "universal";
  const hero = project.sections.find((section) => section.type === "hero");
  const contact = project.sections.find((section) => section.type === "contact");
  if (hero) {
    hero.content = "Nazwa produktu i jedno zdanie.";
    hero.effects = [makeInstance("before-after-hero", 1, "must", { trigger: "always", params: { leftLabel: "Przed", rightLabel: "Po" } })];
  }
  if (contact) {
    contact.content = "Jeden przycisk kontaktu.";
    contact.effects = [makeInstance("venom-button", 1, "must", { trigger: "hover", params: { label: "Napisz" } })];
    contact.effects[0].effectVersion = "0.9.0";
  }
  project.selections = selectionsFrom(project.sections);
  return project;
}

export function cloneAsVariant(source: Project): Project {
  const stamp = nowIso();
  const copy = structuredClone(source);
  copy.id = uid();
  copy.parentProjectId = source.id;
  copy.variantOf = source.id;
  copy.status = "draft";
  copy.metadata = { name: `${source.metadata.name} · wariant`, createdAt: stamp, updatedAt: stamp };
  copy.history = [];
  copy.feedback = [];
  copy.feedbackCode = "";
  copy.blockEdits = {};
  return copy;
}

export function parseProject(value: unknown): Project | null {
  if (!value || typeof value !== "object") return null;
  const project = value as Partial<Project>;
  if (project.schemaVersion !== SCHEMA_VERSION) return null;
  if (typeof project.id !== "string" || !project.mode || !project.brief || !Array.isArray(project.sections)) return null;
  if (!project.metadata || typeof project.metadata.name !== "string") return null;
  if (!project.globalConstraints?.performanceBudget || !project.globalConstraints.accessibilityBaseline || !project.globalConstraints.mobilePolicy) return null;
  if (!Array.isArray(project.globalConstraints.doNotRules)) return null;
  if (!project.designTokens || typeof project.designTokens.background !== "string") return null;
  if (!Array.isArray(project.selections) || typeof project.brief.targetModel !== "string" || typeof project.brief.goal !== "string") return null;
  for (const section of project.sections) {
    if (!section || typeof section !== "object") return null;
    if (typeof section.id !== "string" || typeof section.type !== "string" || !Array.isArray(section.effects)) return null;
  }
  return project as Project;
}
