import { sha256 } from "./sha256";
import { applyMigration, checkFeedback, compose, diffLines, migrationProposal, pickHost, recommendTier } from "./engine";
import { createMigrationSample, createProject, parseProject } from "./factory";
import { resolveRecord, STARTERS, COMBINATIONS } from "./catalog";
import { previewDocument, previewModel, sanitizePreview, decodeShare, encodeShare } from "./preview";
import { auditPrompt, transferEstimate } from "./validate";
import { packWizard, riskWordOk, unpackWizard } from "./wizard";

const abc = sha256("abc");
if (abc !== "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad") {
  throw new Error(`sha256 abc ${abc}`);
}
const empty = sha256("");
if (empty !== "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855") {
  throw new Error(`sha256 empty ${empty}`);
}

const sample = createMigrationSample();
const first = compose(sample);
const second = compose(sample);
if (first.promptHash !== second.promptHash || first.prompt !== second.prompt) {
  throw new Error("compose is not stable");
}
if (!first.prompt.includes("## 1. PROJECT + GOAL") || !first.prompt.includes("## 9. ACCEPTANCE CRITERIA")) {
  throw new Error("missing prompt sections");
}
if (!first.diagnostics.some((item) => item.id.startsWith("hard:yanked") && item.targetId === "venom-button")) {
  throw new Error("migration sample should pin yanked venom 0.9.0");
}

const deprecated = createProject("full-page");
deprecated.brief.goal = "Cel";
deprecated.sections[0].content = "Tytuł";
deprecated.sections[0].effects = [
  {
    instanceId: "old",
    effectId: "venom-button",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "hover",
    params: { label: "Idź" },
    budgetOverride: null,
  },
];
if (!compose(deprecated).diagnostics.some((item) => item.id.startsWith("soft:deprecated"))) {
  throw new Error("venom 1.0.0 should stay deprecated");
}

const page = createProject("full-page");
const hero = page.sections[0];
hero.content = "Tytuł";
hero.effects = [
  {
    instanceId: "a",
    effectId: "liquid-distortion",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "hover",
    params: {},
    budgetOverride: null,
  },
  {
    instanceId: "b",
    effectId: "before-after-hero",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "always",
    params: { leftLabel: "A", rightLabel: "B" },
    budgetOverride: null,
  },
];
const blocked = compose(page);
if (!blocked.diagnostics.some((item) => item.severity === "hard")) {
  throw new Error("expected a hard conflict");
}
if (blocked.diagnostics.some((item) => item.id === "soft:assets")) {
  throw new Error("asset list must not block copying");
}
if (!blocked.diagnostics.some((item) => item.id === "info:assets")) {
  throw new Error("asset list should stay visible as info");
}

const named = createProject("full-page");
named.selections = [{ effectId: "exploded-view", priority: "optional" }];
const unassigned = compose(named).diagnostics.find((item) => item.id === "hard:unassigned:exploded-view");
if (unassigned?.severity !== "hard" || !unassigned.message.includes("Exploded View")) {
  throw new Error(`unassigned diagnostic should be a hard block with the effect name, got ${unassigned?.message}`);
}

const placed = createProject("full-page");
placed.brief.goal = "Cel";
placed.brief.targetModel = "universal";
placed.sections[0].effects = [
  {
    instanceId: "webgl",
    effectId: "exploded-view",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "scroll",
    params: {},
    budgetOverride: null,
  },
];
const webgl = compose(placed);
if (webgl.blocking.some((item) => item.id.startsWith("soft:model") || item.id.startsWith("hard:model"))) {
  throw new Error("partial model support must not block copying");
}
if (!webgl.diagnostics.some((item) => item.id === "info:model:exploded-view")) {
  throw new Error("partial model support should stay visible as info");
}
if (!webgl.prompt.includes("Exploded View") && !webgl.prompt.includes("exploded-view")) {
  throw new Error("assigned effect missing from the prompt");
}

const freshReveal = createProject("from-combination", "product-reveal");
if (!freshReveal.brief.goal.trim()) {
  throw new Error("a combination should start with an editable goal");
}

const reveal = createProject("from-combination", "product-reveal");
reveal.brief.goal = "Cel";
const revealDoc = compose(reveal);
for (const id of ["V-WEBGL-01", "V-BUDGET-01", "V-ASSET-01", "V-COPY-01", "V-COPY-02", "V-A11Y-01", "V-MOTION-01"]) {
  if (revealDoc.blocking.some((item) => item.id === id)) {
    throw new Error(`a default already written into the prompt must not block on ${id}`);
  }
}
if (revealDoc.blocking.length > 0) {
  throw new Error(`product reveal defaults should copy, blocked: ${revealDoc.blocking.map((item) => item.id).join(", ")}`);
}

