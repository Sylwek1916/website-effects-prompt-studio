import { resolveRecord } from "./catalog";
import type { Project } from "./types";

export type DecisionOption = { id: string; label: string; prompt: string };
export type Decision = { id: string; title: string; why: string; options: DecisionOption[] };

function effects(project: Project) {
  return project.sections.flatMap((section) =>
    section.effects.flatMap((effect) => {
      const record = resolveRecord(effect.effectId, effect.effectVersion);
      return record ? [{ section, effect, record }] : [];
    }),
  );
}

function has(project: Project, id: string) {
  return effects(project).some((row) => row.record.id === id);
}

function panelCount(project: Project) {
  for (const row of effects(project)) {
    if (row.record.id !== "image-accordion") continue;
    const panels = Number(row.effect.params.panels);
    return Number.isFinite(panels) && panels > 0 ? panels : 4;
  }
  return 0;
}

function assetPlan(project: Project) {
  const rows = effects(project);
  let sum = 0;
  const panels = panelCount(project);
  for (const row of rows) {
    for (const asset of row.record.assetRequirements) {
      const count = row.record.id === "image-accordion" ? Math.max(1, panels) : 1;
      sum += asset.maxSizeKB * count;
    }
  }
  const budget = project.globalConstraints.performanceBudget.maxTotalTransferKB;
  const room = Math.max(120, budget - 200);
  const exploded = rows.some((row) => row.record.id === "exploded-view");
  const explodedKB = exploded ? Math.min(280, Math.round(room * 0.4)) : 0;
  const each = panels > 0 ? Math.max(40, Math.floor((room - explodedKB) / panels)) : room;
  return { sum, budget, room, explodedKB, each, panels, over: sum + 200 > budget };
}

