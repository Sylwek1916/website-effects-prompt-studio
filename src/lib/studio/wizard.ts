import type { Project } from "./types";

export const WIZARD_KEY = "wizard-state-v6";

export function riskWordOk(value: string) {
  return value === "RYZYKO";
}

export function packWizard(project: Project, view: string) {
  return JSON.stringify({
    view,
    name: project.metadata.name,
    language: project.brief.pageLanguage,
    goal: project.brief.goal,
    sections: project.sections.map((section) => ({
      type: section.type,
      content: section.content,
      effects: section.effects.map((effect) => effect.effectId),
    })),
    resolutions: project.resolutions ?? {},
    answers: project.answers ?? {},
  });
}

export function unpackWizard(raw: string) {
  const value = JSON.parse(raw) as {
    view: string;
    name: string;
    language: string;
    goal: string;
    sections: Array<{ type: string; content: string; effects: string[] }>;
    resolutions: Record<string, string>;
    answers: { email?: string };
  };
  return value;
}

export function rememberWizard(project: Project | null, view: string) {
  if (typeof sessionStorage === "undefined" || !project) return;
  try {
    sessionStorage.setItem(WIZARD_KEY, packWizard(project, view));
  } catch {
    /* private mode can refuse storage */
  }
}
