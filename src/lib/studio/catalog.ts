import { SKILLS } from "./skills";
import type {
  Category,
  Combination,
  Compat,
  ConflictRule,
  Cost,
  EffectParams,
  EffectRecord,
  Intensity,
  SectionType,
  TargetModel,
  Tech,
} from "./types";

export const EFFECT_ORDER = [
  "exploded-view",
  "before-after-hero",
  "liquid-distortion",
  "venom-button",
  "spiral-gallery",
  "particle-portrait",
  "image-accordion",
  "ascii-animation",
  "parallax-3d",
  "dither-explosion",
] as const;

const FULL: Record<TargetModel, Compat> = {
  claude: "full",
  v0: "full",
  lovable: "full",
  cursor: "full",
  universal: "full",
};

const WEBGL: Record<TargetModel, Compat> = {
  claude: "full",
  v0: "partial",
  lovable: "partial",
  cursor: "full",
  universal: "partial",
};

const CANVAS: Record<TargetModel, Compat> = {
  claude: "full",
  v0: "partial",
  lovable: "partial",
  cursor: "full",
  universal: "full",
};

function presets(base: EffectParams, subtle: EffectParams, strong: EffectParams): Record<Intensity, EffectParams> {
  return { subtle, standard: base, strong };
}

function templates(id: string, name: string, behavior: string, short: string) {
  const tail = [
    "Section: {{sectionLabel}} (type {{sectionType}}, group {{group}}, {{sectionStatus}}).",
    "Priority: {{priority}}. Intensity: {{intensity}}. Trigger: {{trigger}}.",
    "Merged params (default → intensity preset → user): {{params}}.",
    `Marker attribute: data-effect="${id}".`,
    `Marker comment: <!-- effect:${id}@{{version}} -->.`,
    "Reduced motion policy {{reducedMotionPolicy}}: {{reducedMotion}}.",
    "Fallback if no WebGL: {{noWebGL}}. If no JS: {{noJS}}. If slow network: {{slowNetwork}}.",
    "Hint: {{fallbackHint}}",
    "Keyboard: {{keyboard}}. Focus: {{focus}}.",
    "Screen reader: {{sr}}.",
    "Contrast: {{contrast}}.",
    "Mobile policy {{mobileStrategy}}: {{mobileNote}}.",
    "Implementation:",
    "{{skillBlock}}",
    "Extend-existing integration: {{integration}}.",
    "Budget override: {{override}}.",
  ].join("\n");
  return {
    promptTemplate: `EFFECT ${name} (${id}@{{version}})\n${behavior}\n${tail}`,
    promptTemplateShort: `EFFECT ${name} (${id}@{{version}})\n${short}\nMarker: data-effect="${id}" and <!-- effect:${id}@{{version}} -->.\nParams: {{params}}.\nSkill: {{skillName}} ({{skillKind}}). Follow that block's rules. Do not add libraries it does not name.\nReduced motion: {{reducedMotion}}. Mobile: {{mobileNote}}.`,
  };
}

type Draft = {
  id: string;
  version?: string;
  lifecycle?: EffectRecord["lifecycle"];
  replacedBy?: string | null;
  name: string;
  description: string;
  category: Category;
  tech: Tech[];
  compat: Record<TargetModel, Compat>;
  desktop: Cost;
  mobile: Cost;
  gpu: boolean;
  roughNotes: string;
  mobileSafe: boolean;
  reduced: EffectRecord["a11y"]["prefersReducedMotion"];
  keyboard: EffectRecord["a11y"]["keyboardNav"];
  focus: EffectRecord["a11y"]["focusManagement"];
  contrast: EffectRecord["a11y"]["contrastImpact"];
  sr: string;
  maxDurationMs: number | null;
  maxLoops: number | null;
  sectionFit: SectionType[];
  defaultParams: EffectParams;
  subtle: EffectParams;
  strong: EffectParams;
  questions: EffectRecord["contextQuestions"];
  behavior: string;
  short: string;
  fallback: EffectRecord["fallbackStrategy"];
  fallbackHint: string;
  assets: EffectRecord["assetRequirements"];
  conflicts: ConflictRule[];
  integrationRules: string[];
};

function make(d: Draft): EffectRecord {
  const text = templates(d.id, d.name, d.behavior, d.short);
  return {
    id: d.id,
    version: d.version ?? "1.0.0",
    lifecycle: d.lifecycle ?? "active",
    replacedBy: d.replacedBy ?? null,
    name: d.name,
    description: d.description,
    category: d.category,
    tech: d.tech,
    targetModelCompat: d.compat,
    perfCost: { desktop: d.desktop, mobile: d.mobile, gpu: d.gpu, roughNotes: d.roughNotes },
    mobileSafe: d.mobileSafe,
    a11y: {
      prefersReducedMotion: d.reduced,
      keyboardNav: d.keyboard,
      focusManagement: d.focus,
      contrastImpact: d.contrast,
      screenReaderNotes: d.sr,
    },
    motionBudget: { maxDurationMs: d.maxDurationMs, maxLoops: d.maxLoops, interruptible: true },
    sectionFit: d.sectionFit,
    defaultParams: d.defaultParams,
    intensityPresets: presets(d.defaultParams, d.subtle, d.strong),
    contextQuestions: d.questions,
    promptTemplate: text.promptTemplate,
    promptTemplateShort: text.promptTemplateShort,
    fallbackStrategy: d.fallback,
    fallbackHint: d.fallbackHint,
    assetRequirements: d.assets,
    conflicts: d.conflicts,
    integrationRules: d.integrationRules,
    skill: SKILLS[d.id] ?? missingSkill(d.id),
  };
}

