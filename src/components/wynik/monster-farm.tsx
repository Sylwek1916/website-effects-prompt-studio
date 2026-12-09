import { useEffect, useRef } from "react";

const FRAMES = [
  { src: "/kadry/01.jpg", name: "Kadr 1" },
  { src: "/kadry/02.jpg", name: "Kadr 2" },
  { src: "/kadry/03.jpg", name: "Kadr 3" },
  { src: "/kadry/04.jpg", name: "Kadr 4" },
  { src: "/kadry/05.jpg", name: "Kadr 5" },
  { src: "/kadry/06.jpg", name: "Kadr 6" },
];

function useQuiet() {
  const quiet = useRef(false);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 767px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      quiet.current = narrow.matches || reduce.matches;
    };
    sync();
    narrow.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    return () => {
      narrow.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
    };
  }, []);
  return quiet;
}

function Liquid({ src, alt }: { src: string; alt: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const quiet = useQuiet();
  const pos = useRef({ x: -9999, y: -9999, tx: -9999, ty: -9999 });

  useEffect(() => {
    const image = new Image();
    image.src = src;
    let raf = 0;
    const draw = () => {
      const node = canvas.current;
      const box = wrap.current;
      if (!node || !box || !image.complete || image.naturalWidth === 0) return;
      const width = box.clientWidth;
      const height = box.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      node.width = Math.max(1, Math.round(width * dpr));
      node.height = Math.max(1, Math.round(height * dpr));
      const ctx = node.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pointer = pos.current;
      if (quiet.current || pointer.x < 0) {
        ctx.drawImage(image, 0, 0, width, height);
        return;
      }
      const tiles = 26;
      const radius = 180;
      for (let y = 0; y < tiles; y += 1) {
        for (let x = 0; x < tiles; x += 1) {
          const cx = ((x + 0.5) / tiles) * width;
          const cy = ((y + 0.5) / tiles) * height;
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy);
          let ox = 0;
          let oy = 0;
          if (dist < radius && dist > 0.001) {
            const fall = (1 - dist / radius) ** 2;
            ox = (dx / dist) * fall * 34;
            oy = (dy / dist) * fall * 34;
          }
          ctx.drawImage(
            image,
            Math.max(0, (x / tiles) * image.naturalWidth + (ox * image.naturalWidth) / width),
            Math.max(0, (y / tiles) * image.naturalHeight + (oy * image.naturalHeight) / height),
            image.naturalWidth / tiles,
            image.naturalHeight / tiles,
            (x / tiles) * width,
            (y / tiles) * height,
            width / tiles + 0.75,
            height / tiles + 0.75,
          );
        }
      }
    };
    const tick = () => {
      const pointer = pos.current;
      pointer.x += (pointer.tx - pointer.x) * 0.28;
      pointer.y += (pointer.ty - pointer.y) * 0.28;
      draw();
      if (Math.hypot(pointer.tx - pointer.x, pointer.ty - pointer.y) > 0.6) raf = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (quiet.current) return;
      const box = wrap.current?.getBoundingClientRect();
      if (!box) return;
      pos.current.tx = event.clientX - box.left;
      pos.current.ty = event.clientY - box.top;
      if (pos.current.x < 0) {
        pos.current.x = pos.current.tx;
        pos.current.y = pos.current.ty;
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const leave = () => {
      pos.current.tx = -4000;
      pos.current.ty = -4000;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    image.onload = draw;
    const node = wrap.current;
    node?.addEventListener("pointermove", move);
    node?.addEventListener("pointerleave", leave);
    window.addEventListener("resize", draw);
    return () => {
      cancelAnimationFrame(raf);
      node?.removeEventListener("pointermove", move);
      node?.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", draw);
    };
  }, [quiet, src]);

  return (
    <div ref={wrap} className="liquid">
      <img src={src} alt={alt} />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

function Spiral() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 767px)");
    const onScroll = () => {
      const node = track.current;
      const board = stage.current;
      if (!node || !board) return;
      if (reduce.matches || narrow.matches) {
        board.style.setProperty("--turn", "0");
        return;
      }
      const rect = node.getBoundingClientRect();
      const distance = Math.max(1, node.offsetHeight - window.innerHeight);
      const passed = Math.min(distance, Math.max(0, -rect.top));
      board.style.setProperty("--turn", String(passed / distance));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={track} className="spiral-track">
      <div ref={stage} className="spiral-stage" style={{ ["--turn" as string]: 0 }}>
        <div className="spiral" data-effect="spiral-gallery">
          {FRAMES.map((frame, index) => {
            const angle = (index / FRAMES.length) * Math.PI * 2;
            const radius = 28 + index * 22;
            return (
              <img
                key={frame.src}
                src={frame.src}
                alt=""
                style={{
                  ["--x" as string]: `${Math.cos(angle) * radius}px`,
                  ["--y" as string]: `${Math.sin(angle) * radius}px`,
                }}
              />
            );
          })}
        </div>
        <p className="spiral-note">Lista kadrów jest nawigacją. Spirala jest tylko ozdobą.</p>
      </div>
    </div>
  );
}

export function MonsterFarm() {
  useEffect(() => {
    const marks: Array<[string, string]> = [
      ["liquid-distortion", " effect:liquid-distortion@1.0.0 "],
      ["spiral-gallery", " effect:spiral-gallery@1.0.0 "],
    ];
    const nodes = marks.flatMap(([id, text]) => {
      const host = document.querySelector(`[data-effect="${id}"]`);
      if (!host) return [];
      const comment = document.createComment(text);
      host.appendChild(comment);
      return [comment];
    });
    return () => {
      for (const comment of nodes) comment.remove();
    };
  }, []);

  return (
    <div className="farm">
      <style>{css}</style>
      <p className="chrome">
        Podgląd promptu, nie część strony. Galeria jest w appendixie, więc nie wchodzi do budowy. Kadry są zastępcze: checklista była pusta.
        <a href="/">Wróć do kreatora</a>
      </p>
      <article>
        <section className="hero" data-effect="liquid-distortion">
          <p className="brand">Monster farm</p>
          <h1>Monster farm</h1>
          <Liquid src="/kadry/01.jpg" alt="Kadr w spoczynku" />
          <Spiral />
          <ul className="linear">
            {FRAMES.map((frame) => (
              <li key={frame.src}>
                <a href={frame.src}>
                  <img src={frame.src} alt={frame.name} />
                  <span>{frame.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className="band">
          <h2>O nas</h2>
        </section>
        <section className="band">
          <h2>Kontakt</h2>
        </section>
      </article>
      {/* effect:liquid-distortion@1.0.0 */}
      {/* effect:spiral-gallery@1.0.0 */}
    </div>
  );
}

const css = `
.farm {
  min-height: 100vh;
  background: #0c0c0c;
  color: #f3f3f3;
  font-family: system-ui, sans-serif;
  font-weight: 500;
  font-size: 1.25rem;
}
.chrome {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
  justify-content: space-between;
  margin: 0;
  padding: 8px 16px;
  background: #141414;
  color: #a3a3a3;
  font-size: 0.8rem;
  line-height: 1.4;
  font-weight: 500;
}
.chrome a {
  color: #ff6b35;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
}
.hero, .band {
  padding: 32px 16px;
}
.brand {
  margin: 0 0 8px;
  color: #ff6b35;
  font-size: 0.8rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 600;
}
h1, h2 {
  margin: 0;
  font-family: system-ui, sans-serif;
  font-weight: 600;
  color: #f3f3f3;
}
h1 { font-size: 2.441rem; letter-spacing: -0.03em; }
h2 { font-size: 1.953rem; }
.liquid {
  position: relative;
  margin-top: 24px;
  overflow: hidden;
  background: #0c0c0c;
  aspect-ratio: 16 / 10;
}
.liquid img, .liquid canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.liquid canvas { display: none; }
@media (min-width: 768px) {
  .hero, .band { padding: 48px 32px; }
  .liquid canvas { display: block; }
  .farm { cursor: default; }
}
@media (prefers-reduced-motion: reduce) {
  .liquid canvas { display: none; }
  .spiral { display: none; }
}
.spiral-track { margin-top: 32px; }
.spiral-stage { position: relative; }
.spiral {
  display: none;
}
.spiral-note {
  display: none;
  margin: 16px 0 0;
  color: #a3a3a3;
  font-size: 0.8rem;
}
@media (min-width: 768px) and (prefers-reduced-motion: no-preference) {
  .spiral-track { height: 180vh; }
  .spiral-stage {
    position: sticky;
    top: 0;
    height: 100vh;
    display: grid;
    place-items: center;
  }
  .spiral {
    display: block;
    position: relative;
    width: min(70vh, 640px);
    height: min(70vh, 640px);
    transform: rotate(calc(var(--turn) * 360deg));
  }
  .spiral img {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 112px;
    height: 112px;
    margin: -56px 0 0 -56px;
    object-fit: cover;
    transform: translate(var(--x), var(--y)) rotate(calc(var(--turn) * -360deg));
  }
  .spiral-note { display: block; position: absolute; bottom: 24px; left: 32px; }
}
.linear {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin: 24px 0 0;
  padding: 0;
  list-style: none;
}
@media (min-width: 768px) {
  .linear { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
.linear a {
  display: block;
  color: inherit;
  text-decoration: none;
}
.linear img {
  width: 100%;
  aspect-ratio: 1;
  object-fit: cover;
  display: block;
}
.linear span {
  display: block;
  margin-top: 8px;
  color: #a3a3a3;
  font-size: 0.8rem;
}
.linear a:focus-visible {
  outline: 2px solid #ff6b35;
  outline-offset: 2px;
}
.band {
  border-top: 1px solid #a3a3a3;
  min-height: 28vh;
}
`;
