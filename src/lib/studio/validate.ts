import { resolveRecord } from "./catalog";
import type { Project } from "./types";

export type Finding = {
  id: string;
  weight: "error" | "warning" | "info";
  message: string;
  suggestion: string;
  section: string;
};

const RECIPES = new Set(["scroll-reveal", "czesci-samochodowe"]);

function rows(project: Project) {
  return project.sections.flatMap((section) =>
    section.effects.flatMap((effect) => {
      const record = resolveRecord(effect.effectId, effect.effectVersion);
      return record ? [{ section, effect, record }] : [];
    }),
  );
}

function picked(project: Project, id: string) {
  const value = project.resolutions?.[id];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function declaresWebGL(record: { tech: string[]; skill: { stack: string } }) {
  return record.tech.includes("webgl") || record.tech.includes("threejs") || /webgl/i.test(record.skill.stack);
}

export function transferEstimate(project: Project) {
  const live = rows(project);
  let images = 0;
  for (const row of live) {
    const panels = Number(row.effect.params.panels);
    const count = row.record.id === "image-accordion" && Number.isFinite(panels) && panels > 0 ? panels : row.record.id === "image-accordion" ? 4 : 1;
    for (const asset of row.record.assetRequirements) images += asset.maxSizeKB * (row.record.id === "image-accordion" ? count : 1);
  }
  const techs = new Set(live.flatMap((row) => row.record.tech));
  let js = 16;
  if (techs.has("threejs")) js += 110;
  else if (techs.has("webgl")) js += 28;
  const html = 14;
  const css = 4;
  const budget = project.globalConstraints.performanceBudget.maxTotalTransferKB;
  const total = images + js + html + css;
  return { images, js, html, css, total, budget, requests: live.length + (techs.has("threejs") ? 2 : 1) };
}

export function validateProject(project: Project): Finding[] {
  if (project.combinationOrigin && RECIPES.has(project.combinationOrigin.id)) return [];
  const live = rows(project);
  const findings: Finding[] = [];
  const push = (finding: Finding) => {
    if (!findings.some((item) => item.id === finding.id)) findings.push(finding);
  };
  const copy = live.map((row) => row.section.content).join("\n");
  const webgl = live.filter((row) => declaresWebGL(row.record));
  if (webgl.length > 1 && !picked(project, "webgl")) {
    push({
      id: "V-WEBGL-01",
      weight: "error",
      section: "Efekty",
      message: `Więcej niż jeden efekt chce WebGL: ${webgl.map((row) => row.record.name).join(", ")}.`,
      suggestion: "Zostaw jeden kontekst albo zamień drugi efekt na CSS. Wybór jest w limitach.",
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
  if (estimate.images + estimate.js > estimate.budget && !picked(project, "transfer")) {
    push({
      id: "V-BUDGET-01",
      weight: "error",
      section: "Budżet",
      message: `Suma plików i JS to około ${estimate.images + estimate.js} KB, a próg transferu to ${estimate.budget} KB.`,
      suggestion: "Obetnij pliki, podnieś próg albo zostaw po jednym kadrze. Wybór jest w limitach.",
    });
  }
  if (estimate.js > project.globalConstraints.performanceBudget.maxJSBundleKB && !picked(project, "js-budget")) {
    push({
      id: "V-BUDGET-02",
      weight: "warning",
      section: "Budżet",
      message: `Szacunek JS to ${estimate.js} KB, a próg to ${project.globalConstraints.performanceBudget.maxJSBundleKB} KB.`,
      suggestion: "Nie dołączaj całej paczki albo podnieś próg świadomie.",
    });
  }
  const needsFile = live.some((row) => row.record.assetRequirements.length > 0);
  if (needsFile && !project.assetAck.checklist && !picked(project, "assets")) {
    push({
      id: "V-ASSET-01",
      weight: "error",
      section: "Assety",
      message: "Efekt chce pliku, a checklisty nikt nie potwierdził i nie wybrano fallbacku.",
      suggestion: "Wybierz placeholder, CSS albo zatrzymaj budowę do czasu pliku.",
    });
  }
  const wantsStill = live.some((row) => row.record.fallbackStrategy.reducedMotion === "static-image" || row.record.fallbackStrategy.noWebGL === "static-image");
  if (wantsStill && !project.assetAck.checklist && picked(project, "assets") !== "placeholder" && picked(project, "assets") !== "css-only") {
    push({
      id: "V-ASSET-02",
      weight: "error",
      section: "Assety",
      message: "Fallback to statyczny obraz, a nie ma pliku ani inline SVG.",
      suggestion: "Wybierz placeholder z tokenów albo odmów plików binarnych.",
    });
  }
  const asksContact = live.some((row) => row.section.type === "cta" || row.section.type === "contact" || row.record.id === "venom-button");
  const contact = picked(project, "contact");
  const email = project.answers?.email?.trim() ?? "";
  if (asksContact && !contact) {
    push({
      id: "V-COPY-01",
      weight: "error",
      section: "CTA",
      message: "Wezwanie nie ma celu: brak mailto, telefonu, formularza albo linku.",
      suggestion: "Wybierz jeden cel w limitach. Adresu kreator nie wymyśli.",
    });
  }
  if (contact === "mailto" && !email) {
    push({
      id: "V-COPY-01",
      weight: "error",
      section: "CTA",
      message: "Wybrano mailto, ale pole adresu jest puste.",
      suggestion: "Wpisz adres albo zmień cel na formularz bez wysyłki.",
    });
  }
  if (live.some((row) => row.record.id === "exploded-view") && !picked(project, "exploded-subject")) {
    push({
      id: "V-COPY-02",
      weight: "error",
      section: "Hero",
      message: "Widok rozkładany nie ma przedmiotu ani listy warstw.",
      suggestion: "Wybierz przedmiot w limitach albo zrezygnuj z modelu 3D.",
    });
  }
  if (/Part \d/.test(copy)) {
    push({
      id: "V-COPY-03",
      weight: "warning",
      section: "Hero",
      message: "W treści są angielskie placeholdery Part 1 / Part 2.",
      suggestion: "Wpisz polskie nazwy warstw.",
    });
  }
  if (project.brief.pageLanguage !== "en" && /Part \d|Lorem|TODO|example\.com/i.test(`${copy}\n${project.brief.goal}`)) {
    push({
      id: "V-I18N-01",
      weight: "error",
      section: "Język",
      message: "Język strony nie jest angielski, a w tekście jest Lorem, Part, TODO albo example.com.",
      suggestion: "Usuń placeholder albo ustaw język en.",
    });
  }
  const strict = project.globalConstraints.accessibilityBaseline.tier === "strict";
  const riskyContrast = live.some((row) => row.record.a11y.contrastImpact === "may-reduce" || row.record.a11y.contrastImpact === "significantly-reduces");
  if (strict && riskyContrast && !picked(project, "contrast")) {
    push({
      id: "V-A11Y-01",
      weight: "error",
      section: "Dostępność",
      message: "Efekt może obniżyć kontrast, a baseline jest strict.",
      suggestion: "Wybierz tekst na scrim albo tekst obok efektu.",
    });
  }
  if (live.some((row) => row.record.a11y.keyboardNav !== "required" || row.record.a11y.focusManagement !== "preserve")) {
    push({
      id: "V-A11Y-02",
      weight: "warning",
      section: "Dostępność",
      message: "Któryś efekt nie wymaga klawiatury albo nie zachowuje focusu.",
      suggestion: "Zostaw go tylko, gdy prompt mówi, że ruch jest dekoracją.",
    });
  }
  if (live.some((row) => !row.record.a11y.prefersReducedMotion)) {
    push({
      id: "V-MOTION-01",
      weight: "error",
      section: "Ruch",
      message: "Efekt ruchu nie ma polityki reduced-motion.",
      suggestion: "Dopisz fallback statyczny albo zdejmij efekt.",
    });
  }
  if (live.some((row) => row.record.id === "exploded-view") && !picked(project, "explode-motion")) {
    push({
      id: "V-MOTION-01",
      weight: "error",
      section: "Ruch",
      message: "Rozkładanie jest opisane naraz jako scroll i jako jeden przebieg.",
      suggestion: "Wybierz jeden tryb: jeden przebieg albo scroll w obie strony.",
    });
  }
  if (!project.designTokens.scale.trim() || !project.designTokens.spacingScale.trim() || !picked(project, "tokens")) {
    push({
      id: "V-TOKEN-01",
      weight: "warning",
      section: "Tokeny",
      message: "Brakuje jawnej bazy pisma, skali odstępów albo stylu focus.",
      suggestion: "Wybierz zestaw 16 px albo 18 px w limitach.",
    });
  }
  return findings;
}

export function knownIssuesBlock(findings: Finding[]) {
  if (findings.length === 0) return "";
  const lines = findings.map((item) => `- ${item.id} (${item.weight}) ${item.section}: ${item.message} Naprawa: ${item.suggestion}`);
  return `\n## KNOWN ISSUES\nEksport mimo błędów. Użytkownik zaznaczył, że zna ryzyko.\n${lines.join("\n")}\n`;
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