function missingSkill(id: string): never {
  throw new Error(`effect ${id} has no skill`);
}

const image = (notes: string, max = 280): EffectRecord["assetRequirements"] => [
  { kind: "image", format: "webp or jpg", dimensions: "1600px wide minimum", maxSizeKB: max, notes },
];

export const EFFECTS: EffectRecord[] = [
  make({
    id: "exploded-view",
    name: "Exploded View",
    description: "Obiekt rozkłada się na warstwy i składa z powrotem przy scrollu.",
    category: "3d",
    tech: ["threejs", "webgl"],
    compat: WEBGL,
    desktop: "high",
    mobile: "high",
    gpu: true,
    roughNotes: "Jeden kontekst WebGL. Koszt orientacyjny, nie pomiar klatek.",
    mobileSafe: false,
    reduced: "static-image",
    keyboard: "recommended",
    focus: "preserve",
    contrast: "none",
    sr: "Opisz stan złożony. Animacja jest dekoracyjna.",
    maxDurationMs: 1200,
    maxLoops: 1,
    sectionFit: ["hero", "features", "gallery"],
    defaultParams: { layers: 5, axis: "vertical" },
    subtle: { layers: 3, axis: "vertical" },
    strong: { layers: 8, axis: "radial" },
    questions: [
      {
        id: "layers",
        question: "Ile warstw ma się rozsunąć?",
        type: "number",
        sectionTypes: null,
        required: false,
        min: 2,
        max: 10,
      },
    ],
    behavior:
      "Separate the subject into ordered layers. Scrub the explode amount with scroll progress, one shot, then hold the assembled state. No second camera rig.",
    short: "Scroll-scrubbed layer separation, one shot, then hold.",
    fallback: { noWebGL: "static-image", noJS: "static-image", reducedMotion: "static-image", slowNetwork: "static-image" },
    fallbackHint: "Use a single assembled still. Do not fake depth with a CSS scale loop.",
    assets: [{ kind: "layered stills or glb", format: "png sequence or glb", dimensions: "square 1600", maxSizeKB: 500, notes: "Transparent layers, shared anchor." }],
    conflicts: [
      {
        withEffectId: "dither-explosion",
        severity: "hard",
        condition: "same-section",
        reason: "Dwa systemy eksplozji w jednej sekcji zacierają, co jest przyczyną ruchu.",
        suggestion: "Zostaw jeden efekt eksplozji albo przenieś drugi do innej sekcji.",
      },
      {
        withEffectId: "parallax-3d",
        severity: "soft",
        condition: "same-section",
        reason: "Dwie kamery 3D w jednej sekcji.",
        suggestion: "Zostaw jedną kamerę. Parallax może iść do sąsiedniej sekcji.",
      },
    ],
    integrationRules: ["Mount the canvas inside the existing hero slot. Do not replace the heading DOM."],
  }),
  make({
    id: "before-after-hero",
    name: "Before/After Hero",
    description: "Suwak porównuje dwa stany tego samego kadru.",
    category: "transition",
    tech: ["css", "svg"],
    compat: FULL,
    desktop: "medium",
    mobile: "medium",
    gpu: false,
    roughNotes: "Dwa obrazy i jeden uchwyt. Tanio, jeśli pliki są lekkie.",
    mobileSafe: true,
    reduced: "instant-state",
    keyboard: "required",
    focus: "preserve",
    contrast: "may-reduce",
    sr: "Podaj obie etykiety. Suwak jest kontrolką, nie dekoracją.",
    maxDurationMs: 200,
    maxLoops: null,
    sectionFit: ["hero", "about"],
    defaultParams: { start: 50 },
    subtle: { start: 62 },
    strong: { start: 40 },
    questions: [
      { id: "leftLabel", question: "Etykieta stanu lewego", type: "text", sectionTypes: null, required: true },
      { id: "rightLabel", question: "Etykieta stanu prawego", type: "text", sectionTypes: null, required: true },
    ],
    behavior:
      "A horizontal splitter compares two images of the same frame. Arrow keys move the handle. Do not crossfade. Do not distort either image.",
    short: "Keyboard-operable image splitter. No distortion.",
    fallback: { noWebGL: "css-only", noJS: "show-content", reducedMotion: "instant-state", slowNetwork: "static-image" },
    fallbackHint: "Without JS, stack the two states with their labels. Do not hide one.",
    assets: image("Dwa kadry o identycznym kadrze i proporcji.", 250),
    conflicts: [
      {
        withEffectId: "liquid-distortion",
        severity: "hard",
        condition: "same-section",
        reason: "Pole zniekształcenia rozjeżdża uchwyt porównania.",
        suggestion: "Porównanie zostaw czyste. Liquid daj w innej sekcji albo go usuń.",
      },
    ],
    integrationRules: ["Keep the existing headline. The splitter sits in the media slot only."],
  }),
  make({
    id: "liquid-distortion",
    name: "Liquid Distortion",
    description: "Obraz ugina się za kursorem. Jedno pole, bez drugiego shadera.",
    category: "shader",
    tech: ["webgl", "canvas"],
    compat: WEBGL,
    desktop: "high",
    mobile: "high",
    gpu: true,
    roughNotes: "Pełnoekranowy fragment shadera. Na telefonie zwykle za drogo.",
    mobileSafe: false,
    reduced: "static-image",
    keyboard: "none",
    focus: "none",
    contrast: "may-reduce",
    sr: "Obraz ma mieć tekst alternatywny stanu spoczynkowego. Shader jest dekoracyjny.",
    maxDurationMs: null,
    maxLoops: null,
    sectionFit: ["hero", "gallery"],
    defaultParams: { radius: 180 },
    subtle: { radius: 90 },
    strong: { radius: 280 },
    questions: [
      { id: "radius", question: "Promień ugięcia (px)", type: "number", sectionTypes: null, required: false, min: 40, max: 400 },
    ],
    behavior:
      "Displace the image toward the pointer inside one radius. Release back to rest when the pointer leaves. Do not run a second post effect.",
    short: "Single pointer displacement, returns to rest.",
    fallback: { noWebGL: "static-image", noJS: "static-image", reducedMotion: "static-image", slowNetwork: "static-image" },
    fallbackHint: "Show the undistorted image. Do not substitute a CSS blur loop.",
    assets: image("Jeden kadr bez tekstu w obszarze ugięcia.", 320),
    conflicts: [
      {
        withEffectId: "dither-explosion",
        severity: "hard",
        condition: "same-section",
        reason: "Dwa shadery na tym samym obrazie.",
        suggestion: "Zostaw jeden shader na sekcję.",
      },
      {
        withEffectId: "ascii-animation",
        severity: "soft",
        condition: "same-section",
        reason: "ASCII i liquid walczą o ten sam raster.",
        suggestion: "Rozdziel je na dwie sekcje.",
      },
    ],
    integrationRules: ["Replace only the existing media element. Leave surrounding layout untouched."],
  }),
  make({
    id: "venom-button",
    version: "0.9.0",
    lifecycle: "yanked",
    replacedBy: "venom-button@1.1.0",
    name: "Venom Button",
    description: "Stara wersja wypełnienia. Nie używać w nowych projektach.",
    category: "micro-interaction",
    tech: ["css", "svg"],
    compat: FULL,
    desktop: "low",
    mobile: "low",
    gpu: false,
    roughNotes: "Wycofana. Zostaje tylko po to, żeby dało się świadomie zaakceptować ryzyko.",
    mobileSafe: true,
    reduced: "instant-state",
    keyboard: "required",
    focus: "preserve",
    contrast: "may-reduce",
    sr: "Nazwa przycisku nie może zależeć od animacji.",
    maxDurationMs: 420,
    maxLoops: null,
    sectionFit: ["cta", "hero", "contact", "pricing"],
    defaultParams: { stretch: 1.08, snapMs: 280 },
    subtle: { stretch: 1.04, snapMs: 160 },
    strong: { stretch: 1.16, snapMs: 420 },
    questions: [{ id: "label", question: "Etykieta przycisku", type: "text", sectionTypes: null, required: true }],
    behavior: "Do not use this version. It is yanked.",
    short: "Yanked button. Do not generate it unless the project explicitly accepted the risk.",
    fallback: { noWebGL: "css-only", noJS: "show-content", reducedMotion: "instant-state", slowNetwork: "css-only" },
    fallbackHint: "Use a plain button.",
    assets: [],
    conflicts: [],
    integrationRules: ["Do not mount this version into an existing page."],
  }),
  make({
    id: "venom-button",
    version: "1.0.0",
    lifecycle: "deprecated",
    replacedBy: "venom-button@1.1.0",
    name: "Venom Button",
    description: "Wypełnienie przycisku ciągnie się za kursorem i wraca.",
    category: "micro-interaction",
    tech: ["css", "svg"],
    compat: FULL,
    desktop: "low",
    mobile: "low",
    gpu: false,
    roughNotes: "CSS i SVG. Najtańszy efekt w katalogu.",
    mobileSafe: true,
    reduced: "instant-state",
    keyboard: "required",
    focus: "preserve",
    contrast: "may-reduce",
    sr: "Nazwa przycisku nie może zależeć od animacji.",
    maxDurationMs: 420,
    maxLoops: null,
    sectionFit: ["cta", "hero", "contact", "pricing"],
    defaultParams: { stretch: 18, snapMs: 280 },
    subtle: { stretch: 8, snapMs: 180 },
    strong: { stretch: 36, snapMs: 420 },
    questions: [{ id: "label", question: "Etykieta przycisku", type: "text", sectionTypes: null, required: true }],
    behavior:
      "On pointer move the fill stretches toward the cursor by stretch px and eases back in snapMs. Do not add particles. Version 1.0.0 has no viscosity field — do not invent one.",
    short: "Cursor-follow fill on one control. No viscosity field in 1.0.0.",
    fallback: { noWebGL: "css-only", noJS: "show-content", reducedMotion: "instant-state", slowNetwork: "css-only" },
    fallbackHint: "Resting fill, visible focus ring, native click.",
    assets: [],
    conflicts: [],
    integrationRules: ["Style the existing button. Do not replace its click handler or form submit."],
  }),
  make({
    id: "venom-button",
    version: "1.1.0",
    name: "Venom Button",
    description: "Wypełnienie przycisku ciągnie się za kursorem i wraca.",
    category: "micro-interaction",
    tech: ["css", "svg"],
    compat: FULL,
    desktop: "low",
    mobile: "low",
    gpu: false,
    roughNotes: "CSS i SVG. Najtańszy efekt w katalogu.",
    mobileSafe: true,
    reduced: "instant-state",
    keyboard: "required",
    focus: "preserve",
    contrast: "may-reduce",
    sr: "Nazwa przycisku nie może zależeć od animacji.",
    maxDurationMs: 420,
    maxLoops: null,
    sectionFit: ["cta", "hero", "contact", "pricing"],
    defaultParams: { stretch: 18, snapMs: 280, viscosity: 0.45 },
    subtle: { stretch: 8, snapMs: 180, viscosity: 0.3 },
    strong: { stretch: 36, snapMs: 420, viscosity: 0.7 },
    questions: [
      { id: "label", question: "Etykieta przycisku", type: "text", sectionTypes: null, required: true },
      {
        id: "viscosity",
        question: "Lepkość (0–1, opcjonalnie)",
        type: "number",
        sectionTypes: null,
        required: false,
        min: 0,
        max: 1,
      },
    ],
    behavior:
      "On pointer move the fill stretches toward the cursor by stretch px and eases back in snapMs. Viscosity (0–1) only slows the follow. Do not add particles. This line exists because the record is 1.1.0.",
    short: "Cursor-follow fill. Include viscosity from the merged params.",
    fallback: { noWebGL: "css-only", noJS: "show-content", reducedMotion: "instant-state", slowNetwork: "css-only" },
    fallbackHint: "Resting fill, visible focus ring, native click.",
    assets: [],
    conflicts: [],
    integrationRules: ["Style the existing button. Do not replace its click handler or form submit."],
  }),
  make({
    id: "spiral-gallery",
    name: "Spiral Gallery",
    description: "Kadry leżą na spirali sterowanej scrollem.",
    category: "scroll",
    tech: ["canvas", "webgl"],
    compat: WEBGL,
    desktop: "high",
    mobile: "high",
    gpu: true,
    roughNotes: "Dużo obrazów na jednej ścieżce. Łatwo przekroczyć transfer.",
    mobileSafe: false,
    reduced: "static-image",
    keyboard: "recommended",
    focus: "preserve",
    contrast: "none",
    sr: "Każdy kadr ma własną nazwę. Spirala nie jest jedyną nawigacją.",
    maxDurationMs: null,
    maxLoops: 1,
    sectionFit: ["gallery", "hero"],
    defaultParams: { direction: "cw" },
    subtle: { direction: "cw" },
    strong: { direction: "ccw" },
    questions: [
      {
        id: "direction",
        question: "Kierunek spirali",
        type: "enum",
        options: ["cw", "ccw"],
        sectionTypes: null,
        required: false,
      },
    ],
    behavior:
      "Place images on one spiral path. Scroll rotates the path once. Provide a linear fallback list in the DOM for keyboard and screen readers.",
    short: "One scroll-driven spiral plus a linear DOM list.",
    fallback: { noWebGL: "css-only", noJS: "show-content", reducedMotion: "static-image", slowNetwork: "lazy-load" },
    fallbackHint: "The DOM list is the real gallery. The spiral is optional decoration.",
    assets: image("Seria 6–12 kadrów, wspólny krój.", 180),
    conflicts: [
      {
        withEffectId: "image-accordion",
        severity: "hard",
        condition: "same-section",
        reason: "Dwa wzorce galerii w jednej sekcji.",
        suggestion: "Jedna sekcja, jeden wzorzec galerii.",
      },
      {
        withEffectId: "particle-portrait",
        severity: "soft",
        condition: "same-section",
        reason: "Portret cząsteczkowy i spirala konkurują o uwagę i GPU.",
        suggestion: "Zostaw galerię albo portret.",
      },
    ],
    integrationRules: ["Keep any existing image links. The spiral may enhance them, not replace the hrefs."],
  }),
  make({
    id: "particle-portrait",
    name: "Particle Portrait",
    description: "Portret rozpada się na cząsteczki i składa z powrotem.",
    category: "shader",
    tech: ["canvas", "webgl"],
    compat: WEBGL,
    desktop: "high",
    mobile: "high",
    gpu: true,
    roughNotes: "Gęstość cząstek łatwo zabić na słabszym GPU.",
    mobileSafe: false,
    reduced: "static-image",
    keyboard: "none",
    focus: "none",
    contrast: "may-reduce",
    sr: "Treść portretu jest w alt i w podpisie, nie w cząsteczkach.",
    maxDurationMs: 1600,
    maxLoops: 1,
    sectionFit: ["hero", "about"],
    defaultParams: { density: "medium" },
    subtle: { density: "low" },
    strong: { density: "high" },
    questions: [{ id: "subject", question: "Kto lub co jest na portrecie?", type: "text", sectionTypes: null, required: true }],
    behavior:
      "Sample the portrait into particles, disperse once on enter, then reassemble and stop. Do not loop. Do not invent a biography.",
    short: "One disperse-and-reassemble. Then stop.",
    fallback: { noWebGL: "static-image", noJS: "static-image", reducedMotion: "static-image", slowNetwork: "static-image" },
    fallbackHint: "Show the still portrait and its caption. No particle polyfill.",
    assets: [{ kind: "portrait", format: "png or webp", dimensions: "1200px on the long edge", maxSizeKB: 300, notes: "Subject readable at rest." }],
    conflicts: [
      {
        withEffectId: "ascii-animation",
        severity: "hard",
        condition: "same-section",
        reason: "Dwa rastry tego samego portretu.",
        suggestion: "Zostaw jeden sposób rysowania portretu.",
      },
      {
        withEffectId: "dither-explosion",
        severity: "hard",
        condition: "same-section",
        reason: "Dwa rozpady tego samego obrazu.",
        suggestion: "Jeden rozpad na sekcję.",
      },
    ],
    integrationRules: ["Use the existing figure element. Do not rewrite the caption."],
  }),
  make({
    id: "image-accordion",
    name: "Image Accordion",
    description: "Panele obrazów rozwijają się przy hoverze lub fokuse.",
    category: "transition",
    tech: ["css"],
    compat: FULL,
    desktop: "medium",
    mobile: "low",
    gpu: false,
    roughNotes: "Czysty CSS. Na telefonie lepiej klik niż hover.",
    mobileSafe: true,
    reduced: "instant-state",
    keyboard: "required",
    focus: "preserve",
    contrast: "may-reduce",
    sr: "Każdy panel ma nazwę. Rozwinięcie nie może być jedynym nośnikiem tekstu.",
    maxDurationMs: 320,
    maxLoops: null,
    sectionFit: ["gallery", "features"],
    defaultParams: { panels: 4 },
    subtle: { panels: 3 },
    strong: { panels: 6 },
    questions: [
      { id: "panels", question: "Liczba paneli", type: "number", sectionTypes: null, required: false, min: 3, max: 6 },
    ],
    behavior:
      "Horizontal panels. Hover and focus expand one panel at a time. Touch uses click. Text inside a panel must also exist in the accessible name.",
    short: "One open panel at a time. Keyboard and click, not hover-only.",
    fallback: { noWebGL: "css-only", noJS: "show-content", reducedMotion: "instant-state", slowNetwork: "lazy-load" },
    fallbackHint: "Equal-width panels, all content visible, no motion.",
    assets: image("Osobny kadr na panel, ten sam kadr pionowy.", 200),
    conflicts: [],
    integrationRules: ["Do not remove existing links inside panels."],
  }),
  make({
    id: "ascii-animation",
    name: "ASCII Animation",
    description: "Kadr rysowany znakami, reaguje na kursor i zostawia czytelny oryginał.",
    category: "type",
    tech: ["canvas"],
    compat: CANVAS,
    desktop: "medium",
    mobile: "medium",
    gpu: false,
    roughNotes: "Canvas 2D, CPU. Nie dokłada WebGL, ale nie jest darmowy.",
    mobileSafe: true,
    reduced: "static-image",
    keyboard: "none",
    focus: "none",
    contrast: "significantly-reduces",
    sr: "Oryginalny obraz zostaje w DOM dla technologii asystujących.",
    maxDurationMs: null,
    maxLoops: null,
    sectionFit: ["hero", "about"],
    defaultParams: { charset: " .:-=+*#%@" },
    subtle: { charset: " ." },
    strong: { charset: " .:-=+*#%@$" },
    questions: [{ id: "charset", question: "Zestaw znaków", type: "text", sectionTypes: null, required: false }],
    behavior:
      "Render a live ASCII field from the image. Pointer shifts density only. Keep the source image in the DOM, visually hidden but available to assistive tech. Do not rasterize text content into ASCII.",
    short: "ASCII field plus the real image in the DOM.",
    fallback: { noWebGL: "css-only", noJS: "static-image", reducedMotion: "static-image", slowNetwork: "static-image" },
    fallbackHint: "Show the source image. Do not ship a static ASCII dump as the only content.",
    assets: image("Kadr o wyraźnym kontraście, bez drobnego tekstu.", 220),
    conflicts: [
      {
        withEffectId: "dither-explosion",
        severity: "soft",
        condition: "same-section",
        reason: "Dwa przetwarzania tego samego rastra.",
        suggestion: "Zostaw ASCII albo dither.",
      },
    ],
    integrationRules: ["Do not replace body copy with ASCII. Media slot only."],
  }),
  make({
    id: "parallax-3d",
    name: "3D Parallax",
    description: "Kilka planów przesuwa się z kursorem albo scrollem.",
    category: "3d",
    tech: ["threejs", "webgl"],
    compat: WEBGL,
    desktop: "medium",
    mobile: "high",
    gpu: true,
    roughNotes: "Tanio tylko przy dwóch–trzech planach i małych teksturach.",
    mobileSafe: false,
    reduced: "static-image",
    keyboard: "none",
    focus: "preserve",
    contrast: "none",
    sr: "Ruch planów jest dekoracyjny. Treść jest w HTML.",
    maxDurationMs: null,
    maxLoops: null,
    sectionFit: ["hero", "about", "features", "gallery"],
    defaultParams: { depth: "subtle", layers: 3 },
    subtle: { depth: "subtle", layers: 2 },
    strong: { depth: "deep", layers: 4 },
    questions: [
      {
        id: "depth",
        question: "Głębia",
        type: "enum",
        options: ["subtle", "deep"],
        sectionTypes: null,
        required: false,
      },
    ],
    behavior:
      "Two to four planes move a few percent with pointer or scroll. No orbit control. No continuous spin.",
    short: "A few planes, small offset, no orbit.",
    fallback: { noWebGL: "css-only", noJS: "static-image", reducedMotion: "static-image", slowNetwork: "static-image" },
    fallbackHint: "Flatten to one image. Do not keep a CSS parallax that still moves on reduced-motion.",
    assets: [{ kind: "depth planes", format: "png", dimensions: "1600px wide", maxSizeKB: 180, notes: "Two to four transparent planes." }],
    conflicts: [],
    integrationRules: ["Background treatment only. Do not wrap the existing text in the canvas."],
  }),
  make({
    id: "dither-explosion",
    name: "Dither Explosion",
    description: "Obraz rozsypuje się w dither i składa z powrotem jeden raz.",
    category: "shader",
    tech: ["webgl", "canvas"],
    compat: WEBGL,
    desktop: "high",
    mobile: "high",
    gpu: true,
    roughNotes: "Pełny przebieg shadera. Jeden raz, potem stop.",
    mobileSafe: false,
    reduced: "static-image",
    keyboard: "recommended",
    focus: "preserve",
    contrast: "significantly-reduces",
    sr: "Nie umieszczaj tekstu wewnątrz ditheru. Podpis zostaje w HTML.",
    maxDurationMs: 1400,
    maxLoops: 1,
    sectionFit: ["hero", "gallery"],
    defaultParams: { pattern: "bayer" },
    subtle: { pattern: "bayer" },
    strong: { pattern: "blue-noise" },
    questions: [
      {
        id: "pattern",
        question: "Wzór ditheru",
        type: "enum",
        options: ["bayer", "blue-noise"],
        sectionTypes: null,
        required: false,
      },
    ],
    behavior:
      "Ordered dither disperses the image once, then reassembles and stops. Trigger is the instance trigger. Do not loop.",
    short: "One dither burst, then the still image.",
    fallback: { noWebGL: "static-image", noJS: "static-image", reducedMotion: "static-image", slowNetwork: "static-image" },
    fallbackHint: "Resting image only. Do not animate a CSS pixelation filter instead.",
    assets: image("Kadr bez małego tekstu. Tekst sekcji jest osobno w HTML.", 300),
    conflicts: [],
    integrationRules: ["Do not dither navigation, buttons, or body text."],
  }),
];

