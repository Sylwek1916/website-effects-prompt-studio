const COPY_MODEL = `## 3a. COPY MODEL
Language: pl
Tone: neutral, short sentences, no exclamation marks, no marketing superlatives.
Max heading length: 8 words.
Max paragraph length: 2 sentences / 240 characters.
Heading map: exactly one h1 (hero), one h2 per story section, h3 optional.
Copy source of truth: STORY SECTIONS only.
Placeholder policy: any copy string matching "Tytuł i jedno zdanie" or containing "[" / "]" is a SLOT, not literal text. Resolve before build.
Do not invent: prices, reviews, awards, addresses, client names, statistics.`;

const STORY = `## 3b. STORY SECTIONS
Mode: one story read top to bottom.
Minimum sections: 3 (hero, beat-1, outro). Maximum: 6.
Each section must declare: id, type, group, must-have, copy verbatim, effect host (or \`none\`).

1. hero — type: hero — group: main — must-have
   copy: "Tytuł i jedno zdanie. Reszta pojawia się niżej." (SLOT — resolve per COPY MODEL)
   effect host: parallax-3d, liquid-distortion

2. beat-1 — type: story-beat — group: main — must-have
   copy: [SLOT — user provides]
   effect host: none

3. beat-2 — type: story-beat — group: main — optional
   copy: [SLOT — user provides]
   effect host: none

4. outro — type: outro — group: main — must-have
   copy: [SLOT — user provides]
   effect host: none

Rule: if any SLOT is unresolved, do not build. Stop and request copy.`;

const RENDERER = `## 5a. RENDERER CONTRACT
WebGL contexts at runtime: maximum 1 (shared).
Renderer owner: parallax-3d.
Second effect (liquid-distortion) must run as one of:
  a) a pass inside the same canvas owned by parallax-3d, OR
  b) a CSS/SVG-only displacement (no WebGL), OR
  c) disabled with static fallback if budget is exceeded.
Arbitration order (first wins): parallax-3d → liquid-distortion → static fallback.
Forbidden: a second canvas, a second WebGLRenderer, a second scene.
If both effects target the same element, only the higher-priority effect renders; the other becomes a still image.`;

const FALLBACK = `## 5b. FALLBACK MATRIX
| Condition                              | parallax-3d        | liquid-distortion | Section renders |
|----------------------------------------|--------------------|-------------------|-----------------|
| prefers-reduced-motion                 | static image       | static image      | yes             |
| no WebGL                               | css-only static    | static image      | yes             |
| no JS                                  | static image       | static image      | yes             |
| slow network (save-data or <1 Mbps)    | static image       | static image      | yes             |
| viewport < 768px                       | static image       | static image      | yes             |
| asset missing                          | still stack, empty planes hidden | still image or skip | yes |

Rule: reduced motion removes motion, it does not soften it.
Rule: no CSS parallax may remain active when the row says "static image".`;

const MOTION = `## 5c. MOTION CONSTANTS
maxDurationMs: 900
staggerMs: 60
hoverDurationMs: 180
reducedMotion: static (no interpolation, no fade-in, no transform)
blinkLimit: 3 flashes per second (hard limit)
hoverMediaQuery: @media (hover: hover) and (pointer: fine)
touchBehavior: tap only, no hover-driven motion`;

const BUDGET = `## 5d. BUDGET DEFINITIONS
JS KB unit: gzip transfer size.
Image KB unit: raw file size.
CSS KB unit: gzip transfer size.
Measurement tool: Lighthouse, mobile-4G, cold cache.
maxDOMNodes: measured after all effects initialized.
maxNetworkRequests: excludes favicon and data: URIs.
Effect cost estimate and JS estimate are heuristics (±30%), not contractual budgets.
Contractual budgets are the \`performanceBudget\` thresholds only.`;

const CONTRAST = `## 6a. CONTRAST POLICY
Body text on a moving background: forbidden without a static scrim.
Scrim rules: solid or rgba derived only from \`background\` token, alpha >= 0.6, covers the text block bounds, does not move.
Headings on a moving background: allowed only if the scrim is present.
WCAG target: 2.1 AA — body ratio >= 4.5, large text ratio >= 3.0.
Measurement: computed on the static frame that the user actually sees at t=0.`;

const ASSETS = `## 7a. ASSET CONTRACT
Missing asset behavior: do not invent artwork. Render a text-only section over \`background\` token.
Placeholder asset: allowed only as a CSS gradient built from design tokens, marked \`data-placeholder="true"\`.
Provided assets must list: path, width, maxKB, format, alt text.
Alt text: for parallax-3d planes use \`alt=""\` (decorative); for liquid-distortion use alt of the rest state.
Asset status values: \`provided\` / \`missing\` / \`placeholder\`.
If any must-have asset is \`missing\`, the corresponding effect falls back per FALLBACK MATRIX.`;

