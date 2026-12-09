import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { decodeShare, sanitizePreview, type PreviewModel } from "@/lib/studio/preview";

export const Route = createFileRoute("/podglad")({
  component: PreviewPage,
  head: () => ({ meta: [{ title: "Podgląd" }] }),
});

function PreviewPage() {
  const [model, setModel] = useState<PreviewModel | null>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const stan = new URLSearchParams(window.location.search).get("stan");
    if (stan) {
      const shared = decodeShare(stan);
      if (!shared) setBroken(true);
      else {
        setBroken(false);
        setModel(shared);
      }
    }
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== "weps-preview") return;
      const next = sanitizePreview(event.data.model);
      if (!next) {
        setBroken(true);
        return;
      }
      setBroken(false);
      setModel(next);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "weps-preview-ready" }, "*");
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (broken) return <p className="p-6 text-sm text-muted">Podgląd dostał nieczytelny układ. Wróć do promptu i spróbuj jeszcze raz.</p>;
  if (!model) return <p className="p-6 text-sm text-muted">Czekam na projekt z kreatora.</p>;

  return (
    <div style={{ background: model.background, color: model.foreground }} className="min-h-screen">
      {model.sections.length === 0 ? <p className="p-6 text-sm">Dodaj efekt, żeby zobaczyć podgląd.</p> : null}
      {model.sections.map((section, index) => (
        <section key={`${section.type}-${index}`} className="border-b border-white/10 px-5 py-7">
          <p className="text-[11px] tracking-kicker text-current/60 uppercase">{section.type}</p>
          <h2 className="mt-2 text-xl font-semibold">{section.copy}</h2>
          {section.effects.length === 0 ? <p className="mt-3 text-sm opacity-70">Ta sekcja nie ma efektu w tym tierze.</p> : null}
          {section.effects.map((id) => (
            <div key={id} data-effect={id} className={`fx fx-${id} mt-3 min-h-24 rounded-2xl`} style={{ ["--accent" as string]: model.accent }} />
          ))}
        </section>
      ))}
      <style>{`
        .fx-exploded-view { background: linear-gradient(#2a2a2e,#2a2a2e) 20% 30%/60% 16px no-repeat, linear-gradient(#3a3a40,#3a3a40) 28% 52%/44% 16px no-repeat, linear-gradient(var(--accent),var(--accent)) 36% 74%/28% 16px no-repeat; }
        .fx-before-after-hero { background: linear-gradient(90deg,#1c1c20 50%, var(--accent) 50%); }
        .fx-liquid-distortion { background: radial-gradient(circle at 30% 40%, var(--accent), transparent 55%), #16161a; }
        .fx-venom-button { width: 140px; background: var(--accent); border-radius: 999px; }
        .fx-spiral-gallery { background: repeating-linear-gradient(135deg,#1c1c20 0 18px, var(--accent) 18px 20px); }
        .fx-particle-portrait { background: radial-gradient(circle, var(--accent) 1px, transparent 1.5px) 0 0/14px 14px, #16161a; }
        .fx-image-accordion { background: linear-gradient(90deg, var(--accent) 0 46%, transparent 46% 50%, #2a2a2e 50% 100%); }
        .fx-ascii-animation { background: #111; box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.15); }
        .fx-parallax-3d { background: linear-gradient(var(--accent), var(--accent)) 16% 30%/70% 40% no-repeat, #121214; }
        .fx-dither-explosion { background: repeating-conic-gradient(#111 0% 25%, var(--accent) 0% 50%) 0 0/12px 12px; }
      `}</style>
    </div>
  );
}