export const SNAPSHOTS: Record<number, Record<string, string>> = {
  1: Object.fromEntries(EFFECT_ORDER.map((id) => [id, "1.0.0"])),
  2: Object.fromEntries(EFFECT_ORDER.map((id) => [id, id === "venom-button" ? "1.1.0" : "1.0.0"])),
};

export const MIGRATION_NOTES: Record<string, { kind: "patch" | "minor" | "major"; detail: string }> = {
  "venom-button@1.0.0->1.1.0": {
    kind: "minor",
    detail:
      "Venom Button 1.0.0 → 1.1.0. Nowe opcjonalne pole viscosity (domyślnie 0.45). stretch i snapMs dla tych samych intensywności zostają. Prompt zyska linię viscosity. Historia starych promptów nie jest przepisywana.",
  },
};

export function resolveRecord(effectId: string, version: string): EffectRecord | undefined {
  return EFFECTS.find((effect) => effect.id === effectId && effect.version === version);
}

export function pinnedVersion(catalogVersion: number, effectId: string): string | undefined {
  return SNAPSHOTS[catalogVersion]?.[effectId];
}

export function activeCatalog(): EffectRecord[] {
  const snap = SNAPSHOTS[2];
  return EFFECT_ORDER.map((id) => {
    const record = resolveRecord(id, snap[id]);
    if (!record) throw new Error(`Missing active record ${id}`);
    return record;
  });
}

