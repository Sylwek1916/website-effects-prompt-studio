import { useMemo } from "react";
import { checkFeedback, compose } from "@/lib/studio/engine";
import { useStudio } from "@/lib/studio/store";
import type { Project } from "@/lib/studio/types";
import { Btn, PageHead } from "./ui";

export function VerifyView({ project }: { project: Project }) {
  const setCode = useStudio((state) => state.setFeedbackCode);
  const setManual = useStudio((state) => state.setManualAc);
  const save = useStudio((state) => state.saveFeedback);
  const setToast = useStudio((state) => state.setToast);
  const result = useMemo(() => compose(project), [project]);
  const rows = useMemo(() => checkFeedback(project.feedbackCode, result, project.manualAc), [project.feedbackCode, project.manualAc, result]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHead kicker="Weryfikacja" title="Weryfikacja kodu" lede="Atrybut musi być w tagu, nie w komentarzu. Ruch wymaga @media (prefers-reduced-motion). Lighthouse zostaje ręczny." />
      <textarea
        className="min-h-64 w-full rounded-xl border border-line bg-surface p-3 font-mono text-base text-fg md:text-sm"
        placeholder="Wklej HTML albo komponent"
        value={project.feedbackCode}
        onChange={(event) => setCode(event.target.value)}
      />
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.id} className="rounded-xl border border-line bg-surface px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-fg">
                {row.id} · {row.pass ? "pass" : "fail"}
              </span>
              {row.auto ? null : (
                <label className="flex min-h-11 items-center gap-2 text-muted">
                  <input type="checkbox" checked={Boolean(project.manualAc[row.id])} onChange={(event) => setManual(row.id, event.target.checked)} />
                  Spełnione ręcznie
                </label>
              )}
            </div>
            <p className="mt-1 text-muted">{row.detail}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Btn
          onClick={() => {
            save(result.promptHash, rows.map(({ id, pass, detail }) => ({ id, pass, detail })));
            setToast(rows.every((row) => row.pass) ? "Wszystkie kryteria pass. Status: zweryfikowany." : "Wynik zapisany. Zostały fail.");
          }}
        >
          Zapisz wynik
        </Btn>
      </div>
      <section className="rounded-xl border border-line bg-elev p-4 text-sm text-muted">
        <h2 className="font-medium text-fg">Kryteria w tym prompcie</h2>
        <pre className="mt-2 overflow-auto font-mono text-xs leading-relaxed">{result.acceptance.map((item) => item.yaml).join("\n")}</pre>
      </section>
    </div>
  );
}