export function applicableDecisions(project: Project): Decision[] {
  const rows = effects(project);
  const decisions: Decision[] = [];
  const plan = assetPlan(project);
  const webgl = rows.filter((row) => row.record.tech.includes("webgl") || row.record.tech.includes("threejs"));
  const venom = has(project, "venom-button");
  const exploded = has(project, "exploded-view");
  const accordion = has(project, "image-accordion");
  const asksContact = project.sections.some((section) => section.type === "cta" || section.type === "contact") || venom;

  decisions.push({
    id: "chrome",
    title: "Nagłówki i metryka strony",
    why: "Sam opis sekcji nie mówi, co jest h1, tytułem karty ani stopką.",
    options: [
      {
        id: "from-copy",
        label: "Tytuł z nazwy projektu, h1 z pierwszego zdania",
        prompt:
          "Title is the project name. Meta description is the goal, cut at 160 characters. The first section's h1 is the copy up to the first period. Later sections use an h2 the same way, and the full copy stays in a paragraph. html lang is the page language. Do not add a nav, footer, favicon, or Open Graph tags.",
      },
      {
        id: "name-as-h1",
        label: "H1 to nazwa projektu, opis zostaje akapitem",
        prompt:
          "The h1 and the document title are the project name. Section copy is a paragraph, not a heading. Later sections use an h2 taken from the first sentence of their copy. No nav, footer, favicon, or Open Graph tags.",
      },
      {
        id: "with-footer",
        label: "Jak pierwsze, plus stopka z tym samym kontaktem",
        prompt:
          "Use the from-copy heading rules. Also add a footer that repeats the chosen contact method and invents no address, phone, logo, or opening hours.",
      },
    ],
  });

  decisions.push({
    id: "tokens",
    title: "Skala, odstępy i focus",
    why: "Skala 1.25 i siatka 8 px nie mówią, od czego liczyć, ani jak wygląda focus.",
    options: [
      {
        id: "sharp",
        label: "16 px, odstępy 8–48, promień 12, focus 2 px",
        prompt:
          "Root font size is 16px. The type scale multiplies from that root. Spacing tokens are 8, 16, 24, 32, and 48px. Radius is 12px. :focus-visible is a 2px solid accent outline with 2px offset. Do not invent shadow or extra border tokens.",
      },
      {
        id: "plain",
        label: "18 px, odstępy 8/16/32, ostre rogi, focus 3 px",
        prompt:
          "Root font size is 18px. Spacing tokens are 8, 16, and 32px. Radius is 0. :focus-visible is a 3px solid accent outline with 3px offset. Do not invent shadow tokens.",
      },
    ],
  });

  if (rows.some((row) => row.record.assetRequirements.length > 0)) {
    decisions.push({
      id: "assets",
      title: "Brakujące pliki",
      why: "Bez pliku albo jasnego zamiennika fallback z szablonu nie ma czego pokazać.",
      options: [
        {
          id: "placeholder",
          label: "Placeholder z tokenów, bez wymyślonego zdjęcia",
          prompt:
            "Missing files are not invented. Reduced motion, no WebGL, no JS, and slow network use one CSS gradient from the background and accent tokens, marked data-placeholder=\"true\". Decorative alt is empty. An accordion alt is the group name.",
        },
        {
          id: "stop",
          label: "Nie buduj efektu, dopóki pliku nie ma",
          prompt:
            "If a required file is missing, do not build that effect. The section stays text-only until the file status is provided.",
        },
        {
          id: "css-only",
          label: "Odrzuć pliki binarne, zostań przy CSS",
          prompt:
            "Do not request GLB, PNG sequences, or photographs. Every listed effect renders as CSS only.",
        },
      ],
    });
  }

  if (asksContact) {
    decisions.push({
      id: "contact",
      title: "Dokąd prowadzi wezwanie",
      why: "Przycisk bez celu nie ma href ani akcji. Adresu nie wolno wymyślić.",
      options: [
        {
          id: "form",
          label: "Jedno pole na stronie, bez wysyłki w sieć",
          prompt:
            "The control is a real button that shows one text field. The field label is the button label from the effect params, or \"Wiadomość\" when no label was given. There is no network request and no invented email, phone, or href. After submit, show the typed value and the sentence \"Zapisane na tej stronie. Nic nie zostało wysłane.\"",
        },
        {
          id: "mailto",
          label: "Link mailto, adres zostaje SLOT",
          prompt:
            "The control is a link with href=\"mailto:SLOT\". Do not invent the address. Do not ship the link until SLOT is replaced with an address the user typed.",
        },
        {
          id: "tel",
          label: "Link tel, numer zostaje SLOT",
          prompt:
            "The control is a link with href=\"tel:SLOT\". Do not invent the number. Do not ship the link until SLOT is replaced.",
        },
      ],
    });
  }

  if (exploded) {
    decisions.push({
      id: "exploded-subject",
      title: "Co rozkłada widok 3D",
      why: "Efekt potrzebuje jednego przedmiotu i polskich nazw warstw. Angielskie Part 1 jest zabronione.",
      options: [
        {
          id: "from-copy",
          label: "Pierwszy przedmiot z tekstu, warstwy Warstwa 1…N",
          prompt:
            "Explode one object only: the first object named in that section's copy. If the copy names several, the others stay as text and are not extra models. If it names none, skip the 3D model and show the text. Layer labels are Warstwa 1 through Warstwa N in Polish. Never use Part 1 or Part 2.",
        },
        {
          id: "brake",
          label: "Klocek hamulcowy, pięć polskich warstw",
          prompt:
            "The exploded subject is a brake pad. Polish layer names, in order: okładzina, płytka nośna, sprężyna, zawleczka, czujnik zużycia. Do not invent other parts. A section cut opens the pad shell only.",
        },
        {
          id: "filter",
          label: "Filtr oleju, pięć polskich warstw",
          prompt:
            "The exploded subject is an oil filter. Polish layer names, in order: obudowa, wkład, uszczelka, zawór, denko. Do not invent other parts.",
        },
        {
          id: "shock",
          label: "Amortyzator, pięć polskich warstw",
          prompt:
            "The exploded subject is a shock absorber. Polish layer names, in order: obudowa, tłok, sprężyna, odbój, mocowanie. Do not invent other parts.",
        },
      ],
    });
    decisions.push({
      id: "explode-motion",
      title: "Ruch rozkładania",
      why: "Szablon mówi naraz o scroll-scrub i o jednym przebiegu. Zostaje jeden tryb.",
      options: [
        {
          id: "one-shot",
          label: "Jeden przebieg, stop na złożonym",
          prompt:
            "Exploded View plays once from assembled to exploded, then stops on the assembled state. Ignore the template sentence about scrubbing with scroll. \"At most 1 time, then stops\" means this single play, ending assembled. No second camera and no auto-spin.",
        },
        {
          id: "scrub",
          label: "Scroll w obie strony, bez blokady",
          prompt:
            "Exploded View scrubs with scroll in both directions and does not lock. Ignore \"one shot, then hold\" and do not treat the motion as a single play. No second camera and no auto-spin.",
        },
      ],
    });
    decisions.push({
      id: "touch-labels",
      title: "Etykiety poniżej 390 px",
      why: "Hover na wąskim ekranie nie istnieje, a szablon każe pokazać hovered part.",
      options: [
        {
          id: "tap",
          label: "Tap pokazuje jedną polską nazwę",
          prompt:
            "Below 390px there is no hover. A tap selects one layer and shows its Polish name. Only one caption is visible.",
        },
        {
          id: "one-caption",
          label: "Tylko nazwa przedmiotu, bez warstw",
          prompt: "Below 390px show one caption, the subject name. Do not show per-layer labels.",
        },
      ],
    });
  }

  if (venom && webgl.length > 0) {
    decisions.push({
      id: "webgl",
      title: "Ile kontekstów WebGL",
      why: "Widok 3D bierze jeden kontekst, a skill przycisku prosi o drugi. Reguła strony zabrania drugiego.",
      options: [
        {
          id: "venom-css",
          label: "Przycisk zostaje CSS, jeden kontekst dla 3D",
          prompt:
            "Venom Button creates no WebGL context and no canvas. Ignore the skill line that says \"one WebGL2 context\". The resting control is a real button with the accent fill. Tendrils are off. The 3D effect owns the only WebGL context.",
        },
        {
          id: "drop-venom",
          label: "Zwykły przycisk, bez animacji",
          prompt: "Do not animate the button and do not give it a canvas. It stays a plain button. Any WebGL context belongs to the remaining 3D effect.",
        },
        {
          id: "drop-exploded",
          label: "3D schodzi do statycznego kadru, przycisk może wziąć jeden kontekst",
          prompt:
            "Do not start WebGL for Exploded View. Show the static still or the token placeholder. Venom Button may use one WebGL2 context and must not create a second.",
        },
      ],
    });
  }

  if (accordion) {
    decisions.push({
      id: "accordion-copy",
      title: "Tekst panelu akordeonu",
      why: "Reguła każe powtórzyć tekst panelu w nazwie dostępnej, a w treści jest tylko nazwa grupy.",
      options: [
        {
          id: "name-only",
          label: "Tylko nazwa grupy, ta sama w nazwie dostępnej",
          prompt:
            "Each accordion panel's only text is the group name taken from the section copy. The accessible name is that same name. There is no extra sentence to invent.",
        },
        {
          id: "name-plus",
          label: "Nazwa plus jedno neutralne zdanie",
          prompt:
            "Each panel shows the group name plus the sentence \"Nazwa grupy. Bez ceny i bez oceny.\" The accessible name contains both. Do not add prices or reviews.",
        },
      ],
    });
  }

  if (rows.some((row) => row.record.a11y.contrastImpact === "may-reduce" || row.record.a11y.contrastImpact === "significantly-reduces")) {
    decisions.push({
      id: "contrast",
      title: "Kontrast przy efekcie, który może go obniżyć",
      why: "Szablon mówi may-reduce, a baseline strict nie pozwala zdjąć kontrastu tekstu.",
      options: [
        {
          id: "scrim",
          label: "Tekst na statycznym scrim, minimum 4.5:1",
          prompt:
            "Text never sits on a moving layer. A static scrim uses the background token at alpha 0.6 or more. Body text on it is at least 4.5:1. may-reduce applies to decoration only.",
        },
        {
          id: "beside",
          label: "Tekst obok efektu, nie na nim",
          prompt:
            "Do not put text on the effect. Text sits beside it on the background token with contrast of at least 4.5:1. may-reduce does not apply to text.",
        },
      ],
    });
  }

  if (rows.length > 0) {
    decisions.push({
      id: "slow-network",
      title: "Co znaczy wolna sieć",
      why: "Fallback slow-network nie ma progu, więc nie da się go sprawdzić.",
      options: [
        {
          id: "save-data",
          label: "saveData albo 2G",
          prompt:
            "Slow network means navigator.connection.saveData is true, or effectiveType is \"2g\" or \"slow-2g\". Otherwise do not use the slow-network fallback.",
        },
        {
          id: "viewport",
          label: "Nie zgaduj sieci, upraszczaj tylko poniżej 768 px",
          prompt: "Do not infer the network. The simplified fallback applies only below 768px, as the mobile policy already says.",
        },
      ],
    });
  }

  if (plan.over) {
    decisions.push({
      id: "transfer",
      title: "Transfer jest za duży na obecny próg",
      why: `Suma limitów plików to ${plan.sum} KB, a próg strony to ${plan.budget} KB. Sam obraz już się nie mieści.`,
      options: [
        {
          id: "cap",
          label: `Obetnij pliki do ${plan.room} KB łącznie`,
          prompt: `Image transfer cap is ${plan.room} KB so code can keep 200 KB inside maxTotalTransferKB ${plan.budget}. Exploded payload ≤ ${plan.explodedKB} KB. Each accordion frame ≤ ${plan.each} KB. Do not ship a sequence that breaks this. This cap wins over the per-asset maximums above.`,
        },
        {
          id: "raise",
          label: `Podnieś próg do ${plan.sum + 200} KB`,
          prompt: `Replace maxTotalTransferKB ${plan.budget} with ${plan.sum + 200}. This is a chosen threshold, not a measurement. The number in the performance list loses.`,
        },
        {
          id: "one-still",
          label: "Po jednym kadrze na start, reszta później",
          prompt:
            "The first transfer includes one still per effect, each ≤ 200 KB. Further accordion frames load when that panel opens. Do not put a PNG sequence in the first load.",
        },
      ],
    });
  }

  if (webgl.some((row) => row.record.tech.includes("threejs"))) {
    const jsCap = project.globalConstraints.performanceBudget.maxJSBundleKB;
    decisions.push({
      id: "js-budget",
      title: "three.js a próg JS",
      why: `Próg JS to ${jsCap} KB. Cała paczka three.js łatwo go przekracza.`,
      options: [
        {
          id: "fit",
          label: "Nie dołączaj paczki, jeśli nie wchodzi w próg",
          prompt: `Stay inside maxJSBundleKB ${jsCap} gzip. If the three.js build does not fit, do not attach the full package and do not exceed the cap. Use the static fallback and say so.`,
        },
        {
          id: "raise",
          label: "Podnieś próg JS do 280 KB",
          prompt: `Replace maxJSBundleKB ${jsCap} with 280. This is a chosen threshold, not a measurement. One three.js build is allowed inside that cap. Do not add a second WebGL stack.`,
        },
        {
          id: "no-three",
          label: "Bez three.js, zostań przy CSS",
          prompt: "Do not load three.js. The exploded view is a static CSS stack of the named layers.",
        },
      ],
    });
  }

  return decisions;
}

