export const SCHEMA_VERSION = "1.0";
export const ENGINE_VERSION = "1.3.0";
export const CATALOG_VERSION = 2;
/** The engine does not sample anything. Seed stays 0 so the determinism tuple is explicit. */
export const SEED = 0;

export type Mode = "full-page" | "single-effect" | "extend-existing" | "from-combination";
export type Ambition = "lean" | "balanced" | "max";
export type TargetModel = "claude" | "v0" | "lovable" | "cursor" | "universal";
export type Status = "draft" | "ready" | "generated" | "verified" | "archived";
export type Intensity = "subtle" | "standard" | "strong";
export type Trigger = "hover" | "scroll" | "click" | "always" | "in-view";
export type SectionType =
  | "hero"
  | "about"
  | "features"
  | "gallery"
  | "pricing"
  | "cta"
  | "contact"
  | "footer"
  | "stage"
  | "custom";
export type SectionGroup = "main" | "footer" | "modal";
export type SectionStatus = "must-have" | "nice-to-have";
export type Priority = "must" | "optional";
export type Lifecycle = "active" | "deprecated" | "retired" | "yanked";
export type Cost = "low" | "medium" | "high";
export type Compat = "full" | "partial" | "none";
export type A11yTier = "strict" | "very-strict";
export type MobileStrategy = "same" | "simplified" | "disabled-per-effect";
export type DoNotCategory = "technical" | "visual" | "behavioral";
export type VariantId = "lean" | "standard" | "max";
export type Tier = 1 | 2 | 3 | 4;
export type ReducedMotion = "static" | "instant" | "no-op";
export type View =
  | "dashboard"
  | "brief"
  | "effects"
  | "structure"
  | "constraints"
  | "prompt"
  | "verify"
  | "contract";
export type PromptBlockId =
  | "project"
  | "stack"
  | "tokens"
  | "motion"
  | "constraints"
  | "structure"
  | "assets"
  | "donot"
  | "acceptance"
  | "appendix";
export type Tech = "css" | "svg" | "canvas" | "threejs" | "webgl";
export type Category = "micro-interaction" | "scroll" | "3d" | "shader" | "transition" | "type";
export type EffectParams = Record<string, string | number | boolean | null>;

export type ContextQuestion = {
  id: string;
  question: string;
  type: "enum" | "text" | "number" | "boolean";
  options?: string[];
  sectionTypes: SectionType[] | null;
  required: boolean;
  min?: number;
  max?: number;
};

export type ConflictRule = {
  withEffectId: string;
  severity: "hard" | "soft" | "info";
  condition: "same-section" | "same-page";
  reason: string;
  suggestion: string;
};

export type AssetRequirement = {
  kind: string;
  format: string;
  dimensions: string;
  maxSizeKB: number;
  notes: string;
};

export type EffectSkill = {
  name: string;
  kind: "skill" | "reference";
  source: string;
  url: string;
  stack: string;
  rules: string[];
};

export type EffectRecord = {
  id: string;
  version: string;
  lifecycle: Lifecycle;
  replacedBy: string | null;
  name: string;
  description: string;
  category: Category;
  tech: Tech[];
  targetModelCompat: Record<TargetModel, Compat>;
  perfCost: { desktop: Cost; mobile: Cost; gpu: boolean; roughNotes: string };
  mobileSafe: boolean;
  a11y: {
    prefersReducedMotion: "static-image" | "instant-state" | "no-op";
    keyboardNav: "required" | "recommended" | "none";
    focusManagement: "none" | "preserve" | "trap";
    contrastImpact: "none" | "may-reduce" | "significantly-reduces";
    screenReaderNotes: string;
  };
  motionBudget: { maxDurationMs: number | null; maxLoops: number | null; interruptible: boolean };
  sectionFit: SectionType[];
  defaultParams: EffectParams;
  intensityPresets: Record<Intensity, EffectParams>;
  contextQuestions: ContextQuestion[];
  promptTemplate: string;
  promptTemplateShort: string;
  fallbackStrategy: { noWebGL: string; noJS: string; reducedMotion: string; slowNetwork: string };
  fallbackHint: string;
  assetRequirements: AssetRequirement[];
  conflicts: ConflictRule[];
  integrationRules: string[];
  skill: EffectSkill;
};

export type CombinationSection = {
  type: SectionType;
  group: SectionGroup;
  status: SectionStatus;
  content: string;
  effects: Array<{ effectId: string; intensity: Intensity; trigger: Trigger; priority: Priority; params?: EffectParams }>;
};

export type Combination = {
  id: string;
  version: string;
  name: string;
  description: string;
  industry: string;
  recommendedFor: string;
  ambition: Ambition;
  sections: CombinationSection[];
  blocked?: boolean;
  blockedMessage?: string;
};

export type DesignTokens = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  foreground: string;
  headingFamily: string;
  bodyFamily: string;
  scale: string;
  weights: string;
  spacingScale: string;
  motionDurationMs: number;
  motionEasing: string;
  reducedMotionPolicy: ReducedMotion;
};