const extend = createProject("extend-existing");
extend.brief.goal = "Dopisać jeden efekt.";
const extendResult = compose(extend);
if (extendResult.blocking.some((item) => item.id === "info:stack" || item.id === "soft:stack")) {
  throw new Error("empty integration notes must not block copying");
}
if (!extendResult.diagnostics.some((item) => item.id === "info:stack")) {
  throw new Error("empty integration notes should stay visible");
}

const blanks = createProject("full-page");
blanks.brief.goal = "Cel";
const blankResult = compose(blanks);
if (blankResult.blocking.some((item) => item.id === "info:empty")) {
  throw new Error("empty copy must not block copying");
}
if (!blankResult.diagnostics.some((item) => item.id === "info:empty")) {
  throw new Error("empty copy should stay visible");
}

const kept = createProject("full-page");
kept.brief.goal = "Cel";
kept.tier = 2;
kept.sections[2].effects = [
  {
    instanceId: "gal",
    effectId: "spiral-gallery",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "scroll",
    params: {},
    budgetOverride: null,
  },
];
if (!compose(kept).prompt.includes("spiral-gallery")) {
  throw new Error("tier 2 must keep a must effect on a nice-to-have section");
}

const crowded = createProject("full-page");
crowded.sections[2].effects = [
  {
    instanceId: "acc",
    effectId: "image-accordion",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "hover",
    params: { panels: 4 },
    budgetOverride: null,
  },
];
const spiralHost = pickHost(crowded.sections, resolveRecord("spiral-gallery", "1.0.0"));
if (spiralHost?.type !== "hero") {
  throw new Error(`spiral should avoid the gallery that already has an accordion, got ${spiralHost?.type}`);
}

const unlabeled = createProject("full-page");
unlabeled.brief.goal = "Cel";
unlabeled.sections[0].effects = [
  {
    instanceId: "ba",
    effectId: "before-after-hero",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "always",
    params: {},
    budgetOverride: null,
  },
];
if (recommendTier(unlabeled) !== unlabeled.tier) {
  throw new Error("a missing label must not recommend a tier that deletes the effect");
}

const footer = createProject("full-page");
footer.sections[0].type = "footer";
footer.sections[0].effects = [
  {
    instanceId: "c",
    effectId: "exploded-view",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "scroll",
    params: { layers: 4 },
    budgetOverride: null,
  },
];
if (!compose(footer).diagnostics.some((item) => item.id.startsWith("soft:fit"))) {
  throw new Error("exploded view on a footer should be a weak fit");
}

const stage = createProject("single-effect");
stage.brief.goal = "Jedna scena";
stage.selections = [{ effectId: "exploded-view", priority: "must", intensity: "strong" }];
stage.sections[0].effects = [
  {
    instanceId: "d",
    effectId: "exploded-view",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "strong",
    trigger: "in-view",
    params: { layers: 4 },
    budgetOverride: null,
  },
];
if (compose(stage).diagnostics.some((item) => item.id.startsWith("soft:fit"))) {
  throw new Error("a test stage should not warn about section fit");
}

const commentOnly = blocked.acceptance
  .filter((item) => item.type === "presence")
  .map((item) => `<!-- ${item.marker} ${item.yaml.match(/effect:[^\s"]+/)?.[0] ?? ""} prefers-reduced-motion -->`)
  .join("\n");
