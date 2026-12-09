import type { Cost, Intensity } from "@/lib/studio/types";

const ART: Record<string, string> = {
  "exploded-view": "/effects/exploded-view.jpg",
  "venom-button": "/effects/venom-button.jpg",
  "particle-portrait": "/effects/particle-portrait.jpg",
  "before-after-hero": "/effects/before-after-hero.jpg",
  "liquid-distortion": "/effects/liquid-distortion.jpg",
  "spiral-gallery": "/effects/spiral-gallery.jpg",
  "image-accordion": "/effects/image-accordion.jpg",
  "ascii-animation": "/effects/ascii-animation.jpg",
  "parallax-3d": "/effects/parallax-3d.jpg",
  "dither-explosion": "/effects/dither-explosion.jpg",
};

export const EFFECT_LINE: Record<string, string> = {
  "exploded-view": "Dobry do dem produktu i warstw technicznych.",
  "venom-button": "Mocne CTA. Wypełnienie wraca do przycisku.",
  "particle-portrait": "Portret, storytelling, sekcja hero.",
  "before-after-hero": "Pokazuje zmianę, wynik i różnicę.",
  "liquid-distortion": "Tło i głębia. Jedno pole, bez drugiego shadera.",
  "spiral-gallery": "Galeria prowadzona scrollem, lista zostaje w DOM.",
  "image-accordion": "Karty i warstwy UI. Jeden otwarty panel.",
  "ascii-animation": "Znakowy kadr. Oryginał zostaje czytelny.",
  "parallax-3d": "Kilka planów, mały offset, bez orbity.",
  "dither-explosion": "Jedno rozsypanie, potem nieruchomy kadr.",
};

export function effectArt(id: string) {
  return ART[id] ?? "/effects/exploded-view.jpg";
}

export function Mark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <g fill="currentColor">
        <rect x="10.15" y="1.2" width="3.7" height="21.6" rx="1.85" />
        <rect x="10.15" y="1.2" width="3.7" height="21.6" rx="1.85" transform="rotate(45 12 12)" />
        <rect x="10.15" y="1.2" width="3.7" height="21.6" rx="1.85" transform="rotate(90 12 12)" />
        <rect x="10.15" y="1.2" width="3.7" height="21.6" rx="1.85" transform="rotate(135 12 12)" />
      </g>
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5 text-left">
      <Mark className="size-8 text-accent" />
      <span>
        <span className="block font-display text-lg leading-none font-medium text-fg">Effects</span>
        <span className="mt-1 block text-[10px] font-semibold tracking-kicker text-accent uppercase">Prompt Studio</span>
      </span>
    </span>
  );
}

const BARS: Record<Intensity, number> = { subtle: 3, standard: 5, strong: 8 };

export function IntensityMeter({ level }: { level: Intensity }) {
  const on = BARS[level];
  return (
    <span className="flex gap-1" aria-hidden>
      {Array.from({ length: 8 }, (_, index) => (
        <span key={index} className={`h-1.5 w-3.5 rounded-full ${index < on ? "bg-accent" : "bg-line"}`} />
      ))}
    </span>
  );
}

export function CostBadge({ cost }: { cost: Cost }) {
  const label = cost === "low" ? "Low" : cost === "medium" ? "Medium" : "High";
  return <span className="inline-flex items-center gap-1 rounded-md bg-accent/15 px-2 py-0.5 text-xs font-semibold text-accent">{label}</span>;
}
