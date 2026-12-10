import { useEffect, useMemo, useRef, useState } from "react";
import { encodeShare, previewDocument, previewModel } from "@/lib/studio/preview";
import { useStudio } from "@/lib/studio/store";
import type { Project } from "@/lib/studio/types";
import { Btn } from "./ui";

export function LivePreview({ project }: { project: Project }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const model = useMemo(() => previewModel(project), [project]);
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "weps-preview-ready") setReady(true);
    };
    window.addEventListener("message", onMessage);
    const timer = window.setTimeout(() => setFailed(true), 5000);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      frame.current?.contentWindow?.postMessage({ type: "weps-preview", model }, "*");
      setFailed(false);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [model, ready]);

  const download = () => {
    const save = (html: string, name: string) => {
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      URL.revokeObjectURL(url);
    };
    if (project.combinationOrigin?.id === "czesci-samochodowe") {
      void fetch("/czesci.html")
        .then((response) => response.text())
        .then((html) => save(html, "index.html"))
        .catch(() => save(previewDocument(model), "index.html"));
      return;
    }
    const safe = project.metadata.name.replace(/[^\w\dąćęłńóśźżĄĆĘŁŃÓŚŹŻ -]+/g, "").trim() || "index";
    save(previewDocument(model), `${safe}.html`);
  };

  const share = async () => {
    const code = encodeShare(model);
    if (!code || code.length > 6000) {
      useStudio.getState().setToast("Ten podgląd jest za duży na link. Pobierz HTML.");
      return;
    }
    const url = `${window.location.origin}/podglad?stan=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      useStudio.getState().setToast("Link podglądu skopiowany. Otwiera ten sam układ, bez zapisu projektu.");
    } catch {
      useStudio.getState().setToast(url);
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-fg">Podgląd</h2>
        <div className="flex gap-2">
          <button className={`min-h-11 rounded-lg px-3 text-sm ${width === "desktop" ? "bg-accent text-accent-ink" : "text-muted"}`} onClick={() => setWidth("desktop")}>
            Desktop
          </button>
          <button className={`min-h-11 rounded-lg px-3 text-sm ${width === "mobile" ? "bg-accent text-accent-ink" : "text-muted"}`} onClick={() => setWidth("mobile")}>
            Mobile
          </button>
          <Btn variant="ghost" onClick={() => void share()}>
            Kopiuj link
          </Btn>
          <Btn variant="ghost" onClick={download}>
            Pobierz HTML
          </Btn>
        </div>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-faint">Ramka nie czyta pamięci przeglądarki. Rysuje tylko znane efekty z tego projektu, nie dowolny kod.</p>
      {failed && !ready ? <p className="mt-3 text-sm text-accent">Podgląd się nie załadował. Odśwież stronę.</p> : null}
      <div className={width === "mobile" ? "relative mx-auto mt-3 w-[390px] max-w-full" : "relative mt-3"}>
        {!ready ? <div className="absolute inset-0 animate-pulse rounded-xl bg-surface-2" aria-hidden /> : null}
        <iframe ref={frame} title="Podgląd strony" sandbox="allow-scripts" src="/podglad" className={`h-[32rem] w-full rounded-xl border border-line bg-bg ${ready ? "" : "opacity-0"}`} />
      </div>
    </section>
  );
}