export function choiceId(project: Project, decision: Decision) {
  const picked = project.resolutions?.[decision.id];
  return decision.options.some((option) => option.id === picked) ? picked! : decision.options[0].id;
}

export function effectiveResolutions(project: Project): Record<string, string> {
  return Object.fromEntries(applicableDecisions(project).map((decision) => [decision.id, choiceId(project, decision)]));
}

export function resolutionText(project: Project): string {
  const decisions = applicableDecisions(project);
  if (decisions.length === 0) return "";
  const lines = [
    "These choices win over a conflicting template line or a number above.",
    "Seed is 0. Do not add randomness.",
    "Effect code is the canvas, the WebGL context, and the script behind data-effect. Deleting it must leave the copy and the chosen fallback.",
  ];
  for (const decision of decisions) {
    const id = choiceId(project, decision);
    const option = decision.options.find((item) => item.id === id) ?? decision.options[0];
    lines.push(`- id: ${decision.id}`, `  choice: ${option.id}`, `  rule: ${option.prompt}`);
  }
  return lines.join("\n");
}

export function assetStatusLine(project: Project, acked: boolean): string {
  const choice = project.resolutions?.assets;
  const picked = choice === "stop" || choice === "css-only" || choice === "placeholder" ? choice : "placeholder";
  if (!effects(project).some((row) => row.record.assetRequirements.length > 0)) {
    return acked ? "user confirmed the checklist" : "NOT YET PROVIDED";
  }
  if (picked === "stop") return "missing. Do not build this effect until the file is provided";
  if (picked === "css-only") return "refused. Do not request this binary file";
  return "missing. Use the token placeholder from resolutions, not an invented photograph";
}
