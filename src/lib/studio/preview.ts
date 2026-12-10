import { derive } from "./engine";
import type { Project } from "./types";

const KNOWN = [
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

const known = new Set<string>(KNOWN);

export type PreviewModel = {
  name: string;
  background: string;
  foreground: string;
  accent: string;
  sections: Array<{ type: string; copy: string; effects: string[] }>;
};

function color(value: string, fallback: string) {
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

export function escapeText(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}

export function previewModel(project: Project): PreviewModel {
  const placed = derive(project, project.tier);
  return {
    name: project.metadata.name.trim() || "Podgląd",
    background: color(project.designTokens.background, "#0b0b0c"),
    foreground: color(project.designTokens.foreground, "#f4f4f5"),
    accent: color(project.designTokens.accent, "#e24a12"),
    sections: [...placed.main, ...placed.appendix].map((section) => ({
      type: section.type,
      copy: section.content.trim() || "Brak treści. Nie wymyślaj jej.",
      effects: section.effects.map((effect) => effect.effectId).filter((id) => known.has(id)),
    })),
  };
}

export function encodeShare(model: PreviewModel): string {
  const clean = sanitizePreview(model);
  if (!clean) return "";
  const bytes = new TextEncoder().encode(JSON.stringify(clean));
  let binary = "";
  for (let index = 0; index < bytes.length; index++) binary += String.fromCharCode(bytes[index]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeShare(code: string): PreviewModel | null {
  if (!code || code.length > 12000 || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  try {
    const pad = code.length % 4 === 0 ? "" : "=".repeat(4 - (code.length % 4));
    const binary = atob(`${code.replace(/-/g, "+").replace(/_/g, "/")}${pad}`);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
    return sanitizePreview(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}

export function sanitizePreview(value: unknown): PreviewModel | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<PreviewModel>;
  if (!Array.isArray(raw.sections)) return null;
  return {
    name: typeof raw.name === "string" ? raw.name.slice(0, 80) : "Podgląd",
    background: color(String(raw.background ?? ""), "#0b0b0c"),
    foreground: color(String(raw.foreground ?? ""), "#f4f4f5"),
    accent: color(String(raw.accent ?? ""), "#e24a12"),
    sections: raw.sections.slice(0, 12).map((section) => ({
      type: typeof section?.type === "string" ? section.type.slice(0, 40) : "sekcja",
      copy: typeof section?.copy === "string" ? section.copy.slice(0, 400) : "",
      effects: Array.isArray(section?.effects) ? section.effects.filter((id): id is string => typeof id === "string" && known.has(id)).slice(0, 4) : [],
    })),
  };
}

const CSS = `
  body { margin: 0; font-family: system-ui, sans-serif; }
  section { padding: 28px 20px; border-bottom: 1px solid rgb(255 255 255 / 0.08); }
  .kicker { margin: 0; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.6; }
  h2 { margin: 8px 0 16px; font-size: 1.35rem; line-height: 1.3; font-weight: 600; }
  .empty { opacity: 0.7; }
  .fx { min-height: 88px; border-radius: 16px; margin-top: 10px; }
  .fx-exploded-view { background: linear-gradient(#2a2a2e, #2a2a2e) 20% 30% / 60% 18px no-repeat, linear-gradient(#3a3a40, #3a3a40) 28% 52% / 44% 18px no-repeat, linear-gradient(var(--accent), var(--accent)) 36% 74% / 28% 18px no-repeat; }
  .fx-before-after-hero { background: linear-gradient(90deg, #1c1c20 50%, var(--accent) 50%); }
  .fx-liquid-distortion { background: radial-gradient(circle at 30% 40%, var(--accent), transparent 55%), #16161a; }
  .fx-venom-button { width: 140px; min-height: 44px; background: var(--accent); border-radius: 999px; }
  .fx-spiral-gallery { background: repeating-linear-gradient(135deg, #1c1c20 0 18px, var(--accent) 18px 20px); }
  .fx-particle-portrait { background: radial-gradient(circle, var(--accent) 1px, transparent 1.5px) 0 0 / 14px 14px, #16161a; }
  .fx-image-accordion { display: flex; gap: 6px; background: transparent; }
  .fx-image-accordion::before, .fx-image-accordion::after { content: ""; flex: 1; border-radius: 12px; background: #2a2a2e; }
  .fx-image-accordion::before { flex: 2; background: var(--accent); }
  .fx-ascii-animation { background: #111; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.15); font-family: ui-monospace, monospace; }
  .fx-ascii-animation::after { content: "@ # % *"; color: var(--accent); padding: 28px 16px; display: block; }
  .fx-parallax-3d { background: linear-gradient(#121214, #121214), linear-gradient(var(--accent), var(--accent)); background-size: 100% 100%, 70% 40%; background-repeat: no-repeat; background-position: center, 20% 30%; }
  .fx-dither-explosion { background: repeating-conic-gradient(#111 0% 25%, var(--accent) 0% 50%) 0 0 / 12px 12px; }
`;

const EFFECT_LABEL: Record<string, string> = {
  "exploded-view": "Widok rozłożony",
  "before-after-hero": "Porównanie",
  "liquid-distortion": "Płynne zniekształcenie",
  "venom-button": "Wezwanie",
  "spiral-gallery": "Galeria spiralna",
  "particle-portrait": "Portret z cząstek",
  "image-accordion": "Akordeon",
  "ascii-animation": "Napis",
  "parallax-3d": "Głębia",
  "dither-explosion": "Rozsypanie",
};

export function previewDocument(model: PreviewModel): string {
  const sections = model.sections
    .map((section, index) => {
      const effects = section.effects
        .map((id) => `<h3>${escapeText(EFFECT_LABEL[id] ?? "Efekt")}</h3><div class="fx fx-${id}" data-effect="${id}"></div>`)
        .join("");
      const heading = index === 0 ? `<h1>${escapeText(section.copy)}</h1>` : `<h2>${escapeText(section.copy)}</h2>`;
      return `<section><p class="kicker">${escapeText(section.type)}</p>${heading}${effects || `<p class="empty">Ta sekcja nie ma efektu w tym tierze.</p>`}</section>`;
    })
    .join("");
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${escapeText(model.name)}</title><style>:root{--accent:${model.accent};--fg:${model.foreground};--bg:${model.background}}${CSS}</style></head><body style="background:${model.background};color:${model.foreground}">${sections || `<p class="empty">Dodaj efekt, żeby zobaczyć podgląd.</p>`}</body></html>`;
}