if (checkFeedback(commentOnly, blocked, {}).some((row) => row.auto && row.pass)) {
  throw new Error("a comment must not satisfy an attribute check");
}
const marker = blocked.acceptance.find((item) => item.type === "presence");
const needle = marker?.yaml.match(/effect:[^\s"]+/)?.[0] ?? "";
const spoof = `const html = "prefix ${marker?.marker ?? ""} suffix";\n<!-- ${needle} -->\n<!-- @media (prefers-reduced-motion: reduce) {} -->`;
if (checkFeedback(spoof, blocked, {}).some((row) => row.auto && row.pass)) {
  throw new Error("a JS string or a commented media query must not pass");
}
const longer = `<section ${(marker?.marker ?? "").replace(/"$/, "-extra\"")}></section>\n<!-- ${needle} -->\n@media (prefers-reduced-motion: reduce) {}`;
if (checkFeedback(longer, blocked, {}).some((row) => row.auto && row.pass && row.id !== "AC-03")) {
  throw new Error("a longer attribute value must not satisfy the exact marker");
}
const quotedMedia = `<section ${marker?.marker ?? ""}></section>\n<!-- ${needle} -->\nconst q = "@media (prefers-reduced-motion: reduce) {}";`;
if (checkFeedback(quotedMedia, blocked, {}).find((row) => row.id === "AC-03")?.pass) {
  throw new Error("a quoted media query must not pass");
}
if (parseProject({ schemaVersion: "1.0", id: "x", mode: "full-page", brief: { goal: "" }, metadata: { name: "x" }, sections: [] })) {
  throw new Error("import without constraints must be rejected");
}
const real = blocked.acceptance
  .filter((item) => item.type === "presence")
  .map((item) => `<section ${item.marker}></section>\n<!-- ${item.yaml.match(/effect:[^\s"]+/)?.[0] ?? ""} -->`)
  .join("\n");
const realCode = `${real}\n@media (prefers-reduced-motion: reduce) { [data-effect] { animation: none; } }`;
const checked = checkFeedback(realCode, blocked, {});
if (checked.some((row) => row.auto && !row.pass)) {
  throw new Error(`real markers should pass: ${checked.filter((row) => row.auto && !row.pass).map((row) => row.detail).join(" | ")}`);
}

const proposal = migrationProposal(sample);
const venomChange = proposal?.changes.find((change) => change.effectId === "venom-button");
if (venomChange?.fromVersion !== "0.9.0") {
  throw new Error(`migration should name the version on the page, got ${venomChange?.fromVersion}`);
}

const migrated = compose(applyMigration(sample, "preview").project);
if (migrated.promptHash === first.promptHash) {
  throw new Error("migration should change the prompt hash");
}
if (!diffLines(first.prompt, migrated.prompt).some((line) => line.op !== "eq")) {
  throw new Error("migration diff should show a text change");
}

const skilled = createProject("full-page");
skilled.brief.goal = "Sprawdzić skill.";
skilled.sections[0].effects = [
  {
    instanceId: "ex",
    effectId: "exploded-view",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "scroll",
    params: {},
    budgetOverride: null,
  },
];
skilled.sections[1].effects = [
  {
    instanceId: "sp",
    effectId: "spiral-gallery",
    effectVersion: "1.0.0",
    priority: "must",
    intensity: "standard",
    trigger: "scroll",
    params: { direction: "cw" },
    budgetOverride: null,
  },
];
const skilledPrompt = compose(skilled).prompt;
if (!skilledPrompt.includes("open-3d-skills")) throw new Error("exploded view must cite its skill");
if (!skilledPrompt.includes("Do not add Lenis")) throw new Error("spiral skill must refuse Lenis");
if (!skilledPrompt.includes("# engineVersion: 1.3.0")) throw new Error("engine version should record the skill contract");
if (!skilledPrompt.includes("3 times in one second")) throw new Error("motion block should carry the flash ceiling");
if (!skilledPrompt.includes("(pointer: fine)")) throw new Error("hover motion should be gated to fine pointers");

if (STARTERS.length !== 5) throw new Error("the start screen needs five templates");
const textPage = createProject("from-combination", "text-animation");
const textDoc = previewDocument(previewModel(textPage));
if (textDoc.includes("<script")) throw new Error("preview html must not emit a script");
if (!textDoc.includes("data-effect=\"ascii-animation\"")) throw new Error("text template should preview ascii");
const hostile = sanitizePreview({ sections: [{ type: "hero", copy: "<script>alert(1)</script>", effects: ["nope", "ascii-animation"] }] });
if (!hostile || hostile.sections[0]?.effects.join() !== "ascii-animation") throw new Error("preview should drop unknown effects");
if (previewDocument(hostile).includes("<script>")) throw new Error("hostile copy must be escaped");
const shared = decodeShare(encodeShare(previewModel(textPage)));
if (shared?.name !== textPage.metadata.name || shared.sections[0]?.effects[0] !== "ascii-animation") {
  throw new Error("share link should round-trip the safe preview");
}
const polish = decodeShare(encodeShare({ ...previewModel(textPage), name: "Zażółć" }));
if (polish?.name !== "Zażółć") throw new Error("share link should keep Polish letters");
const poisoned = decodeShare(
  encodeShare({
    name: "<script>alert(1)</script>",
    background: "red",
    foreground: "#fff",
    accent: "javascript:alert(1)",
    sections: [{ type: "hero", copy: "<img src=x onerror=alert(1)>", effects: ["not-real", "liquid-distortion"] }],
  }),
);
if (!poisoned || poisoned.background !== "#0b0b0c" || poisoned.accent !== "#e24a12") throw new Error("share link should drop unsafe colors");
if (poisoned.sections[0]?.effects.join() !== "liquid-distortion") throw new Error("share link should drop unknown effects");
if (previewDocument(poisoned).includes("<script") || previewDocument(poisoned).includes("<img")) {
  throw new Error("shared preview must stay escaped");
}
if (decodeShare("%%%") !== null) throw new Error("broken share codes should fail closed");
if (first.prompt.includes("# promptVersion:")) throw new Error("prompt version is only for scroll reveal");

const scroll = createProject("from-combination", "scroll-reveal");
scroll.brief.goal = "Jedna historia.";
const scrollDoc = compose(scroll);
if (scrollDoc.blocking.length > 0) {
  throw new Error(`scroll reveal should stay copyable: ${scrollDoc.blocking.map((item) => item.id).join(", ")}`);
}
const scrollPrompt = scrollDoc.prompt;
if (!scrollPrompt.includes("# promptVersion: 1.1.0")) throw new Error("scroll reveal should be prompt version 1.1.0");
if (!scrollPrompt.includes(`# promptHash: ${scrollDoc.promptHash}`)) throw new Error("scroll reveal should keep the real snapshot hash");
for (const marker of [
  "## 3a. COPY MODEL",
  "## 3b. STORY SECTIONS",
  "## 5a. RENDERER CONTRACT",
  "## 5d. BUDGET DEFINITIONS",
  "## 6a. CONTRAST POLICY",
  "## 8b. CONFLICT RESOLUTION",
  "## 10b. RISK REGISTER",
  "## CHANGE LOG",
  "renderer: shared, see 5a RENDERER CONTRACT.",
  "renderer: shared pass or CSS-only, see 5a RENDERER CONTRACT.",
  "displacement never touches text",
  "id: AC-16",
  "No other usage of accent is allowed.",
]) {
  if (!scrollPrompt.includes(marker)) throw new Error(`scroll reveal patch missing: ${marker}`);
}
if (scrollPrompt.includes("Milisekundy nie są budżetem kontraktowym.")) throw new Error("budget sentence should point at 5d");
if (scrollPrompt.includes("NOT YET PROVIDED")) throw new Error("missing assets should say missing");
const acs = scrollPrompt.match(/id: AC-\d+/g) ?? [];
if (acs.length !== 16) throw new Error(`scroll reveal needs 16 acceptance checks, got ${acs.length}`);

const parts = createProject("from-combination", "product-reveal");
parts.brief.goal = "Cel";
const partsDoc = compose(parts);
if (!partsDoc.prompt.includes("### resolutions")) throw new Error("prompt should include the chosen resolutions");
if (!partsDoc.prompt.includes("creates no WebGL context")) throw new Error("two WebGL claims should resolve to one context");
if (!partsDoc.prompt.includes('data-placeholder="true"')) throw new Error("missing assets should name a placeholder");
if (!partsDoc.prompt.includes("Never use Part 1")) throw new Error("exploded labels should stay Polish");
if (partsDoc.prompt.includes("NOT YET PROVIDED")) throw new Error("asset status should follow the resolution");
const beforeChoice = partsDoc.promptHash;
parts.resolutions = {
  webgl: "venom-css",
  transfer: "cap",
  assets: "placeholder",
  contact: "form",
  "exploded-subject": "brake",
  "explode-motion": "one-shot",
  contrast: "scrim",
  tokens: "sharp",
};
const brakeDoc = compose(parts);
if (brakeDoc.blocking.length > 0) throw new Error(`answered product reveal should copy, blocked: ${brakeDoc.blocking.map((item) => item.id).join(", ")}`);
if (brakeDoc.promptHash === beforeChoice) throw new Error("a different alternative should change the hash");
if (!brakeDoc.prompt.includes("okładzina")) throw new Error("brake alternative should name the Polish layers");

const pair = createProject("full-page");
pair.brief.goal = "Cel";
pair.sections[0].content = "Widok";
pair.sections[0].effects = [
  { instanceId: "a", effectId: "exploded-view", effectVersion: "1.0.0", priority: "must", intensity: "standard", trigger: "scroll", params: {}, budgetOverride: null },
  { instanceId: "b", effectId: "liquid-distortion", effectVersion: "1.0.0", priority: "must", intensity: "subtle", trigger: "scroll", params: {}, budgetOverride: null },
];
if (!compose(pair).blocking.some((item) => item.id === "V-WEBGL-01")) throw new Error("two WebGL effects should block export");
const again = compose(pair);
if (again.promptHash !== compose(pair).promptHash) throw new Error("the same choices must keep the same hash");

const v1 = `
Page language: pl.
exploded-view
maxTotalTransferKB: 900
max 500 KB
max 200 KB
{"panels":4}
Stack: three.js, one WebGL context.
Stack: one WebGL2 context on a real button.
Do not add a second WebGL context.
CSS only. No accordion library.
Status: NOT YET PROVIDED.
static-image
Do not invent part names. If none were given, use Part 1, Part 2.
Contrast: may-reduce
Tier: strict. Baseline is locked on.
Scrub the explode amount with scroll progress, one shot, then hold the assembled state.
SECTION 1. cta
Zapytaj, której części szukasz.
type scale: 1.25
spacing: 8px grid
`;
const audited = auditPrompt(v1);
for (const id of ["V-WEBGL-01", "V-BUDGET-01", "V-ASSET-01", "V-COPY-01", "V-COPY-02", "V-I18N-01", "V-A11Y-01", "V-MOTION-01", "V-TOKEN-01"]) {
  if (!audited.some((item) => item.id === id)) throw new Error(`audit missed ${id}`);
}

const stress = createProject("from-combination", "product-reveal");
stress.brief.goal = "Cel";
stress.sections[0].content = `${stress.sections[0].content} Part 1 placeholder`;
const stressDoc = compose(stress);
if (!stressDoc.blocking.some((item) => item.id === "V-I18N-01")) throw new Error("English placeholders must still block");
for (const id of ["V-WEBGL-01", "V-BUDGET-01", "V-COPY-01", "V-ASSET-01", "V-A11Y-01"]) {
  if (stressDoc.blocking.some((item) => item.id === id)) throw new Error(`resolved default still blocked ${id}`);
}
const estimate = transferEstimate(stress);
if (estimate.tone === "red") throw new Error(`capped transfer should not be red, got ${estimate.total}/${estimate.budget}`);
const tight = createProject("full-page");
tight.brief.goal = "Cel";
tight.sections[0].content = "Widok";
tight.sections[0].effects = [
  { instanceId: "a", effectId: "exploded-view", effectVersion: "1.0.0", priority: "must", intensity: "standard", trigger: "scroll", params: {}, budgetOverride: null },
];
tight.globalConstraints = {
  ...tight.globalConstraints,
  performanceBudget: { ...tight.globalConstraints.performanceBudget, maxTotalTransferKB: 80 },
};
const tightEstimate = transferEstimate(tight);
if (tightEstimate.tone !== "red" || !compose(tight).blocking.some((item) => item.id === "V-BUDGET-01")) {
  throw new Error(`a cap that still exceeds 80 KB should stay red, got ${tightEstimate.total}`);
}
const hashes = Array.from({ length: 10 }, () => compose(stress).promptHash);
if (new Set(hashes).size !== 1) throw new Error("ten identical exports must share one hash");
const particles = COMBINATIONS.find((combo) => combo.id === "fluid-portrait");
if (!particles?.blocked || !particles.blockedMessage?.includes("dwóch kontekstów WebGL")) {
  throw new Error("the particles template must stay blocked");
}
const particlePage = createProject("from-combination", "fluid-portrait");
particlePage.brief.goal = "Cel";
if (!compose(particlePage).blocking.some((item) => item.id === "V-WEBGL-01")) {
  throw new Error("particles must block on two WebGL contexts");
}
particlePage.exportDespiteRisk = true;
const despite = compose(particlePage);
if (despite.blocking.some((item) => item.id.startsWith("V-"))) throw new Error("accepted risk should release V-* blocks");
if (!despite.prompt.includes("## KNOWN ISSUES") || !despite.prompt.includes("V-WEBGL-01")) {
  throw new Error("export despite errors should list known issues");
}
if (!riskWordOk("RYZYKO") || riskWordOk("ryzyko") || riskWordOk("RYZYKO ")) throw new Error("only the exact word RYZYKO unlocks export");
const packed = unpackWizard(packWizard(stress, "prompt"));
packed.view = "structure";
const restored = unpackWizard(JSON.stringify(packed));
if (restored.view !== "structure" || restored.goal !== "Cel" || restored.sections[0]?.content !== stress.sections[0].content) {
  throw new Error("going back to an earlier step must keep the entered copy");
}
const framed = previewDocument(previewModel(stress));
if (!framed.includes('lang="pl"') || !framed.includes("<h1>") || !framed.includes("<h2>") || !framed.includes("<h3>")) {
  throw new Error("preview must keep Polish language and heading order");
}

console.log("selfcheck ok", first.promptHash.slice(0, 12));
