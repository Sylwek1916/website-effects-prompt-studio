import type { EffectSkill } from "./types";

/** One implementation source per effect. Rules are the part that fits this studio. Heavier extras are refused in the rule list. */
export const SKILLS: Record<string, EffectSkill> = {
  "exploded-view": {
    name: "exploded-view",
    kind: "skill",
    source: "Moh4696/open-3d-skills",
    url: "https://github.com/Moh4696/open-3d-skills/blob/main/skills/exploded-view/SKILL.md",
    stack: "three.js, one WebGL context",
    rules: [
      "Each part is its own Group with its own materials.",
      "Drive one explode value from 0 to 1, staged. Slider or scroll, not both.",
      "Labels sit in two side columns. At 390px and below, show one caption for the hovered part.",
      "A section cut opens shells only. The interior stays whole.",
      "Do not invent part names. If none were given, use Part 1, Part 2.",
      "Do not auto-spin the camera.",
    ],
  },
  "before-after-hero": {
    name: "before-after",
    kind: "reference",
    source: "native range + clip-path",
    url: "https://github.com/scaleflex/cloudimage-before-after",
    stack: "CSS clip-path and one range input. No library.",
    rules: [
      "Two images, one clip, a divider the keyboard can move.",
      "Do not use a WebGL blend for this effect.",
      "Before and after labels come from the params. Do not invent the claim those labels make.",
    ],
  },
  "liquid-distortion": {
    name: "liquid-distortion",
    kind: "reference",
    source: "pointer radius, not three-fluid-fx",
    url: "https://github.com/artcodev/three-fluid-fx",
    stack: "one canvas displacement inside a single radius",
    rules: [
      "Displace the image toward the pointer inside the radius param. Release back to rest.",
      "Do not install three-fluid-fx. Do not add a second post pass or a second WebGL context.",
      "Reduced motion, no WebGL, and viewports below 768px show the still image.",
    ],
  },
  "venom-button": {
    name: "venom-button",
    kind: "reference",
    source: "exteestudio/venom-button",
    url: "https://github.com/exteestudio/venom-button",
    stack: "one WebGL2 context on a real button. No dependencies.",
    rules: [
      "The control is a real button. Keyboard activates it.",
      "Tendrils reach only while the pointer is near, then snap back.",
      "prefers-reduced-motion uses a CSS fill and no tendrils.",
      "Do not copy the demo label. Use the page copy.",
    ],
  },
  "spiral-gallery": {
    name: "spiral-gallery",
    kind: "reference",
    source: "YildizDikme/3D-threejs-spiral-gallery, without Lenis or GSAP",
    url: "https://github.com/YildizDikme/3D-threejs-spiral-gallery",
    stack: "one scroll-driven spiral plus a linear DOM list",
    rules: [
      "One spiral of the given frames. Scroll rotates it once, then it stops.",
      "The linear list in the DOM is the navigation. The spiral is decoration.",
      "Do not add Lenis, GSAP, or a smooth-scroll library.",
    ],
  },
  "particle-portrait": {
    name: "particle-portrait",
    kind: "reference",
    source: "image sample to points",
    url: "https://github.com/AfeiIsFine/particle-pointcloud",
    stack: "one canvas. The portrait is the only source image.",
    rules: [
      "Sample the provided portrait into points. Do not invent a face.",
      "Disperse once and reassemble. Do not loop.",
      "The still portrait and its caption stay in the DOM.",
    ],
  },
  "image-accordion": {
    name: "image-accordion",
    kind: "reference",
    source: "CSS flex or grid accordion",
    url: "https://developer.mozilla.org/en-US/docs/Web/CSS/flex-grow",
    stack: "CSS only. No accordion library.",
    rules: [
      "One panel open at a time. Hover, focus, and click all open it.",
      "Do not make the panel hover-only.",
      "Text inside a panel also exists in its accessible name.",
    ],
  },
  "ascii-animation": {
    name: "ascii-animation",
    kind: "skill",
    source: "iart-ai/web-animation-skills",
    url: "https://www.skills.sh/iart-ai/web-animation-skills/ascii-animation",
    stack: "canvas ASCII of the given image. Original image stays in the DOM.",
    rules: [
      "The glyphs redraw the provided image. Do not draw a new subject.",
      "Reduced motion and no-canvas show the original image.",
      "Do not loop forever. Stop at the motion budget.",
      "The upstream skill file is not vendored. Follow only these rules.",
    ],
  },
  "parallax-3d": {
    name: "threejs-parallax",
    kind: "skill",
    source: "JudyZZ/threejs-parallax-skill",
    url: "https://github.com/JudyZZ/threejs-parallax-skill",
    stack: "three.js planes, one scene, layered transparent images",
    rules: [
      "Each layer is a plane. Mouse and scroll offsets stay small.",
      "Do not orbit the scene. Do not add a second renderer.",
      "If a layer file is missing, do not invent artwork. Show the still stack.",
    ],
  },
  "dither-explosion": {
    name: "dither",
    kind: "reference",
    source: "lenxism/dither",
    url: "https://github.com/lenxism/dither",
    stack: "one dither of the given image, then a single burst",
    rules: [
      "Dither the provided image. Do not swap in another picture.",
      "Explode once, then leave the dithered still.",
      "Reduced motion shows the still and no particles.",
    ],
  },
};

export function skillBlock(skill: EffectSkill): string {
  const rules = skill.rules.map((rule) => `- ${rule}`).join("\n");
  return [
    `Implementation ${skill.kind}: ${skill.name}.`,
    `Source: ${skill.source}.`,
    `URL: ${skill.url}.`,
    `Stack: ${skill.stack}.`,
    "Follow only these rules. Do not install libraries this block does not name.",
    rules,
  ].join("\n");
}
