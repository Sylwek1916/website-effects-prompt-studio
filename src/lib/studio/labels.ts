import type {
  A11yTier,
  Ambition,
  Category,
  Cost,
  DoNotCategory,
  Intensity,
  MobileStrategy,
  Mode,
  Priority,
  SectionGroup,
  SectionStatus,
  SectionType,
  Status,
  TargetModel,
  Tier,
  Trigger,
  VariantId,
  View,
} from "./types";

export const MODE_LABEL: Record<Mode, string> = {
  "full-page": "Pełna strona",
  "single-effect": "Pojedynczy efekt",
  "extend-existing": "Rozszerzenie istniejącej",
  "from-combination": "Start z kombinacji",
};

export const MODE_HINT: Record<Mode, string> = {
  "full-page": "Brief, efekty, sekcje, limity i jeden złożony prompt.",
  "single-effect": "Izolowany prompt testowy. Bez struktury strony.",
  "extend-existing": "Dokleja efekty do istniejącego stacku. Nie przepisuje strony.",
  "from-combination": "Kopiuje gotowy szablon do nowego projektu. Bez żywej referencji.",
};

export const VIEW_LABEL: Record<View, string> = {
  dashboard: "Projekty",
  brief: "Brief",
  effects: "Efekty",
  structure: "Struktura",
  constraints: "Limity",
  prompt: "Prompt",
  verify: "Weryfikacja",
  contract: "Kontrakt",
};

export const STATUS_LABEL: Record<Status, string> = {
  draft: "Szkic",
  ready: "Gotowy",
  generated: "Wygenerowany",
  verified: "Zweryfikowany",
  archived: "Archiwum",
};

export const COST_LABEL: Record<Cost, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  "micro-interaction": "Mikrointerakcja",
  scroll: "Scroll",
  "3d": "3D",
  shader: "Shader",
  transition: "Przejście",
  type: "Typografia",
};

export const SECTION_LABEL: Record<SectionType, string> = {
  hero: "Hero",
  about: "O marce",
  features: "Funkcje",
  gallery: "Galeria",
  pricing: "Cennik",
  cta: "CTA",
  contact: "Kontakt",
  footer: "Stopka",
  stage: "Scena testowa",
  custom: "Własna",
};

export const GROUP_LABEL: Record<SectionGroup, string> = {
  main: "Główna",
  footer: "Stopka",
  modal: "Modal",
};

export const SECTION_STATUS_LABEL: Record<SectionStatus, string> = {
  "must-have": "Must-have",
  "nice-to-have": "Nice-to-have",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  must: "Must-have",
  optional: "Opcjonalny",
};

export const INTENSITY_LABEL: Record<Intensity, string> = {
  subtle: "Subtelna",
  standard: "Standard",
  strong: "Mocna",
};

export const TRIGGER_LABEL: Record<Trigger, string> = {
  hover: "Hover",
  scroll: "Scroll",
  click: "Klik",
  always: "Zawsze",
  "in-view": "Wejście w widok",
};

export const MODEL_LABEL: Record<TargetModel, string> = {
  universal: "Uniwersalny",
  claude: "Claude",
  v0: "v0",
  lovable: "Lovable",
  cursor: "Cursor",
};

export const AMBITION_LABEL: Record<Ambition, string> = {
  lean: "Oszczędny",
  balanced: "Zbalansowany",
  max: "Maksymalny",
};

export const VARIANT_LABEL: Record<VariantId, string> = {
  lean: "Oszczędny",
  standard: "Standard",
  max: "Maksymalny",
};

export const TIER_LABEL: Record<Tier, string> = {
  1: "Tier 1 · pełny",
  2: "Tier 2 · bez opcjonalnych",
  3: "Tier 3 · tylko must-have",
  4: "Tier 4 · sama struktura",
};

export const A11Y_LABEL: Record<A11yTier, string> = {
  strict: "Baseline (włączony)",
  "very-strict": "Zaostrzony",
};

export const MOBILE_LABEL: Record<MobileStrategy, string> = {
  same: "Tak samo jak desktop",
  simplified: "Uproszczone",
  "disabled-per-effect": "Wyłącz niebezpieczne",
};

export const DONOT_LABEL: Record<DoNotCategory, string> = {
  technical: "Techniczne",
  visual: "Wizualne",
  behavioral: "Behawioralne",
};

export const STACK_OPTIONS = [
  { id: "greenfield-html", label: "Nowa strona, HTML/CSS/JS" },
  { id: "greenfield-react", label: "Nowa strona, React" },
  { id: "existing-html", label: "Istniejąca, HTML/CSS/JS" },
  { id: "existing-react", label: "Istniejąca, React" },
  { id: "existing-next", label: "Istniejąca, Next.js" },
  { id: "existing-vue", label: "Istniejąca, Vue" },
  { id: "unknown", label: "Stack nieustalony" },
];