export const COMBINATIONS: Combination[] = [
  {
    id: "product-reveal",
    version: "1.0.0",
    name: "Product Reveal",
    description: "Rozkładany produkt, potem akordeon i jeden przycisk.",
    industry: "Produkt",
    recommendedFor: "Sklep albo landing jednego przedmiotu, ambicja zbalansowana.",
    ambition: "balanced",
    sections: [
      {
        type: "hero",
        group: "main",
        status: "must-have",
        content: "Nazwa produktu. Jedno zdanie, co robi. Bez wymyślonych liczb.",
        effects: [{ effectId: "exploded-view", intensity: "standard", trigger: "scroll", priority: "must" }],
      },
      {
        type: "gallery",
        group: "main",
        status: "nice-to-have",
        content: "Cztery ujęcia. Podpis to nazwa ujęcia, nie slogan.",
        effects: [{ effectId: "image-accordion", intensity: "subtle", trigger: "hover", priority: "optional", params: { panels: 4 } }],
      },
      {
        type: "cta",
        group: "main",
        status: "must-have",
        content: "Jedno wezwanie. Cel linku podaje użytkownik.",
        effects: [{ effectId: "venom-button", intensity: "standard", trigger: "hover", priority: "must", params: { label: "Zobacz produkt" } }],
      },
    ],
  },
  {
    id: "editorial-split",
    version: "1.0.0",
    name: "Editorial Split",
    description: "Porównanie w hero, parallax w treści, akordeon w galerii.",
    industry: "Editorial",
    recommendedFor: "Materiał przed/po, ambicja oszczędna.",
    ambition: "lean",
    sections: [
      {
        type: "hero",
        group: "main",
        status: "must-have",
        content: "Tytuł materiału. Porównanie dotyczy jednego kadru.",
        effects: [
          {
            effectId: "before-after-hero",
            intensity: "subtle",
            trigger: "always",
            priority: "must",
            params: { leftLabel: "Przed", rightLabel: "Po" },
          },
        ],
      },
      {
        type: "about",
        group: "main",
        status: "must-have",
        content: "Trzy zdania kontekstu. Nic, czego nie ma w briefie.",
        effects: [{ effectId: "parallax-3d", intensity: "subtle", trigger: "scroll", priority: "optional" }],
      },
      {
        type: "contact",
        group: "main",
        status: "must-have",
        content: "Sposób kontaktu podany w briefie.",
        effects: [{ effectId: "venom-button", intensity: "subtle", trigger: "hover", priority: "must", params: { label: "Napisz" } }],
      },
    ],
  },
  {
    id: "fluid-portrait",
    version: "1.0.0",
    name: "Fluid Portrait",
    description: "Dwa efekty GPU i przycisk. Wygląda ciężko, szacunek TTI zwykle mieści się w progu.",
    industry: "Portfolio",
    recommendedFor: "Świadomie drogi hero. Ambicja maksymalna.",
    ambition: "max",
    sections: [
      {
        type: "hero",
        group: "main",
        status: "must-have",
        content: "Imię i jedna rola. Bez biografii wymyślonej przez model.",
        effects: [{ effectId: "liquid-distortion", intensity: "strong", trigger: "hover", priority: "must" }],
      },
      {
        type: "about",
        group: "main",
        status: "must-have",
        content: "Krótki podpis portretu.",
        effects: [
          {
            effectId: "particle-portrait",
            intensity: "standard",
            trigger: "in-view",
            priority: "must",
            params: { subject: "Portret z briefu" },
          },
        ],
      },
      {
        type: "cta",
        group: "main",
        status: "nice-to-have",
        content: "Jedno wezwanie.",
        effects: [{ effectId: "venom-button", intensity: "strong", trigger: "hover", priority: "optional", params: { label: "Kontakt" } }],
      },
    ],
  },
  {
    id: "depth-gallery",
    version: "1.0.0",
    name: "Depth Gallery",
    description: "Parallax na wejściu i spirala jako galeria. Bez drugiego wzorca galerii.",
    industry: "Wystawa",
    recommendedFor: "Seria prac, ambicja zbalansowana.",
    ambition: "balanced",
    sections: [
      {
        type: "hero",
        group: "main",
        status: "must-have",
        content: "Tytuł serii.",
        effects: [{ effectId: "parallax-3d", intensity: "standard", trigger: "scroll", priority: "must" }],
      },
      {
        type: "gallery",
        group: "main",
        status: "must-have",
        content: "Lista prac. Tytuł i rok, jeśli są w briefie.",
        effects: [{ effectId: "spiral-gallery", intensity: "standard", trigger: "scroll", priority: "must" }],
      },
      {
        type: "contact",
        group: "footer",
        status: "must-have",
        content: "Kontakt.",
        effects: [{ effectId: "venom-button", intensity: "subtle", trigger: "hover", priority: "optional", params: { label: "Napisz" } }],
      },
    ],
  },
  {
    id: "hover-cards",
    version: "1.0.0",
    name: "Hover Cards",
    description: "Karty, które otwierają się po najechaniu, fokusu i kliknięciu.",
    industry: "Oferta",
    recommendedFor: "Trzy cechy produktu, bez wymyślonych liczb.",
    ambition: "lean",
    sections: [
      {
        type: "features",
        group: "main",
        status: "must-have",
        content: "Trzy karty. Nazwa i jedno zdanie na kartę.",
        effects: [{ effectId: "image-accordion", intensity: "standard", trigger: "hover", priority: "must", params: { panels: 3 } }],
      },
    ],
  },
  {
    id: "scroll-reveal",
    version: "1.1.0",
    name: "Scroll Reveal",
    description: "Wejście odsłania się przy scrollu. Bez przejmowania paska przewijania.",
    industry: "Landing",
    recommendedFor: "Jedna historia czytana w dół.",
    ambition: "balanced",
    sections: [
      {
        type: "hero",
        group: "main",
        status: "must-have",
        content: "Tytuł i jedno zdanie. Reszta pojawia się niżej.",
        effects: [
          { effectId: "parallax-3d", intensity: "subtle", trigger: "scroll", priority: "must" },
          { effectId: "liquid-distortion", intensity: "subtle", trigger: "scroll", priority: "must" },
        ],
      },
    ],
  },
  {
    id: "text-animation",
    version: "1.0.0",
    name: "Text Animation",
    description: "Napis rysowany znakami. Oryginalny tekst zostaje w DOM.",
    industry: "Plakat",
    recommendedFor: "Krótki tytuł, nie akapit.",
    ambition: "lean",
    sections: [
      {
        type: "hero",
        group: "main",
        status: "must-have",
        content: "Jedno słowo albo krótki tytuł.",
        effects: [{ effectId: "ascii-animation", intensity: "standard", trigger: "in-view", priority: "must" }],
      },
    ],
  },
  {
    id: "czesci-samochodowe",
    version: "3.0.0",
    name: "Części samochodowe",
    description: "Sklep części. Statyczny schemat, cztery grupy i mailto. Zero WebGL. Strona: /czesci.html",
    industry: "Sklep",
    recommendedFor: "Strona sklepu z częściami. 4 grupy: hamulce, filtry, oleje, zawieszenie. Bez wymyślonych cen, ocen, dostępności.",
    ambition: "lean",
    sections: [
      {
        type: "hero",
        group: "main",
        status: "must-have",
        content: "Klocki, filtry i zawieszenie. Jedna część, jedno zdjęcie. Bez wymyślonej oceny.",
        effects: [{ effectId: "exploded-view", intensity: "standard", trigger: "scroll", priority: "must" }],
      },
      {
        type: "gallery",
        group: "main",
        status: "must-have",
        content: "Cztery grupy: hamulce, filtry, oleje, zawieszenie. Podpis to nazwa grupy.",
        effects: [{ effectId: "image-accordion", intensity: "subtle", trigger: "hover", priority: "must", params: { panels: 4 } }],
      },
      {
        type: "cta",
        group: "main",
        status: "must-have",
        content: "Zapytaj, której części szukasz. Numer części podaje klient.",
        effects: [{ effectId: "venom-button", intensity: "standard", trigger: "hover", priority: "must", params: { label: "Zapytaj o część" } }],
      },
    ],
  },
];

export const STARTERS = [
  { id: "product-reveal", title: "Hero" },
  { id: "hover-cards", title: "Karty hover" },
  { id: "scroll-reveal", title: "Scroll" },
  { id: "fluid-portrait", title: "Cząsteczki" },
  { id: "text-animation", title: "Tekst" },
  { id: "czesci-samochodowe", title: "Części" },
] as const;

export function getCombination(id: string): Combination | undefined {
  return COMBINATIONS.find((combo) => combo.id === id);
}
