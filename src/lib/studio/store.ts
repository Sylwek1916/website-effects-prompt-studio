import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { pinnedVersion, resolveRecord } from "./catalog";
import { applyMigration, dropOrphanSelections, pickHost } from "./engine";
import { cloneAsVariant, createMigrationSample, createProject, nowIso, parseProject, uid } from "./factory";
import { rememberWizard } from "./wizard";
import type { ComposeResult } from "./engine";
import type {
  Brief,
  DesignTokens,
  DoNotCategory,
  EffectParams,
  Intensity,
  Mode,
  PerformanceBudget,
  Priority,
  Project,
  SectionGroup,
  SectionStatus,
  SectionType,
  Status,
  Tier,
  Trigger,
  VariantId,
  View,
  PromptBlockId,
  A11yTier,
  MobileStrategy,
} from "./types";

type StudioState = {
  projects: Project[];
  activeId: string | null;
  view: View;
  toast: string | null;
  past: Project[];
  future: Project[];
  favorites: string[];
  setToast: (toast: string | null) => void;
  setView: (view: View) => void;
  create: (mode: Mode, combinationId?: string) => void;
  loadSample: () => void;
  open: (id: string) => void;
  close: () => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  saveAsTemplate: (id: string) => void;
  archive: (id: string) => void;
  restore: (id: string) => void;
  setStatus: (status: Status) => void;
  importJson: (raw: string) => void;
  rename: (name: string) => void;
  renameProject: (id: string, name: string) => void;
  patchBrief: (patch: Partial<Brief>) => void;
  patchTokens: (patch: Partial<DesignTokens>) => void;
  patchBudget: (patch: Partial<PerformanceBudget>) => void;
  setA11y: (tier: A11yTier) => void;
  setMobile: (strategy: MobileStrategy) => void;
  addRule: (category: DoNotCategory, rule: string) => void;
  removeRule: (id: string) => void;
  toggleEffect: (effectId: string, intensity?: Intensity) => void;
  setEffectPriority: (effectId: string, priority: Priority) => void;
  setPaletteIntensity: (effectId: string, intensity: Intensity) => void;
  addSection: (type: SectionType) => void;
  patchSection: (sectionId: string, patch: { type?: SectionType; group?: SectionGroup; status?: SectionStatus; content?: string }) => void;
  removeSection: (sectionId: string) => void;
  moveSection: (sectionId: string, direction: -1 | 1) => void;
  reorderSections: (sourceId: string, targetId: string) => void;
  addInstance: (sectionId: string, effectId: string) => void;
  patchInstance: (
    sectionId: string,
    instanceId: string,
    patch: Partial<{ priority: Priority; intensity: Intensity; trigger: Trigger; params: EffectParams }>,
  ) => void;
  setParam: (sectionId: string, instanceId: string, key: string, value: EffectParams[string]) => void;
  removeInstance: (sectionId: string, instanceId: string) => void;
  moveInstance: (instanceId: string, toSectionId: string) => void;
  setOverride: (sectionId: string, instanceId: string, reason: string | null) => void;
  acceptSoft: (id: string) => void;
  acceptYanked: (effectId: string) => void;
  ackAssets: () => void;
  setResolution: (id: string, optionId: string) => void;
  setAnswer: (patch: { email?: string }) => void;
  setExportDespiteRisk: (value: boolean) => void;
  setAppendix: (value: boolean) => void;
  setTier: (tier: Tier) => void;
  setVariant: (variant: VariantId) => void;
  setBlock: (variant: VariantId, block: PromptBlockId, text: string | null) => void;
  remember: (result: ComposeResult) => void;
  forgetHistory: (promptHash: string) => void;
  clearHistory: () => void;
  undo: () => void;
  redo: () => void;
  toggleFavorite: (id: string) => void;
  resetTemplate: () => void;
  restoreHistory: (promptHash: string) => void;
  setFeedbackCode: (code: string) => void;
  setManualAc: (id: string, pass: boolean) => void;
  saveFeedback: (promptHash: string, results: Array<{ id: string; pass: boolean; detail: string }>) => void;
  applyCatalogMigration: () => void;
  deferMigration: () => void;
  reopenMigration: () => void;
};