const DELIVERABLES = `## 8a. DELIVERABLES
- index.html (single file allowed, or index.html + /assets)
- style.css (inline <style> allowed only for critical CSS)
- effect.js (deletable without removing copy)
- README.md containing: run instructions, FALLBACK MATRIX copy, resolved conflicts log
Deletion test: removing all \`[data-effect]\` nodes and \`effect.js\` must leave a readable, accessible page.
First-paint order: HTML + CSS first, text next, effects last.
Effects must not block first paint and must not live in <head> as blocking scripts.`;

const CONFLICTS = `## 8b. CONFLICT RESOLUTION
If two rules conflict, resolve in this order (first wins):
1. accessibility baseline
2. reduced-motion policy
3. RENDERER CONTRACT
4. performance budgets
5. visual ambition
Every resolved conflict must be logged in README under "Resolved conflicts" with the two rule IDs.`;

const ACCEPTANCE = `## 9. ACCEPTANCE CRITERIA
- id: AC-01 · lighthouse · LCP · "<2500ms" · mobile-4G
- id: AC-02 · lighthouse · CLS · "<0.1" · mobile-4G
- id: AC-03 · rule · "for each [data-effect], if prefers-reduced-motion, the effect is disabled and the documented fallback shows"
- id: AC-04 · presence · marker: data-effect="parallax-3d" · comment: "effect:parallax-3d@1.0.0" · required: true
- id: AC-05 · presence · marker: data-effect="liquid-distortion" · comment: "effect:liquid-distortion@1.0.0" · required: true
- id: AC-06 · rule · "exactly one WebGL context is created at runtime"
- id: AC-07 · rule · "for each moving-background text block, a static scrim with alpha >= 0.6 exists"
- id: AC-08 · rule · "JS transfer size (gzip) <= maxJSBundleKB"
- id: AC-09 · rule · "DOM node count after init <= maxDOMNodes"
- id: AC-10 · rule · "network requests <= maxNetworkRequests"
- id: AC-11 · rule · "no autoplay audio and no scroll hijack (no preventDefault on wheel/touchmove)"
- id: AC-12 · rule · "focus ring visible on all interactive elements; focus preserved across section transitions"
- id: AC-13 · rule · "removing all [data-effect] nodes and effect.js leaves a readable accessible page"
- id: AC-14 · presence · attribute: lang="pl" on <html>
- id: AC-15 · rule · "no colors outside design tokens (CSS scan)"
- id: AC-16 · rule · "all SLOT copy resolved before build; unresolved → build fails"`;

const QA = `## 10a. QA CHECKLIST
- [ ] Each STORY SECTION is visible at prefers-reduced-motion with no animation
- [ ] Focus ring visible on every interactive element
- [ ] No second canvas or WebGL context in DevTools
- [ ] Network requests <= maxNetworkRequests
- [ ] No colors outside design tokens (CSS scan)
- [ ] LCP element is not an effect image
- [ ] Scroll is not hijacked (no preventDefault on wheel/touchmove)
- [ ] lang="pl" present on <html>
- [ ] <title> present and matches h1 intent
- [ ] All SLOT copy resolved before build`;

const RISKS = `## 10b. RISK REGISTER
R1: missing assets → static fallback + text-only section (ASSET CONTRACT).
R2: two-effect conflict → arbitration per RENDERER CONTRACT.
R3: JS budget exceeded → disable liquid-distortion first, keep parallax-3d.
R4: LCP > 2500 ms → hero text rendered from critical CSS before effect init.
R5: unresolved SLOT copy → do not build, request copy.`;

const CHANGELOG = `## CHANGE LOG
- v1.1.0 — added COPY MODEL, STORY SECTIONS, RENDERER CONTRACT, FALLBACK MATRIX, MOTION CONSTANTS, BUDGET DEFINITIONS, CONTRAST POLICY, ASSET CONTRACT, DELIVERABLES, CONFLICT RESOLUTION, QA CHECKLIST, RISK REGISTER; extended ACCEPTANCE CRITERIA to AC-16; added token role map; versioned prompt.
- v1.0.0 — initial.`;

const ROLE_MAP = `Role map:
  background → page background
  foreground → body text
  primary → headings
  secondary → captions, meta, muted text
  accent → focus ring, active state, link underline
No other usage of accent is allowed.`;