export type EffectInstance = {
  instanceId: string;
  effectId: string;
  effectVersion: string;
  priority: Priority;
  intensity: Intensity;
  trigger: Trigger;
  params: EffectParams;
  budgetOverride: { reason: string; acknowledgedAt: string } | null;
};

export type Section = {
  id: string;
  type: SectionType;
  group: SectionGroup;
  order: number;
  status: SectionStatus;
  content: string;
  effects: EffectInstance[];
};

export type DoNotRule = {
  id: string;
  category: DoNotCategory;
  rule: string;
  system: boolean;
};

export type PaletteSelection = {
  effectId: string;
  priority: Priority;
  /** Remembered before the effect is placed on a section. Instances keep their own intensity. */
  intensity?: Intensity;
};

export type Brief = {
  goal: string;
  businessContext: string;
  pageLanguage: string;
  promptLanguage: string;
  targetModel: TargetModel;
  ambition: Ambition;
  stack: string;
  stackNotes: string;
};

export type PerformanceBudget = {
  maxJSBundleKB: number;
  maxImageKB: number;
  maxNetworkRequests: number;
  maxDOMNodes: number;
  maxTotalTransferKB: number;
  maxTTIms: number;
  maxLCPms: number;
  maxCLS: number;
};

export type HistoryEntry = {
  promptHash: string;
  catalogVersion: number;
  engineVersion: string;
  schemaVersion: string;
  seed: number;
  tier: Tier;
  variant: VariantId;
  generatedAt: string;
  promptText: string;
  jsonSnapshot: string;
};

export type FeedbackEntry = {
  promptHash: string;
  at: string;
  results: Array<{ id: string; pass: boolean; detail: string }>;
};

export type Project = {
  schemaVersion: string;
  id: string;
  status: Status;
  parentProjectId: string | null;
  variantOf: string | null;
  combinationOrigin: { id: string; version: string } | null;
  metadata: { name: string; createdAt: string; updatedAt: string };
  mode: Mode;
  catalogVersion: number;
  migrationDeferred: boolean;
  brief: Brief;
  designTokens: DesignTokens;
  selections: PaletteSelection[];
  sections: Section[];
  globalConstraints: {
    performanceBudget: PerformanceBudget;
    accessibilityBaseline: { tier: A11yTier };
    mobilePolicy: { strategy: MobileStrategy };
    doNotRules: DoNotRule[];
  };
  softAccepted: Record<string, string>;
  assetAck: Record<string, boolean>;
  yankedAccepted: Record<string, string>;
  /** Chosen alternative for each prompt gap. Missing id means the first alternative. */
  resolutions?: Record<string, string>;
  /** Explicit answers the validator must not invent. */
  answers?: { email?: string };
  /** User chose to export even though V-* errors remain. */
  exportDespiteRisk?: boolean;
  appendixNiceToHave: boolean;
  tier: Tier;
  variant: VariantId;
  blockEdits: Partial<Record<VariantId, Partial<Record<PromptBlockId, string>>>>;
  history: HistoryEntry[];
  feedbackCode: string;
  manualAc: Record<string, boolean>;
  feedback: FeedbackEntry[];
  migrationLog: Array<{ from: number; to: number; at: string; notes: string[] }>;
};

export const BLOCK_ORDER: PromptBlockId[] = [
  "project",
  "stack",
  "tokens",
  "motion",
  "constraints",
  "structure",
  "assets",
  "donot",
  "acceptance",
  "appendix",
];

export const BLOCK_TITLE: Record<PromptBlockId, string> = {
  project: "1. PROJECT + GOAL",
  stack: "2. TARGET STACK + TARGET MODEL",
  tokens: "3. DESIGN TOKENS",
  motion: "4. MOTION LANGUAGE",
  constraints: "5. GLOBAL CONSTRAINTS",
  structure: "6. PAGE STRUCTURE",
  assets: "7. ASSET CHECKLIST",
  donot: "8. DO NOT",
  acceptance: "9. ACCEPTANCE CRITERIA",
  appendix: "10. APPENDIX",
};

export const MODEL_TOKEN_LIMIT: Record<TargetModel, number> = {
  claude: 8000,
  cursor: 6000,
  universal: 4500,
  v0: 3500,
  lovable: 3500,
};

export type Diagnostic = {
  id: string;
  severity: "hard" | "soft" | "info";
  message: string;
  suggestion: string;
  elevated: boolean;
  /** Effect id when the row needs an explicit accept, for example yanked. */
  targetId?: string;
};

export type BudgetReport = {
  midpointMs: number;
  lowMs: number;
  highMs: number;
  uncertainty: "±30%";
  disclaimer: string;
  method: string;
  lines: string[];
  overTTI: boolean;
  jsEstimateKB: number;
  jsLowKB: number;
  jsHighKB: number;
  jsOver: boolean;
  gpuCount: number;
};

export type AssetGap = {
  key: string;
  effectId: string;
  effectName: string;
  kind: string;
  format: string;
  dimensions: string;
  maxSizeKB: number;
  notes: string;
  acked: boolean;
};

export type AcCheck = {
  id: string;
  type: "lighthouse" | "presence" | "rule" | "manual";
  auto: boolean;
  marker?: string;
  yaml: string;
};
