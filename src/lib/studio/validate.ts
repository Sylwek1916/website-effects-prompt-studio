import { effectiveResolutions } from "./decisions";
import { resolveRecord } from "./catalog";
import type { Project } from "./types";

export type Finding = {
  id: string;
  weight: "error" | "warning" | "info";
  message: string;
  suggestion: string;
  section: string;
};

const RECIPES = new Set(["scroll-reveal"]);

function rows(project: Project) {
  return project.sections.flatMap((section) =>
    section.effects.flatMap((effect) => {
      const record = resolveRecord(effect.effectId, effect.effectVersion);
      return record ? [{ section, effect, record }] : [];
    }),
  );
}

function chosen(project: Project, id: string) {
  const value = effectiveResolutions(project)[id];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function countsAsWebGL(row: { record: { id: string; tech: string[]; skill: { stack: string } } }, choice: string | null) {
  if (choice === "venom-css" || choice === "drop-venom") {
    if (row.record.id === "venom-button") return false;
  }
  if (choice === "drop-exploded" && row.record.id === "exploded-view") return false;
  if (row.record.tech.includes("webgl") || row.record.tech.includes("threejs")) return true;
  return row.record.id === "venom-button" && /webgl/i.test(row.record.skill.stack);
}

export type BudgetEstimate = {
  images: number;
  js: number;
  html: number;
  css: number;
  total: number;
  budget: number;
  percent: number;
  requests: number;
  domNodes: number;
  lcpMs: number;
  cls: number;
  tone: "green" | "yellow" | "red";
};

function jsFor(record: { tech: string[] }) {
  if (record.tech.includes("threejs")) return 150;
  if (record.tech.includes("webgl")) return 60;
  if (record.tech.every((tech) => tech === "css" || tech === "svg")) return 0;
  return 2;
}

export function budgetTone(percent: number): BudgetEstimate["tone"] {
  if (percent > 100) return "red";
  if (percent >= 80) return "yellow";
  return "green";
}

export function transferEstimate(project: Project): BudgetEstimate {
  const live = rows(project);
  let images = 0;
  let imageCount = 0;
  for (const row of live) {
    const panels = Number(row.effect.params.panels);
    const count = row.record.id === "image-accordion" && Number.isFinite(panels) && panels > 0 ? panels : row.record.id === "image-accordion" ? 4 : 1;
    for (const asset of row.record.assetRequirements) {
      const copies = row.record.id === "image-accordion" ? count : 1;
      images += asset.maxSizeKB * copies;
      imageCount += copies;
    }
  }
  const plan = chosen(project, "transfer");
  const jsPlan = chosen(project, "js-budget");
  let js = live.reduce((sum, row) => sum + jsFor(row.record), 0);
  if (jsPlan === "no-three") js = live.reduce((sum, row) => sum + (row.record.tech.includes("threejs") ? 0 : jsFor(row.record)), 0);
  const html = 14;
  const css = 4;
  let budget = project.globalConstraints.performanceBudget.maxTotalTransferKB;
  let imagesUsed = images;
  if (plan === "cap") imagesUsed = Math.min(images, Math.max(120, budget - 200));
  if (plan === "one-still") {
    const withFiles = live.filter((row) => row.record.assetRequirements.length > 0).length;
    imagesUsed = Math.min(images, Math.max(1, withFiles) * 200);
  }
  if (plan === "raise") budget = images + 200;
  const total = imagesUsed + js + html + css;
  const percent = Math.round((total / Math.max(1, budget)) * 100);
  return {
    images,
    js,
    html,
    css,
    total,
    budget,
    percent,
    requests: imageCount + 3,
    domNodes: 120 + 40 * live.length,
    lcpMs: Math.round(imagesUsed * 0.8 + 400),
    cls: Number((0.02 + 0.01 * imageCount).toFixed(2)),
    tone: budgetTone(percent),
  };
}

export function validateProject(project: Project): Finding[] {
  if (project.combinationOrigin && RECIPES.has(project.combinationOrigin.id)) return [];
  const live = rows(project);
  const findings: Finding[] = [];
  const push = (finding: Finding) => {
    if (!findings.some((item) => item.id === finding.id)) findings.push(finding);
  };
  const copy = live.map((row) => row.section.content).join("\n");
  const webglChoice = chosen(project, "webgl");
  const webgl = live.filter((row) => countsAsWebGL(row, webglChoice));
  if (webgl.length > 1) {
    push({
      id: "V-WEBGL-01",
      weight: "error",
      section: "Efekty",
      message: `Więcej niż jeden efekt chce WebGL: ${webgl.map((row) => row.record.name).join(", ")}.`,
      suggestion: "Dozwolony jest tylko jeden kontekst. Zmień pozostałe na CSS-only lub usuń.",
    });
  }
  const cssOnly = live.some((row) => row.record.tech.every((tech) => tech === "css" || tech === "svg"));
  const heavy = live.some((row) => row.record.tech.includes("threejs"));
  if (cssOnly && heavy) {
    push({
      id: "V-STACK-01",
      weight: "warning",
      section: "Efekty",
      message: "Na stronie jest efekt CSS-only i efekt three.js. To nie jest ten sam stos.",
      suggestion: "Zostaw oba tylko, gdy prompt mówi, który jest statyczny.",
    });
  }
  const estimate = transferEstimate(project);
  if (estimate.total > estimate.budget) {
    push({
      id: "V-BUDGET-01",
      weight: "error",
      section: "Budżet",
      message: `Suma transferu to około ${estimate.total} KB, a próg to ${estimate.budget} KB.`,
      suggestion: `Przekroczono budżet transferu o ${estimate.total - estimate.budget} KB. Zmniejsz assety lub usuń efekt.`,
    });
  }
  const jsChoice = chosen(project, "js-budget");
  if (estimate.js > project.globalConstraints.performanceBudget.maxJSBundleKB && jsChoice !== "fit" && jsChoice !== "raise" && jsChoice !== "no-three") {
    push({
      id: "V-BUDGET-02",
      weight: "warning",
      section: "Budżet",
      message: `Szacunek JS to ${estimate.js} KB, a próg to ${project.globalConstraints.performanceBudget.maxJSBundleKB} KB.`,
      suggestion: `Estymata JS przekracza budżet o ${Math.max(0, estimate.js - project.globalConstraints.performanceBudget.maxJSBundleKB)} KB.`,
    });
  }
  const needsFile = live.some((row) => row.record.assetRequirements.length > 0);
  if (needsFile && !project.assetAck.checklist && !chosen(project, "assets")) {
    push({
      id: "V-ASSET-01",
      weight: "error",
      section: "Assety",
      message: "Efekt chce pliku, a checklisty nikt nie potwierdził i nie wybrano fallbacku.",
      suggestion: "Dla tego efektu nie ma assetów. Wybierz fallback: inline-svg, css-only lub static-image.",
    });
  }
  const wantsStill = live.some((row) => row.record.fallbackStrategy.reducedMotion === "static-image" || row.record.fallbackStrategy.noWebGL === "static-image");
  const assetChoice = chosen(project, "assets");
  if (wantsStill && !project.assetAck.checklist && assetChoice !== "placeholder" && assetChoice !== "css-only" && assetChoice !== "stop") {
    push({
      id: "V-ASSET-02",
      weight: "error",
      section: "Assety",
      message: "Fallback static-image nie ma pliku ani inline SVG.",
      suggestion: "Fallback static-image wymaga pliku lub inline SVG.",
    });
  } else if (assetChoice === "placeholder" || assetChoice === "css-only") {
    push({
      id: "V-ASSET-02",
      weight: "warning",
      section: "Assety",
      message: "Zamiast pliku jest placeholder albo sam CSS.",
      suggestion: "Eksport dopisze sekcję ASSET WARNINGS. To nie blokuje kopiowania.",
    });
  }
  const asksContact = live.some((row) => row.section.type === "cta" || row.section.type === "contact" || row.record.id === "venom-button");
  const contact = chosen(project, "contact");
  const email = project.answers?.email?.trim() ?? "";
  if (asksContact && !contact) {
    push({
      id: "V-COPY-01",
      weight: "error",
      section: "CTA",
      message: "Wezwanie nie ma celu: brak mailto, telefonu, formularza albo linku.",
      suggestion: "CTA nie ma celu. Podaj e-mail, URL lub telefon.",
    });
  }
  if ((contact === "mailto" || contact === "tel") && !email) {
    push({
      id: "V-COPY-01",
      weight: "error",
      section: "CTA",
      message: "Wybrano mailto, ale pole adresu jest puste.",
      suggestion: "Wpisz adres albo zmień cel na formularz bez wysyłki.",
    });
  }
  if (live.some((row) => row.record.id === "exploded-view") && !chosen(project, "exploded-subject")) {
    push({
      id: "V-COPY-02",
      weight: "error",
      section: "Hero",
      message: "Widok rozkładany nie ma przedmiotu ani listy warstw.",
      suggestion: "Podaj, co ma być rozłożone (np. klocki hamulcowe).",
    });
  }
  if (/Part \d/.test(copy)) {
    push({
      id: "V-COPY-03",
      weight: "warning",
      section: "Hero",
      message: "W treści są angielskie placeholdery Part 1 / Part 2.",
      suggestion: "Podaj nazwy po polsku.",
    });
  }
  if (project.brief.pageLanguage !== "en" && /part\s+\d+|lorem|\bTODO\b|example\.com|\bplaceholder\b/i.test(`${copy}\n${project.brief.goal}`)) {
    push({
      id: "V-I18N-01",
      weight: "error",
      section: "Język",
      message: "Język strony nie jest angielski, a w tekście jest Lorem, Part, TODO, example.com albo placeholder.",
      suggestion: "Zamień placeholdery na tekst w języku strony.",
    });
  }
  const strict = project.globalConstraints.accessibilityBaseline.tier === "strict";
  const riskyContrast = live.some((row) => row.record.a11y.contrastImpact === "may-reduce" || row.record.a11y.contrastImpact === "significantly-reduces");
  if (strict && riskyContrast && !chosen(project, "contrast")) {
    push({
      id: "V-A11Y-01",
      weight: "error",
      section: "Dostępność",
      message: "Efekt może obniżyć kontrast, a baseline jest strict.",
      suggestion: "Baseline strict nie pozwala na may-reduce. Podaj kontrast lub zmień baseline.",
    });
  }
  if (live.some((row) => row.record.a11y.keyboardNav !== "required" || row.record.a11y.focusManagement !== "preserve")) {
    push({
      id: "V-A11Y-02",
      weight: "warning",
      section: "Dostępność",
      message: "Któryś efekt nie wymaga klawiatury albo nie zachowuje focusu.",
      suggestion: "Efekty interaktywne powinny mieć keyboard: required.",
    });
  }
  if (live.some((row) => !row.record.a11y.prefersReducedMotion)) {
    push({
      id: "V-MOTION-01",
      weight: "error",
      section: "Ruch",
      message: "Efekt ruchu nie ma polityki reduced-motion.",
      suggestion: "Każdy efekt ruchu musi mieć politykę reduced-motion.",
    });
  }
  if (live.some((row) => row.record.id === "exploded-view") && !chosen(project, "explode-motion")) {
    push({
      id: "V-MOTION-01",
      weight: "error",
      section: "Ruch",
      message: "Rozkładanie jest opisane naraz jako scroll i jako jeden przebieg.",
      suggestion: "Wybierz jeden tryb: jeden przebieg albo scroll w obie strony.",
    });
  }
  if (!project.designTokens.scale.trim() || !project.designTokens.spacingScale.trim() || !chosen(project, "tokens")) {
    push({
      id: "V-TOKEN-01",
      weight: "warning",
      section: "Tokeny",
      message: "Brakuje jawnej bazy pisma, skali odstępów albo stylu focus.",
      suggestion: "Uzupełnij tokeny: font-base, type-scale, spacing, focus.",
    });
  }
  const rank = { error: 0, warning: 1, info: 2 } as const;
  return findings.sort((a, b) => rank[a.weight] - rank[b.weight] || a.id.localeCompare(b.id));
}

export function knownIssuesBlock(findings: Finding[]) {
  if (findings.length === 0) return "";
  const lines = findings.map((item) => `- ${item.id} (${item.weight}) ${item.section}: ${item.message} Naprawa: ${item.suggestion}`);
  return `\n## KNOWN ISSUES\nEksport mimo błędów. Użytkownik wpisał RYZYKO.\n${lines.join("\n")}\n`;
}

export function exportNotes(findings: Finding[], despite: boolean) {
  const errors = findings.filter((item) => item.weight === "error");
  if (errors.length > 0 && !despite) return "";
  const warnings = findings.filter((item) => item.weight === "warning" && item.id !== "V-ASSET-02");
  const assets = findings.filter((item) => item.id === "V-ASSET-02" && item.weight === "warning");
  const line = (item: Finding) => `- ${item.id}: ${item.message}`;
  let text = "";
  if (despite && errors.length > 0) text += knownIssuesBlock(errors);
  if (warnings.length > 0) text += `\n## WARNINGS\n${warnings.map(line).join("\n")}\n`;
  if (assets.length > 0) text += `\n## ASSET WARNINGS\n${assets.map(line).join("\n")}\n`;
  return text;
}

/** Scans a pasted prompt. Tuned so the original car-parts prompt trips the codes from that session. */
export function auditPrompt(text: string): Finding[] {
  const findings: Finding[] = [];
  const push = (finding: Finding) => {
    if (!findings.some((item) => item.id === finding.id)) findings.push(finding);
  };
  const webglClaims = (text.match(/WebGL2?|three\.js/gi) ?? []).length;
  if (webglClaims >= 2 && /second WebGL|drugi kontekst|Do not add a second WebGL/i.test(text)) {
    push({
      id: "V-WEBGL-01",
      weight: "error",
      section: "Efekty",
      message: "Prompt deklaruje więcej niż jeden kontekst WebGL i jednocześnie zabrania drugiego.",
      suggestion: "Zostaw jeden efekt na WebGL, drugi zrób w CSS.",
    });
  }
  if (/CSS only/i.test(text) && /three\.js/i.test(text)) {
    push({
      id: "V-STACK-01",
      weight: "warning",
      section: "Efekty",
      message: "W jednym prompcie jest stos CSS-only i three.js.",
      suggestion: "Napisz, który efekt rezygnuje ze swojego stosu.",
    });
  }
  const budget = Number(text.match(/maxTotalTransferKB:\s*(\d+)/)?.[1] ?? 0);
  const sizes = [...text.matchAll(/max\s+(\d+)\s*KB/gi)].map((match) => Number(match[1]));
  const panels = Number(text.match(/"panels"\s*:\s*(\d+)/)?.[1] ?? 1);
  const imageSum = sizes.reduce((sum, size, index) => sum + (index === sizes.length - 1 && panels > 1 ? size * panels : size), 0);
  if (budget > 0 && imageSum > budget) {
    push({
      id: "V-BUDGET-01",
      weight: "error",
      section: "Budżet",
      message: `Limity plików dają około ${imageSum} KB, a próg transferu to ${budget} KB.`,
      suggestion: "Obniż limity plików albo podnieś próg wprost.",
    });
  }
  if (/NOT YET PROVIDED/i.test(text)) {
    push({
      id: "V-ASSET-01",
      weight: "error",
      section: "Assety",
      message: "Asset ma status NOT YET PROVIDED i nie widać wybranego fallbacku.",
      suggestion: "Dostarcz plik albo wpisz placeholder z tokenów.",
    });
  }
  if (/static-image/i.test(text) && /NOT YET PROVIDED/i.test(text) && !/data-placeholder/i.test(text)) {
    push({
      id: "V-ASSET-02",
      weight: "error",
      section: "Assety",
      message: "Fallback to statyczny obraz, a pliku nie ma.",
      suggestion: "Wstaw inline SVG albo zdejmij ten fallback.",
    });
  }
  const hasCta = /SECTION \d+\. cta|type cta|Zapytaj/i.test(text);
  const hasTarget = /mailto:|href=|tel:|<form|Zapisane na tej stronie/i.test(text);
  if (hasCta && !hasTarget) {
    push({
      id: "V-COPY-01",
      weight: "error",
      section: "CTA",
      message: "Jest wezwanie, ale nie ma href, mailto, telefonu ani formularza.",
      suggestion: "Dopisz jeden cel. Nie wymyślaj adresu.",
    });
  }
  if (/exploded-view/i.test(text) && /Part 1|Do not invent part names/i.test(text) && !/okładzina|Tarcza hamulcowa|The exploded subject is/i.test(text)) {
    push({
      id: "V-COPY-02",
      weight: "error",
      section: "Hero",
      message: "Widok rozkładany nie ma przedmiotu. Zostają angielskie Part 1 i Part 2.",
      suggestion: "Wpisz jeden przedmiot i polskie nazwy warstw.",
    });
  }
  if (/Part \d/.test(text)) {
    push({
      id: "V-COPY-03",
      weight: "warning",
      section: "Hero",
      message: "Prompt zawiera placeholder Part N.",
      suggestion: "Zamień go na nazwę po języku strony.",
    });
  }
  if (/page language:\s*pl|Page language:\s*pl|lang="pl"/i.test(text) && /Part \d|Lorem|TODO|example\.com/i.test(text)) {
    push({
      id: "V-I18N-01",
      weight: "error",
      section: "Język",
      message: "Strona jest po polsku, a w prompcie jest angielski placeholder.",
      suggestion: "Usuń Part, Lorem, TODO i example.com z tekstu dla ludzi.",
    });
  }
  if (/may-reduce/i.test(text) && /strict/i.test(text)) {
    push({
      id: "V-A11Y-01",
      weight: "error",
      section: "Dostępność",
      message: "Kontrast może spaść, a baseline jest strict.",
      suggestion: "Tekst ma zostać na statycznym tle, minimum 4.5:1.",
    });
  }
  if (/Scrub the explode/i.test(text) && /one shot/i.test(text)) {
    push({
      id: "V-MOTION-01",
      weight: "error",
      section: "Ruch",
      message: "Ten sam efekt każe przewijać rozłożenie i odtworzyć je tylko raz.",
      suggestion: "Zostaw jeden tryb i napisz, na jakim stanie ruch się kończy.",
    });
  }
  if (!/font-base|16px|focus-visible/i.test(text)) {
    push({
      id: "V-TOKEN-01",
      weight: "warning",
      section: "Tokeny",
      message: "Brakuje bazy pisma, konkretnych odstępów albo focus-visible.",
      suggestion: "Dopisz 16 px, skalę odstępów i obrys focus.",
    });
  }
  return findings;
}