function insertBefore(text: string, heading: string, block: string): string {
  if (text.includes(block.split("\n", 1)[0])) return text;
  const marker = `\n${heading}`;
  if (!text.includes(marker)) return text;
  return text.replace(marker, `\n\n${block}${marker}`);
}

function patchEffectBlocks(structure: string): string {
  return structure
    .split(/(?=^EFFECT )/m)
    .map((chunk) => {
      if (chunk.startsWith("EFFECT 3D Parallax") && !chunk.includes("renderer: shared, see 5a")) {
        return chunk.replace(/^(Stack: .+)$/m, "$1\nrenderer: shared, see 5a RENDERER CONTRACT.");
      }
      if (chunk.startsWith("EFFECT Liquid Distortion")) {
        let next = chunk;
        if (!next.includes("renderer: shared pass")) {
          next = next.replace(/^(Stack: .+)$/m, "$1\nrenderer: shared pass or CSS-only, see 5a RENDERER CONTRACT.");
        }
        if (!next.includes("displacement never touches text")) {
          next = next.replace(/^(Screen reader: .+)$/m, "$1\nText is rendered outside the canvas; displacement never touches text.");
        }
        return next;
      }
      return chunk;
    })
    .join("");
}

/** Scroll Reveal 1.1.0. Other prompts are left untouched. The snapshot hash stays real. */
export function applyScrollRevealPatch(prompt: string): string {
  let text = prompt;
  if (!text.includes("# promptVersion: 1.1.0")) {
    text = text.replace(/^(# promptHash: .+)$/m, "$1\n# promptVersion: 1.1.0");
  }
  if (!text.includes("No other usage of accent is allowed.")) {
    text = text.replace(/^(accent: .+)$/m, `$1\n${ROLE_MAP}`);
  }
  text = insertBefore(text, "## 4. MOTION LANGUAGE", `${COPY_MODEL}\n\n${STORY}`);
  if (text.includes("Do not go past maxDurationMs.")) {
    text = text.replace("Do not go past maxDurationMs.", "Do not go past `maxDurationMs` from MOTION CONSTANTS.");
  } else if (!text.includes("from MOTION CONSTANTS.")) {
    text = text.replace(
      "Do not add motion that no effect template asked for.",
      "Do not add motion that no effect template asked for.\nDo not go past `maxDurationMs` from MOTION CONSTANTS.",
    );
  }
  text = text.replace(
    /Milisekundy nie są budżetem kontraktowym\.[^\n]*/,
    "Budget units and measurement: see 5d BUDGET DEFINITIONS.",
  );
  text = insertBefore(text, "## 6. PAGE STRUCTURE", `${RENDERER}\n\n${FALLBACK}\n\n${MOTION}\n\n${BUDGET}`);
  const structureStart = text.indexOf("## 6. PAGE STRUCTURE");
  const contrastAt = text.indexOf("## 6a. CONTRAST POLICY");
  const assetsAt = text.indexOf("## 7. ASSET CHECKLIST");
  if (structureStart >= 0 && assetsAt > structureStart) {
    const end = contrastAt > structureStart && contrastAt < assetsAt ? contrastAt : assetsAt;
    const structure = text.slice(structureStart, end);
    text = text.slice(0, structureStart) + patchEffectBlocks(structure) + text.slice(end);
  }
  text = insertBefore(text, "## 7. ASSET CHECKLIST", CONTRAST);
  text = text.replaceAll(
    "Status: NOT YET PROVIDED.",
    "Status: missing.\nConsequence: static fallback per 7a ASSET CONTRACT.\nOwner: user.",
  );
  text = text.replaceAll(
    "Status: user confirmed the checklist.",
    "Status: provided.\nConsequence: static fallback per 7a ASSET CONTRACT.\nOwner: user.",
  );
  text = insertBefore(text, "## 8. DO NOT", ASSETS);
  text = insertBefore(text, "## 9. ACCEPTANCE CRITERIA", `${DELIVERABLES}\n\n${CONFLICTS}`);
  text = text.replace(/## 9\. ACCEPTANCE CRITERIA\n[\s\S]*?(?=\n## 10\. APPENDIX)/, `${ACCEPTANCE}\n`);
  text = insertBefore(text, "## CHANGE LOG", `${QA}\n\n${RISKS}`);
  if (!text.includes("## 10a. QA CHECKLIST")) {
    text = `${text.trimEnd()}\n\n${QA}\n\n${RISKS}\n`;
  }
  if (!text.includes("## CHANGE LOG")) {
    text = `${text.trimEnd()}\n\n${CHANGELOG}\n`;
  }
  return text.endsWith("\n") ? text : `${text}\n`;
}