function touch(project: Project, status?: Status): Project {
  let next: Status = project.status;
  if (status) next = status;
  else if (next === "generated" || next === "verified" || next === "archived") next = "draft";
  return { ...project, status: next, metadata: { ...project.metadata, updatedAt: nowIso() } };
}

function textTweak(before: Project, after: Project): boolean {
  const shape = (project: Project) =>
    JSON.stringify({
      selections: project.selections,
      sections: project.sections.map((section) => ({ ...section, content: "" })),
      tier: project.tier,
      variant: project.variant,
      mode: project.mode,
      constraints: project.globalConstraints,
      catalogVersion: project.catalogVersion,
      softAccepted: project.softAccepted,
      yankedAccepted: project.yankedAccepted,
      assetAck: project.assetAck,
      resolutions: project.resolutions ?? {},
      answers: project.answers ?? {},
      exportDespiteRisk: Boolean(project.exportDespiteRisk),
      blockEdits: project.blockEdits,
      appendixNiceToHave: project.appendixNiceToHave,
    });
  return shape(before) === shape(after);
}

const memoryStorage = {
  getItem: (_name: string) => null,
  setItem: (_name: string, _value: string) => undefined,
  removeItem: (_name: string) => undefined,
};

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => {
      let lastTextAt = 0;
      const edit = (recipe: (project: Project) => Project, status?: Status) => {
        const id = get().activeId;
        if (!id) return;
        const current = get().projects.find((project) => project.id === id);
        if (!current) return;
        const drafted = recipe(current);
        if (drafted === current) return;
        const next = touch(drafted, status);
        const text = textTweak(current, drafted);
        const now = Date.now();
        const coalesce = text && get().past.length > 0 && now - lastTextAt < 1500;
        if (text) lastTextAt = now;
        else lastTextAt = 0;
        set({
          past: coalesce ? get().past : [...get().past, current].slice(-15),
          future: [],
          projects: get().projects.map((project) => (project.id === id ? next : project)),
        });
        rememberWizard(next, get().view);
      };

      return {
        projects: [],
        activeId: null,
        view: "dashboard",
        toast: null,
        past: [],
        future: [],
        favorites: [],
        setToast: (toast) => set({ toast }),
        setView: (view) => {
          const current = get().projects.find((project) => project.id === get().activeId) ?? null;
          rememberWizard(current, view);
          set({ view });
        },
        create: (mode, combinationId) => {
          const project = createProject(mode, combinationId);
          set({ projects: [project, ...get().projects], activeId: project.id, view: "brief", past: [] });
        },
        loadSample: () => {
          const project = createMigrationSample();
          set({ projects: [project, ...get().projects], activeId: project.id, view: "brief", past: [] });
        },
        open: (id) => set({ activeId: id, view: "brief", past: [] }),
        close: () => set({ activeId: null, view: "dashboard", past: [] }),
        remove: (id) => {
          const projects = get().projects.filter((project) => project.id !== id);
          set({
            projects,
            activeId: get().activeId === id ? null : get().activeId,
            view: get().activeId === id ? "dashboard" : get().view,
          });
        },
        duplicate: (id) => {
          const source = get().projects.find((project) => project.id === id);
          if (!source) return;
          const copy = cloneAsVariant(source);
          set({ projects: [copy, ...get().projects], activeId: copy.id, view: "brief", past: [], future: [] });
        },
        saveAsTemplate: (id) => {
          const source = get().projects.find((project) => project.id === id);
          if (!source) return;
          const copy = cloneAsVariant(source);
          copy.metadata.name = `Szablon: ${source.metadata.name}`.slice(0, 80);
          set({ projects: [copy, ...get().projects], activeId: copy.id, view: "brief", past: [], future: [] });
        },
        archive: (id) =>
          set({
            projects: get().projects.map((project) =>
              project.id === id ? { ...project, status: "archived", metadata: { ...project.metadata, updatedAt: nowIso() } } : project,
            ),
          }),
        restore: (id) =>
          set({
            projects: get().projects.map((project) =>
              project.id === id ? { ...project, status: "draft", metadata: { ...project.metadata, updatedAt: nowIso() } } : project,
            ),
          }),
        setStatus: (status) => edit((project) => project, status),
        importJson: (raw) => {
          try {
            const parsed = parseProject(JSON.parse(raw));
            if (!parsed) {
              set({ toast: "Ten plik nie jest projektem schema 1.0." });
              return;
            }
            const exists = get().projects.some((project) => project.id === parsed.id);
            const project = exists ? { ...parsed, id: uid(), metadata: { ...parsed.metadata, name: `${parsed.metadata.name} · kopia` } } : parsed;
            set({ projects: [project, ...get().projects], activeId: project.id, view: "brief", toast: exists ? "Zaimportowano jako kopię." : "Projekt wczytany." });
          } catch {
            set({ toast: "Nie udało się odczytać JSON." });
          }
        },
        rename: (name) => edit((project) => ({ ...project, metadata: { ...project.metadata, name } })),
        renameProject: (id, name) => {
          const trimmed = name.trim();
          if (!trimmed) return;
          set({
            projects: get().projects.map((project) =>
              project.id === id ? touch({ ...project, metadata: { ...project.metadata, name: trimmed } }) : project,
            ),
          });
        },
        patchBrief: (patch) => edit((project) => ({ ...project, brief: { ...project.brief, ...patch } })),
        patchTokens: (patch) => edit((project) => ({ ...project, designTokens: { ...project.designTokens, ...patch } })),
        patchBudget: (patch) =>
          edit((project) => ({
            ...project,
            globalConstraints: {
              ...project.globalConstraints,
              performanceBudget: { ...project.globalConstraints.performanceBudget, ...patch },
            },
          })),
        setA11y: (tier) =>
          edit((project) => ({
            ...project,
            globalConstraints: { ...project.globalConstraints, accessibilityBaseline: { tier } },
          })),
        setMobile: (strategy) =>
          edit((project) => ({
            ...project,
            globalConstraints: { ...project.globalConstraints, mobilePolicy: { strategy } },
          })),
        addRule: (category, rule) =>
          edit((project) => ({
            ...project,
            globalConstraints: {
              ...project.globalConstraints,
              doNotRules: [...project.globalConstraints.doNotRules, { id: uid(), category, rule, system: false }],
            },
          })),
        removeRule: (ruleId) =>
          edit((project) => ({
            ...project,
            globalConstraints: {
              ...project.globalConstraints,
              doNotRules: project.globalConstraints.doNotRules.filter((rule) => rule.system || rule.id !== ruleId),
            },
          })),
        toggleEffect: (effectId, intensity) =>
          edit((project) => {
            const chosen = intensity ?? (project.brief.ambition === "lean" ? "subtle" : project.brief.ambition === "max" ? "strong" : "standard");
            const has = project.selections.some((item) => item.effectId === effectId);
            if (project.mode === "single-effect") {
              if (has) {
                return {
                  ...project,
                  selections: [],
                  sections: project.sections.map((section) => ({ ...section, effects: [] })),
                };
              }
              const version = pinnedVersion(project.catalogVersion, effectId) ?? "1.0.0";
              const stage = project.sections[0] ?? {
                id: uid(),
                type: "stage" as const,
                group: "main" as const,
                order: 1,
                status: "must-have" as const,
                content: "",
                effects: [],
              };
              return {
                ...project,
                selections: [{ effectId, priority: "must" as const }],
                sections: [
                  {
                    ...stage,
                    effects: [
                      {
                        instanceId: uid(),
                        effectId,
                        effectVersion: version,
                        priority: "must" as const,
                        intensity: chosen,
                        trigger: "in-view" as const,
                        params: {},
                        budgetOverride: null,
                      },
                    ],
                  },
                ],
              };
            }
            if (has) {
              return {
                ...project,
                selections: project.selections.filter((item) => item.effectId !== effectId),
                sections: project.sections.map((section) => ({
                  ...section,
                  effects: section.effects.filter((effect) => effect.effectId !== effectId),
                })),
              };
            }
            const priority: Priority = "must";
            const version = pinnedVersion(project.catalogVersion, effectId) ?? "1.0.0";
            const record = resolveRecord(effectId, version);
            const host = pickHost(project.sections, record);
            const already = project.sections.some((section) => section.effects.some((effect) => effect.effectId === effectId));
            return {
              ...project,
              selections: [...project.selections, { effectId, priority, intensity: chosen }],
              sections: !host || already
                ? project.sections
                : project.sections.map((section) =>
                    section.id === host.id
                      ? {
                          ...section,
                          effects: [
                            ...section.effects,
                            {
                              instanceId: uid(),
                              effectId,
                              effectVersion: version,
                              priority,
                              intensity: chosen,
                              trigger: "in-view" as const,
                              params: {},
                              budgetOverride: null,
                            },
                          ],
                        }
                      : section,
                  ),
            };
          }),
        setEffectPriority: (effectId, priority) =>
          edit((project) => ({
            ...project,
            selections: project.selections.map((item) => (item.effectId === effectId ? { ...item, priority } : item)),
            sections: project.sections.map((section) => ({
              ...section,
              effects: section.effects.map((effect) => (effect.effectId === effectId ? { ...effect, priority } : effect)),
            })),
          })),
        setPaletteIntensity: (effectId, intensity) =>
          edit((project) => {
            if (!project.selections.some((item) => item.effectId === effectId)) return project;
            return {
              ...project,
              selections: project.selections.map((item) => (item.effectId === effectId ? { ...item, intensity } : item)),
              sections: project.sections.map((section) => ({
                ...section,
                effects: section.effects.map((effect) => (effect.effectId === effectId ? { ...effect, intensity } : effect)),
              })),
            };
          }),
        addSection: (type) =>
          edit((project) => {
            const order = project.sections.length + 1;
            const section: SectionType = type;
            return {
              ...project,
              sections: [
                ...project.sections,
                {
                  id: uid(),
                  type: section,
                  group: section === "footer" ? "footer" : "main",
                  order,
                  status: "nice-to-have",
                  content: "",
                  effects: [],
                },
              ],
            };
          }),
        patchSection: (sectionId, patch) =>
          edit((project) => ({
            ...project,
            sections: project.sections.map((section) => (section.id === sectionId ? { ...section, ...patch } : section)),
          })),
        removeSection: (sectionId) =>
          edit((project) =>
            dropOrphanSelections({
              ...project,
              sections: project.sections
                .filter((section) => section.id !== sectionId)
                .map((section, index) => ({ ...section, order: index + 1 })),
            }),
          ),
        moveSection: (sectionId, direction) =>
          edit((project) => {
            const sections = project.sections.slice().sort((a, b) => a.order - b.order);
            const index = sections.findIndex((section) => section.id === sectionId);
            const next = index + direction;
            if (index < 0 || next < 0 || next >= sections.length) return project;
            const [item] = sections.splice(index, 1);
            sections.splice(next, 0, item);
            return { ...project, sections: sections.map((section, order) => ({ ...section, order: order + 1 })) };
          }),
        reorderSections: (sourceId, targetId) =>
          edit((project) => {
            if (sourceId === targetId) return project;
            const sections = project.sections.slice().sort((a, b) => a.order - b.order);
            const from = sections.findIndex((section) => section.id === sourceId);
            const to = sections.findIndex((section) => section.id === targetId);
            if (from < 0 || to < 0) return project;
            const [item] = sections.splice(from, 1);
            sections.splice(to, 0, item);
            return { ...project, sections: sections.map((section, order) => ({ ...section, order: order + 1 })) };
          }),
        addInstance: (sectionId, effectId) =>
          edit((project) => {
            const version = pinnedVersion(project.catalogVersion, effectId) ?? "1.0.0";
            const target = project.sections.find((section) => section.id === sectionId);
            if (!target || target.effects.some((effect) => effect.effectId === effectId)) return project;
            const picked = project.selections.find((item) => item.effectId === effectId);
            const priority = picked?.priority ?? "must";
            const intensity = picked?.intensity ?? "standard";
            const selections = project.selections.some((item) => item.effectId === effectId)
              ? project.selections
              : [...project.selections, { effectId, priority, intensity }];
            return {
              ...project,
              selections,
              sections: project.sections.map((section) =>
                section.id === sectionId
                  ? {
                      ...section,
                      effects: [
                        ...section.effects,
                        {
                          instanceId: uid(),
                          effectId,
                          effectVersion: version,
                          priority,
                          intensity,
                          trigger: "in-view" as const,
                          params: {},
                          budgetOverride: null,
                        },
                      ],
                    }
                  : section,
              ),
            };
          }),
        patchInstance: (sectionId, instanceId, patch) =>
          edit((project) => ({
            ...project,
            sections: project.sections.map((section) =>
              section.id === sectionId
                ? {
                    ...section,
                    effects: section.effects.map((effect) => (effect.instanceId === instanceId ? { ...effect, ...patch, params: patch.params ?? effect.params } : effect)),
                  }
                : section,
            ),
          })),
        setParam: (sectionId, instanceId, key, value) =>
          edit((project) => ({
            ...project,
            sections: project.sections.map((section) =>
              section.id === sectionId
                ? {
                    ...section,
                    effects: section.effects.map((effect) =>
                      effect.instanceId === instanceId ? { ...effect, params: { ...effect.params, [key]: value } } : effect,
                    ),
                  }
                : section,
            ),
          })),
        removeInstance: (sectionId, instanceId) =>
          edit((project) =>
            dropOrphanSelections({
              ...project,
              sections: project.sections.map((section) =>
                section.id === sectionId ? { ...section, effects: section.effects.filter((effect) => effect.instanceId !== instanceId) } : section,
              ),
            }),
          ),
        moveInstance: (instanceId, toSectionId) =>
          edit((project) => {
            const moving = project.sections.flatMap((section) => section.effects).find((effect) => effect.instanceId === instanceId);
            if (!moving) return project;
            const stripped = project.sections.map((section) => ({
              ...section,
              effects: section.effects.filter((effect) => effect.instanceId !== instanceId),
            }));
            const target = stripped.find((section) => section.id === toSectionId);
            if (!target || target.effects.some((effect) => effect.effectId === moving.effectId)) return project;
            return {
              ...project,
              sections: stripped.map((section) => (section.id === toSectionId ? { ...section, effects: [...section.effects, moving] } : section)),
            };
          }),
        setOverride: (sectionId, instanceId, reason) =>
          edit((project) => ({
            ...project,
            sections: project.sections.map((section) =>
              section.id === sectionId
                ? {
                    ...section,
                    effects: section.effects.map((effect) =>
                      effect.instanceId === instanceId
                        ? { ...effect, budgetOverride: reason ? { reason, acknowledgedAt: nowIso() } : null }
                        : effect,
                    ),
                  }
                : section,
            ),
          })),
        acceptSoft: (id) => edit((project) => ({ ...project, softAccepted: { ...project.softAccepted, [id]: nowIso() } })),
        acceptYanked: (effectId) =>
          edit((project) => ({ ...project, yankedAccepted: { ...project.yankedAccepted, [effectId]: nowIso() } })),
        ackAssets: () => edit((project) => ({ ...project, assetAck: { ...project.assetAck, checklist: true } })),
        setResolution: (id, optionId) =>
          edit((project) => ({ ...project, resolutions: { ...(project.resolutions ?? {}), [id]: optionId }, exportDespiteRisk: false })),
        setAnswer: (patch) => edit((project) => ({ ...project, answers: { ...(project.answers ?? {}), ...patch }, exportDespiteRisk: false })),
        setExportDespiteRisk: (value) => edit((project) => ({ ...project, exportDespiteRisk: value })),
        setAppendix: (value) => edit((project) => ({ ...project, appendixNiceToHave: value })),
        setTier: (tier) => edit((project) => ({ ...project, tier })),
        setVariant: (variant) => edit((project) => ({ ...project, variant })),
        setBlock: (variant, block, text) =>
          edit((project) => {
            const current = { ...(project.blockEdits[variant] ?? {}) };
            if (text === null) delete current[block];
            else current[block] = text;
            return { ...project, blockEdits: { ...project.blockEdits, [variant]: current } };
          }),
        remember: (result) =>
          edit((project) => {
            if (project.history.some((entry) => entry.promptHash === result.promptHash)) return { ...project, status: "generated" };
            const entry = {
              promptHash: result.promptHash,
              catalogVersion: result.catalogVersion,
              engineVersion: result.engineVersion,
              schemaVersion: result.schemaVersion,
              seed: result.seed,
              tier: result.tier,
              variant: result.variant,
              generatedAt: nowIso(),
              promptText: result.prompt,
              jsonSnapshot: JSON.stringify({ sections: project.sections, selections: project.selections }),
            };
            return { ...project, status: "generated", history: [entry, ...project.history].slice(0, 8) };
          }, "generated"),
        forgetHistory: (promptHash) =>
          edit((project) => ({ ...project, history: project.history.filter((entry) => entry.promptHash !== promptHash) })),
        clearHistory: () => edit((project) => ({ ...project, history: [] })),
        undo: () => {
          const past = get().past;
          const prev = past[past.length - 1];
          if (!prev) return;
          const current = get().projects.find((project) => project.id === prev.id);
          set({
            past: past.slice(0, -1),
            future: current ? [...get().future, current].slice(-15) : get().future,
            toast: "Cofnięto ostatnią zmianę. To działa tylko w tej sesji.",
            projects: get().projects.map((project) => (project.id === prev.id ? prev : project)),
          });
        },
        redo: () => {
          const future = get().future;
          const next = future[future.length - 1];
          if (!next) return;
          const current = get().projects.find((project) => project.id === next.id);
          set({
            future: future.slice(0, -1),
            past: current ? [...get().past, current].slice(-15) : get().past,
            toast: "Przywrócono zmianę.",
            projects: get().projects.map((project) => (project.id === next.id ? next : project)),
          });
        },
        toggleFavorite: (id) => {
          const favorites = get().favorites.includes(id) ? get().favorites.filter((item) => item !== id) : [...get().favorites, id];
          set({ favorites });
        },
        resetTemplate: () => {
          const current = get().projects.find((project) => project.id === get().activeId);
          if (!current?.combinationOrigin) {
            set({ toast: "Ten projekt nie powstał z szablonu." });
            return;
          }
          const fresh = createProject("from-combination", current.combinationOrigin.id);
          edit((project) => ({ ...project, sections: fresh.sections, selections: fresh.selections }));
          set({ toast: "Układ wrócił do szablonu. Brief został." });
        },
        restoreHistory: (promptHash) => {
          const current = get().projects.find((project) => project.id === get().activeId);
          const entry = current?.history.find((item) => item.promptHash === promptHash);
          if (!entry?.jsonSnapshot) {
            set({ toast: "Ta wersja ma tylko tekst. Układu nie da się przywrócić." });
            return;
          }
          try {
            const parsed = JSON.parse(entry.jsonSnapshot) as { sections?: Project["sections"]; selections?: Project["selections"] };
            if (!parsed.sections || !parsed.selections) throw new Error("empty");
            edit((project) => ({ ...project, sections: parsed.sections!, selections: parsed.selections!, tier: entry.tier, variant: entry.variant }));
            set({ toast: "Przywrócono układ z historii." });
          } catch {
            set({ toast: "Nie dało się odczytać tej wersji." });
          }
        },
        setFeedbackCode: (code) => {
          const current = get().projects.find((project) => project.id === get().activeId);
          edit((project) => ({ ...project, feedbackCode: code.slice(0, 200_000) }), current?.status);
        },
        setManualAc: (id, pass) => {
          const current = get().projects.find((project) => project.id === get().activeId);
          edit((project) => ({ ...project, manualAc: { ...project.manualAc, [id]: pass } }), current?.status);
        },
        saveFeedback: (promptHash, results) => {
          const current = get().projects.find((project) => project.id === get().activeId);
          const allPass = results.length > 0 && results.every((row) => row.pass);
          edit(
            (project) => ({
              ...project,
              feedback: [{ promptHash, at: nowIso(), results }, ...project.feedback].slice(0, 20),
            }),
            allPass ? "verified" : current?.status,
          );
        },
        applyCatalogMigration: () => {
          const id = get().activeId;
          const current = get().projects.find((project) => project.id === id);
          if (!current) return;
          const { project, notes } = applyMigration(current, nowIso());
          set({
            projects: get().projects.map((item) => (item.id === id ? touch(project, "draft") : item)),
            toast: notes.length ? "Migracja katalogu zapisana. Historia promptów nie została przepisana." : "Podniesiono numer katalogu.",
          });
        },
        deferMigration: () => edit((project) => ({ ...project, migrationDeferred: true })),
        reopenMigration: () => edit((project) => ({ ...project, migrationDeferred: false })),
      };
    },
    {
      name: "weps-studio-v1",
      storage: createJSONStorage(() => (typeof window === "undefined" ? memoryStorage : localStorage)),
      skipHydration: true,
      partialize: (state) => ({
        projects: state.projects.map((project) => ({
          ...project,
          history: project.history.slice(0, 8),
        })),
        activeId: state.activeId,
        view: state.view,
        favorites: state.favorites,
      }),
    },
  ),
);

