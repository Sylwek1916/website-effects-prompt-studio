import { useMemo, useState } from "react";
import { Copy, ShieldCheck } from "lucide-react";
import { compose, derive, diffLines, recommendTier } from "@/lib/studio/engine";
import { auditPrompt, transferEstimate, validateProject } from "@/lib/studio/validate";
import { riskWordOk } from "@/lib/studio/wizard";
import { resolveRecord } from "@/lib/studio/catalog";
import { TIER_LABEL, VARIANT_LABEL } from "@/lib/studio/labels";
import { useStudio } from "@/lib/studio/store";
import type { Project, PromptBlockId, Tier, VariantId } from "@/lib/studio/types";
import { BLOCK_TITLE } from "@/lib/studio/types";
import { LivePreview } from "./live-preview";
import { Btn, PageHead, Pill } from "./ui";

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

export function PromptView({ project }: { project: Project }) {
  const setTier = useStudio((state) => state.setTier);
  const setVariant = useStudio((state) => state.setVariant);
  const setBlock = useStudio((state) => state.setBlock);
  const acceptSoft = useStudio((state) => state.acceptSoft);
  const acceptYanked = useStudio((state) => state.acceptYanked);
  const forgetHistory = useStudio((state) => state.forgetHistory);
  const clearHistory = useStudio((state) => state.clearHistory);
  const ackAssets = useStudio((state) => state.ackAssets);
  const setAppendix = useStudio((state) => state.setAppendix);
  const remember = useStudio((state) => state.remember);
  const setToast = useStudio((state) => state.setToast);
  const setExportDespiteRisk = useStudio((state) => state.setExportDespiteRisk);
  const restoreHistory = useStudio((state) => state.restoreHistory);
  const result = useMemo(() => compose(project), [project]);
  const recommended = useMemo(() => recommendTier(project), [project]);
  const sources = useMemo(() => {
    const placed = derive(project, project.tier);
    const seen = new Map<string, { name: string; kind: string; stack: string }>();
    for (const section of [...placed.main, ...placed.appendix]) {
      for (const effect of section.effects) {
        const record = resolveRecord(effect.effectId, effect.effectVersion);
        if (!record || seen.has(record.skill.url)) continue;
        seen.set(record.skill.url, { name: record.skill.name, kind: record.skill.kind, stack: record.skill.stack });
      }
    }
    return [...seen.values()];
  }, [project]);
  const [other, setOther] = useState<VariantId>(project.variant === "lean" ? "standard" : "lean");
  const otherResult = useMemo(() => compose(project, { variant: other, tier: project.tier }), [project, other]);
  const blocked = result.blocking.length > 0;
  const [editing, setEditing] = useState(false);
  const [pastHash, setPastHash] = useState<string | null>(null);
  const lines = result.prompt.split("\n");
  const tokenRatio = Math.min(100, Math.round((result.tokenEstimate / Math.max(1, result.tokenLimit)) * 100));
  const hardCount = result.diagnostics.filter((item) => item.severity === "hard").length;
  const softCount = result.diagnostics.filter((item) => item.severity === "soft").length;

  const copy = async (text: string, label: string) => {
    if (blocked) return;
    await writeClipboard(text);
    remember(result);
    setToast(`${label} skopiowany. Hash zapisany w historii.`);
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHead kicker="Final" title="Gotowy prompt" lede="Sprawdź diagnostykę i skopiuj tekst. Hash liczy się ze snapshotu, nie z luźnego edytora." />
      {sources.length ? (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="text-sm font-medium text-fg">Źródła w tym prompcie</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {sources.map((source) => (
              <li key={source.name} className="text-sm text-muted">
                <span className="text-fg">{source.kind === "skill" ? "Skill" : "Wzorzec"} · {source.name}.</span> {source.stack}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <LivePreview project={project} />
      <ValidationPanel project={project} />
      <div className="flex gap-2 overflow-x-auto">
        {(Object.keys(VARIANT_LABEL) as VariantId[]).map((variant) => (
          <button
            key={variant}
            className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-medium ${project.variant === variant ? "bg-accent text-accent-ink" : "border border-line text-muted"}`}
            onClick={() => setVariant(variant)}
          >
            {VARIANT_LABEL[variant]}
          </button>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-3">
          {blocked ? (
            <section className="rounded-2xl border border-accent bg-surface p-4 text-sm">
              <h2 className="font-medium text-fg">Eksport zablokowany</h2>
              <p className="mt-1 text-muted">Najpierw raport walidacji. Przycisk pod spodem nie jest zepsuty. Możesz też świadomie wyeksportować mimo błędów.</p>
              <ul className="mt-3 flex flex-col gap-3">
                {result.blocking.map((item) => (
                  <li key={item.id}>
                    <p className="text-fg">{item.message}</p>
                    <p className="mt-1 text-muted">{item.suggestion}</p>
                    {item.severity === "soft" ? (
                      <Btn className="mt-2" variant="ghost" onClick={() => acceptSoft(item.id)}>
                        Akceptuję
                      </Btn>
                    ) : null}
                    {item.severity === "hard" && item.targetId ? (
                      <Btn className="mt-2" variant="ghost" onClick={() => acceptYanked(item.targetId!)}>
                        Akceptuję ryzyko yanked
                      </Btn>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="overflow-hidden rounded-2xl border border-line bg-elev">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="text-sm font-medium">Structured Prompt</h2>
              <div className="flex items-center gap-2">
                <button className="grid size-11 place-items-center rounded-lg text-muted hover:bg-surface" aria-label="Kopiuj" disabled={blocked} onClick={() => void copy(result.prompt, "Prompt")}>
                  <Copy className="size-4" />
                </button>
                <button className="min-h-11 rounded-lg px-3 text-sm text-muted hover:text-fg" onClick={() => setEditing((value) => !value)}>
                  {editing ? "Zwiń bloki" : "Edytuj bloki"}
                </button>
              </div>
            </div>
            <div className="grid max-h-[34rem] grid-cols-[2.75rem_minmax(0,1fr)] overflow-auto font-mono text-xs leading-6">
              <div className="select-none border-r border-line py-3 pr-2 text-right text-faint">
                {lines.map((_, index) => (
                  <div key={index}>{index + 1}</div>
                ))}
              </div>
              <pre className="px-4 py-3 whitespace-pre-wrap text-fg">{result.prompt}</pre>
            </div>
            <p className="border-t border-line px-4 py-2 text-right text-xs text-faint">
              {lines.length} linii · {result.prompt.length} znaków
            </p>
          </section>
          <RiskExport project={project} blocked={blocked} onChange={setExportDespiteRisk} />
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
            <Btn data-testid="copy-prompt" disabled={blocked} onClick={() => void copy(result.prompt, "Prompt")}>
              <Copy className="size-4" />
              Kopiuj prompt
            </Btn>
            <Btn variant="ghost" disabled={blocked} onClick={() => void copy(result.jsonText, "JSON")}>
              Kopiuj JSON
            </Btn>
          </div>
          <p className="flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="size-4 text-accent" />
            {blocked ? "Są blokady. Prompt nie idzie do schowka, dopóki ich nie rozwiążesz." : "Prompt jest spójny z tym stanem projektu."}
          </p>
          {editing
            ? result.blocks.map((block) => (
                <section key={block.id} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-medium">{block.title}</h2>
                    {block.edited ? (
                      <button className="min-h-11 text-sm text-accent" onClick={() => setBlock(project.variant, block.id as PromptBlockId, null)}>
                        Przywróć
                      </button>
                    ) : (
                      <Pill>Szablon</Pill>
                    )}
                  </div>
                  <textarea
                    className="min-h-36 w-full rounded-lg border border-line bg-bg p-3 font-mono text-base leading-relaxed text-fg md:text-sm"
                    value={block.body}
                    onChange={(event) => setBlock(project.variant, block.id, event.target.value)}
                  />
                </section>
              ))
            : null}
        </div>
        <aside className="flex min-w-0 flex-col gap-3">
          <Diagnostics project={project} recommended={recommended} onTier={setTier} hardCount={hardCount} softCount={softCount} />
          <MeterCard title="Budżet · szacunek" badge="±30%" value={`${result.budget.lowMs}–${result.budget.highMs} ms`} detail={`Środek ${result.budget.midpointMs} ms · JS ${result.budget.jsLowKB}–${result.budget.jsHighKB} KB`} ratio={Math.min(100, Math.round((result.budget.midpointMs / Math.max(1, project.globalConstraints.performanceBudget.maxTTIms)) * 100))} />
          <MeterCard title="Tokeny · znaki/4" badge="nie tokenizer" value={`${result.tokenEstimate} / ${result.tokenLimit}`} detail="Długość tekstu podzielona przez 4. To nie jest tokenizer modelu i nie jest kosztem API." ratio={tokenRatio} />
          <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
            <h2 className="font-medium">Hash</h2>
            <p className="mt-2 break-all font-mono text-xs text-muted">{result.promptHash}</p>
            <ul className="mt-3 space-y-1 text-muted">
              <li>katalog v{result.catalogVersion}</li>
              <li>silnik {result.engineVersion}</li>
              <li>schemat {result.schemaVersion}</li>
              <li>seed {result.seed}</li>
            </ul>
          </section>
          {project.sections.some((section) => section.status === "nice-to-have") ? (
            <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
              <h2 className="font-medium">APPENDIX</h2>
              <label className="mt-3 flex min-h-11 items-center gap-2">
                <input type="checkbox" checked={project.appendixNiceToHave} onChange={(event) => setAppendix(event.target.checked)} />
                Przenieś nice-to-have do APPENDIX
              </label>
            </section>
          ) : null}
          <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
            <h2 className="font-medium">Assety</h2>
            <p className="mt-1 text-xs leading-relaxed text-faint">Lista jest w prompcie. Nie blokuje kopiowania i nie wgrywa plików.</p>
            {result.assets.length === 0 ? <p className="mt-2 text-muted">Brak wymagań binarnych.</p> : null}
            <ul className="mt-2 space-y-2 text-muted">
              {result.assets.map((asset) => (
                <li key={asset.key}>
                  {asset.effectName}: {asset.kind}, {asset.format}, {asset.dimensions}, max {asset.maxSizeKB} KB.
                </li>
              ))}
            </ul>
            {result.assets.length > 0 ? (
              <Btn className="mt-3" variant="ghost" onClick={ackAssets}>
                Widziałem listę
              </Btn>
            ) : null}
          </section>
          <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
            <h2 className="font-medium">Trace</h2>
            <p className="mt-1 text-xs leading-relaxed text-faint">Źródło, parametry i linia nagłówka bloku w tekście powyżej.</p>
            <ul className="mt-2 max-h-64 space-y-3 overflow-auto text-xs text-muted">
              {result.trace.map((entry) => {
                const title = BLOCK_TITLE[entry.block];
                const line = lines.findIndex((row) => row.includes(title)) + 1;
                return (
                  <li key={entry.traceId + entry.fragmentHash}>
                    <span className="text-fg">{title}</span>
                    {line > 0 ? <span> · linia {line}</span> : null}
                    <span className="mt-1 block">
                      {entry.templateId} · {entry.source} · {entry.chars} zn. · {entry.fragmentHash}
                    </span>
                    <span className="mt-1 block break-all text-faint">{JSON.stringify(entry.params)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
          {project.history.length > 0 ? (
            <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">Historia</h2>
                <button className="min-h-11 text-xs text-muted" onClick={clearHistory}>
                  Wyczyść
                </button>
              </div>
              <p className="mt-1 text-xs text-faint">Ostatnie 8 wersji. Przywrócenie wraca do zapisanego układu, nie przepisuje briefu.</p>
              <ul className="mt-2 space-y-1">
                {project.history.slice(0, 8).map((entry) => (
                  <li key={entry.promptHash + entry.generatedAt} className="flex items-center gap-2">
                    <button className="min-h-11 flex-1 text-left text-xs text-muted hover:text-fg" onClick={() => setPastHash(entry.promptHash === pastHash ? null : entry.promptHash)}>
                      {entry.promptHash.slice(0, 12)} · katalog v{entry.catalogVersion} · {entry.variant}
                      {entry.promptHash === result.promptHash ? " · ten sam" : ""}
                    </button>
                    <button className="min-h-11 px-2 text-xs text-accent" onClick={() => restoreHistory(entry.promptHash)}>
                      Przywróć
                    </button>
                  </li>
                ))}
              </ul>
              {pastHash ? (
                <DiffBlocks left={project.history.find((entry) => entry.promptHash === pastHash)?.promptText ?? ""} right={result.prompt} />
              ) : null}
            </section>
          ) : null}
          <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-medium">Diff</h2>
              <select className="min-h-11 rounded-lg border border-line bg-surface-2 px-2 text-sm" value={other} onChange={(event) => setOther(event.target.value as VariantId)}>
                {(Object.keys(VARIANT_LABEL) as VariantId[])
                  .filter((variant) => variant !== project.variant)
                  .map((variant) => (
                    <option key={variant} value={variant}>
                      {VARIANT_LABEL[variant]}
                    </option>
                  ))}
              </select>
            </div>
            <DiffBlocks left={otherResult.prompt} right={result.prompt} />
          </section>
        </aside>
      </div>
    </div>
  );
}

function MeterCard({ title, badge, value, detail, ratio }: { title: string; badge: string; value: string; detail: string; ratio: number }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-medium">{title}</h2>
        <span className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">{badge}</span>
      </div>
      <p className="mt-3 font-medium text-fg">{value}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${ratio}%` }} />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-faint">{detail}</p>
    </section>
  );
}

function Diagnostics({
  project,
  recommended,
  onTier,
  hardCount,
  softCount,
}: {
  project: Project;
  recommended: Tier;
  onTier: (tier: Tier) => void;
  hardCount: number;
  softCount: number;
}) {
  const acceptSoft = useStudio((state) => state.acceptSoft);
  const acceptYanked = useStudio((state) => state.acceptYanked);
  const result = useMemo(() => compose(project), [project]);
  return (
    <section className="rounded-2xl border border-line bg-surface p-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-medium">Konflikty</h2>
        <span className="rounded-md bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">
          {hardCount} blokad · {softCount} miękkich
        </span>
      </div>
      <p className="mt-2 text-xs text-faint">Rekomendowany tier: {recommended}. To propozycja, nie przełączenie.</p>
      <div className="mt-3 flex flex-col gap-2">
        {([1, 2, 3, 4] as Tier[]).map((tier) => (
          <button
            key={tier}
            className={`min-h-11 rounded-lg border px-3 text-left text-sm ${project.tier === tier ? "border-accent text-fg" : "border-line text-muted"}`}
            onClick={() => onTier(tier)}
          >
            {TIER_LABEL[tier]}
          </button>
        ))}
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {result.diagnostics.length === 0 ? <li className="text-muted">Brak uwag.</li> : null}
        {result.diagnostics.map((item) => (
          <li key={item.id} className="rounded-xl bg-surface-2 px-3 py-3">
            <Pill tone={item.severity === "hard" ? "accent" : "muted"}>{item.severity === "hard" ? "Blokada" : item.severity === "soft" ? "Miękkie" : "Info"}</Pill>
            <p className="mt-2 text-fg">{item.message}</p>
            <p className="mt-1 text-muted">{item.suggestion}</p>
            {item.severity === "soft" && !project.softAccepted[item.id] ? (
              <Btn className="mt-2" variant="ghost" onClick={() => acceptSoft(item.id)}>
                Akceptuję
              </Btn>
            ) : null}
            {item.severity === "soft" && project.softAccepted[item.id] ? <p className="mt-2 text-xs text-faint">Zaakceptowane.</p> : null}
            {item.severity === "hard" && item.targetId ? (
              <Btn className="mt-2" variant="ghost" onClick={() => acceptYanked(item.targetId!)}>
                Akceptuję ryzyko yanked
              </Btn>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-faint">{result.degradationNote}</p>
    </section>
  );
}

function DiffBlocks({ left, right }: { left: string; right: string }) {
  const lines = diffLines(left, right).filter((line) => line.op !== "eq");
  if (lines.length === 0) return <p className="mt-2 text-muted">Brak różnic w tekście.</p>;
  const shown = lines.slice(0, 80);
  return (
    <pre className="mt-2 max-h-72 overflow-auto font-mono text-xs leading-relaxed">
      {shown.map((line, index) => (
        <div key={`${line.op}-${index}`} className={line.op === "add" ? "text-accent" : "text-faint"}>
          {line.op === "add" ? "+ " : "− "}
          {line.text}
        </div>
      ))}
      {lines.length > shown.length ? <div className="text-muted">… {lines.length - shown.length} linii więcej</div> : null}
    </pre>
  );
}

function ValidationPanel({ project }: { project: Project }) {
  const findings = useMemo(() => validateProject(project), [project]);
  const estimate = useMemo(() => transferEstimate(project), [project]);
  const [tab, setTab] = useState<"error" | "warning" | "info">("error");
  const [pasted, setPasted] = useState("");
  const [audited, setAudited] = useState<ReturnType<typeof auditPrompt> | null>(null);
  const visible = findings.filter((item) => item.weight === tab);
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="text-sm font-medium text-fg">Walidacja przed eksportem</h2>
      <p className="mt-1 text-sm text-muted">Błędy blokują kopiowanie. Ostrzeżenia zostają w raporcie. Kreator nie wybiera za ciebie adresu ani przedmiotu.</p>
      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>Transfer · szacunek ±30%</span>
          <span>
            {estimate.total} / {estimate.budget} KB
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-bg" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(estimate.percent, 100)} aria-label="Budżet transferu">
          <div className={`h-full ${estimate.tone === "red" ? "bg-accent" : estimate.tone === "yellow" ? "bg-accent/70" : "bg-fg"}`} style={{ width: `${Math.min(estimate.percent, 100)}%` }} />
        </div>
        <p className="mt-2 text-xs text-faint">
          Pliki {estimate.images} KB · JS {estimate.js} KB · HTML {estimate.html} KB · CSS {estimate.css} KB · razem {estimate.total} KB. Requesty {estimate.requests}. DOM {estimate.domNodes}. LCP {estimate.lcpMs} ms. CLS {estimate.cls}. Szacunek ±30%, nie pomiar.
        </p>
      </div>
      <div className="mt-3 flex gap-2">
        {(["error", "warning", "info"] as const).map((weight) => (
          <button key={weight} type="button" className={`min-h-11 rounded-lg px-3 text-sm ${tab === weight ? "bg-accent text-accent-ink" : "text-muted"}`} onClick={() => setTab(weight)}>
            {weight === "error" ? "Błędy" : weight === "warning" ? "Ostrzeżenia" : "Info"} {findings.filter((item) => item.weight === weight).length}
          </button>
        ))}
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {visible.length === 0 ? <li className="text-sm text-muted">Nic w tej zakładce.</li> : null}
        {visible.map((item) => (
          <li key={item.id}>
            <p className="text-sm text-fg">
              {item.id} · {item.section}
            </p>
            <p className="text-sm text-muted">{item.message}</p>
            <p className="text-sm text-faint">{item.suggestion}</p>
          </li>
        ))}
      </ul>
      <h3 className="mt-4 text-sm font-medium">Audyt wklejonego promptu</h3>
      <textarea className="mt-2 min-h-28 w-full rounded-lg border border-line bg-bg p-3 text-sm" value={pasted} onChange={(event) => setPasted(event.target.value)} placeholder="Wklej istniejący prompt" />
      <Btn className="mt-2" variant="ghost" onClick={() => setAudited(auditPrompt(pasted))}>
        Sprawdź prompt
      </Btn>
      {audited ? (
        <ul className="mt-3 flex flex-col gap-2">
          {audited.length === 0 ? <li className="text-sm text-muted">Brak kodów V-* w tym tekście.</li> : null}
          {audited.map((item) => (
            <li key={item.id} className="text-sm text-muted">
              <span className="text-fg">{item.id}</span> {item.message}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function RiskExport({ blocked, onChange }: { project: Project; blocked: boolean; onChange: (value: boolean) => void }) {
  const [box, setBox] = useState(false);
  const [word, setWord] = useState("");
  if (!blocked) return null;
  const allow = (checked: boolean, phrase: string) => onChange(checked && riskWordOk(phrase));
  return (
    <fieldset className="rounded-2xl border border-line p-4">
      <legend className="px-1 text-sm font-medium text-fg">Eksport mimo błędów</legend>
      <label className="mt-2 flex min-h-11 items-center gap-2 text-sm text-fg">
        <input
          type="checkbox"
          checked={box}
          onChange={(event) => {
            setBox(event.target.checked);
            allow(event.target.checked, word);
          }}
        />
        Rozumiem ryzyko
      </label>
      <label className="mt-2 flex flex-col gap-2 text-sm text-fg">
        Wpisz RYZYKO
        <input
          className="min-h-11 rounded-lg border border-line bg-bg px-3"
          value={word}
          autoComplete="off"
          onChange={(event) => {
            setWord(event.target.value);
            allow(box, event.target.value);
          }}
        />
      </label>
      <p className="mt-2 text-sm text-muted">Przycisk kopiowania zostaje wyłączony, dopóki hasło nie brzmi dokładnie RYZYKO. Wtedy prompt dostaje sekcję KNOWN ISSUES.</p>
    </fieldset>
  );
}
