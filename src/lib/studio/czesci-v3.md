# Website Effects Prompt — v5 (pełna naprawa czesi.html)
# promptHash: TBD-on-build
# catalogVersion: 5
# engineVersion: 1.5.0
# schemaVersion: 1.3
# seed: 0
# tier: 1
# variant: complete-repair
# Bazuje na: a800604acf22fb2822c6788a6f8e7d897444ad910d789be2f19b04a727419237 + v3 + v4
# Zakres: uzupełnienie istniejącego szkieletu czesi.html o pełną warstwę wizualną, semantyczną i interakcyjną.
# Zero nowych treści poza tym, co już jest. Wszystkie decyzje podjęte.

## 1. PROJEKT + CEL
Nazwa: Części samochodowe
Tryb: from-combination → complete-repair
Cel: Naprawić istniejący plik czesi.html (obecnie goły HTML z tekstem) do kompletnej, dostępnej, ostylowanej strony z trzema efektami w wariantach statycznych/CSS.
Język UI: polski. `lang="pl"`. Zero tekstu angielskiego.
Stack: HTML5 + CSS (custom properties) + vanilla JS ≤ 4 KB. Zero WebGL, zero three.js, zero bibliotek, zero zewnętrznych requestów.

## 2. ZACHOWANIE ISTNIEJĄCEJ TREŚCI (nienaruszalne)
Poniższe teksty MUSZĄ pozostać verbatim, w tej samej kolejności, bez zmian:
- H1: „Klocki, filtry i zawieszenie. Jedna część, jedno zdjęcie. Bez wymyślonej oceny.”
- Lista elementów: „Tarcza hamulcowa”, „Klocek hamulcowy”, „Zacisk”, „Prowadnica”, „Śruba mocująca”.
- H2 gallery: „Cztery grupy: hamulce, filtry, oleje, zawieszenie. Podpis to nazwa grupy.”
- H2 cta: „Zapytaj, której części szukasz. Numer części podaje klient.”
- Etykieta CTA: „Zapytaj o część”
- Adres: `mailto:kontakt@czescisamochodowe.pl`
Wszystko inne jest DODAWANE, nie zastępowane.

## 3. DOCELOWA STRUKTURA DOKUMENTU

```html
<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Części samochodowe — hamulce, filtry, oleje, zawieszenie</title>
  <meta name="description" content="Sklep z częściami samochodowymi: hamulce, filtry, oleje, zawieszenie. Zapytaj o konkretną część.">
  <meta name="theme-color" content="#0c0c0c">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%230c0c0c'/%3E%3Ccircle cx='16' cy='16' r='10' fill='none' stroke='%23ff6b35' stroke-width='2'/%3E%3C/svg%3E">
  <style>/* sekcja 4 */</style>
</head>
<body id="top">
  <header class="site-header">…</header>
  <main>
    <section id="hero">…</section>
    <section id="gallery">…</section>
    <section id="cta">…</section>
  </main>
  <footer class="site-footer">…</footer>
  <script defer>/* sekcja 5 */</script>
</body>
</html>
```

## 4. CSS — KOMPLET (wstrzyknąć do `<style>`)

```css
:root {
  --bg: #0c0c0c;
  --fg: #f3f3f3;
  --primary: #f3f3f3;
  --secondary: #a3a3a3;
  --accent: #ff6b35;
  --surface: #1a1a1a;
  --border-color: #262626;

  --font-heading: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-body: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --fs-h1: 3.052rem;
  --fs-h2: 2.441rem;
  --fs-h3: 1.953rem;
  --fs-body: 1rem;
  --fs-small: 0.8rem;
  --weight-regular: 500;
  --weight-bold: 600;
  --lh-tight: 1.15;
  --lh-body: 1.5;

  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-5: 48px;
  --space-6: 64px;
  --space-7: 96px;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;

  --border: 1px solid var(--border-color);

  --focus-width: 2px;
  --focus-offset: 2px;
  --focus-color: var(--accent);

  --dur: 220ms;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);

  --max-width: 1200px;
}

*, *::before, *::after { box-sizing: border-box; }
html { font-size: 16px; -webkit-text-size-adjust: 100%; }
body {
  margin: 0;
  font-family: var(--font-body);
  font-size: var(--fs-body);
  font-weight: var(--weight-regular);
  line-height: var(--lh-body);
  background: var(--bg);
  color: var(--fg);
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3 {
  font-family: var(--font-heading);
  font-weight: var(--weight-bold);
  line-height: var(--lh-tight);
  margin: 0 0 var(--space-3);
  color: var(--fg);
}
h1 { font-size: var(--fs-h1); letter-spacing: -0.02em; }
h2 { font-size: var(--fs-h2); letter-spacing: -0.01em; }
h3 { font-size: var(--fs-h3); }
p { margin: 0 0 var(--space-2); }
a { color: var(--fg); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
a:hover { color: var(--accent); }
:focus-visible {
  outline: var(--focus-width) solid var(--focus-color);
  outline-offset: var(--focus-offset);
  border-radius: var(--radius-sm);
}
ul, ol { padding-left: var(--space-3); }

/* layout */
.site-header,
main > section,
.site-footer {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: var(--space-5) var(--space-3);
}
.site-header {
  display: flex;
  align-items: center;
  padding-top: var(--space-3);
  padding-bottom: var(--space-3);
  border-bottom: var(--border);
}
.brand {
  font-weight: var(--weight-bold);
  font-size: var(--fs-body);
  color: var(--fg);
  text-decoration: none;
}
.brand:hover { color: var(--accent); }

/* hero */
#hero { padding-top: var(--space-6); }
.exploded-view__figure {
  margin: var(--space-4) 0;
  max-width: 560px;
}
.exploded-view__figure svg {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 1;
  background: var(--surface);
  border: var(--border);
  border-radius: var(--radius-lg);
}
.exploded-view__figure figcaption {
  margin-top: var(--space-2);
  font-size: var(--fs-small);
  color: var(--secondary);
}
.exploded-view__subtitle {
  font-size: var(--fs-h3);
  margin-top: var(--space-4);
}
.exploded-view__layers {
  color: var(--secondary);
}
.exploded-view__layers li {
  padding: var(--space-1) 0;
  border-bottom: var(--border);
}
.exploded-view__layers li:last-child { border-bottom: none; }

/* gallery — akordeon CSS-only */
.image-accordion__panels {
  list-style: none;
  padding: 0;
  margin: var(--space-4) 0 0;
  display: flex;
  gap: var(--space-2);
  flex-direction: column;
}
.image-accordion__panel {
  background: var(--surface);
  border: var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
}
.image-accordion__trigger {
  all: unset;
  display: block;
  width: 100%;
  padding: var(--space-3);
  cursor: pointer;
  color: var(--fg);
  box-sizing: border-box;
}
.image-accordion__trigger h3 {
  margin: 0;
  font-size: var(--fs-h3);
}
.image-accordion__trigger:hover { color: var(--accent); }
.image-accordion__content {
  padding: 0 var(--space-3) var(--space-3);
  color: var(--secondary);
}
.image-accordion__panel[data-open="true"] { border-color: var(--accent); }
.image-accordion__panel[data-open="true"] .image-accordion__content { display: block; }
.image-accordion__panel[data-open="false"] .image-accordion__content { display: none; }

@media (min-width: 768px) {
  .image-accordion__panels {
    flex-direction: row;
    align-items: stretch;
    min-height: 320px;
  }
  .image-accordion__panel {
    flex: 1 1 0;
    transition: flex-grow var(--dur) var(--ease);
  }
  .image-accordion__panel[data-open="true"] { flex-grow: 3; }
}

/* cta */
.venom-button__control {
  display: inline-block;
  padding: var(--space-2) var(--space-4);
  margin-top: var(--space-3);
  background: var(--accent);
  color: var(--bg);
  font-weight: var(--weight-bold);
  font-size: var(--fs-body);
  text-decoration: none;
  border-radius: var(--radius-md);
  border: 2px solid var(--accent);
  transition: transform var(--dur) var(--ease), background var(--dur) var(--ease);
}
.venom-button__control:hover,
.venom-button__control:focus-visible {
  background: var(--fg);
  color: var(--bg);
  border-color: var(--fg);
}
.venom-button__control:active { transform: translateY(1px); }

/* footer */
.site-footer {
  border-top: var(--border);
  font-size: var(--fs-small);
  color: var(--secondary);
  padding-top: var(--space-4);
  padding-bottom: var(--space-4);
}
.site-footer a { color: var(--fg); }

/* mobile */
@media (max-width: 767px) {
  :root { --fs-h1: 2.441rem; --fs-h2: 1.953rem; }
  .venom-button__control { display: block; text-align: center; width: 100%; }
}

/* reduced motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition: none !important;
    animation: none !important;
    scroll-behavior: auto !important;
  }
}
```

## 5. JAVASCRIPT — KOMPLET (wstrzyknąć do `<script defer>`)

```js
(function () {
  'use strict';
  var panels = document.querySelectorAll('.image-accordion__panel');
  if (!panels.length) return;

  function setOpen(target, open) {
    target.setAttribute('data-open', open ? 'true' : 'false');
    var btn = target.querySelector('.image-accordion__trigger');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function closeAll(except) {
    panels.forEach(function (p) {
      if (p !== except) setOpen(p, false);
    });
  }

  // mobile: wszystkie otwarte domyślnie
  var mq = window.matchMedia('(max-width: 767px)');
  function applyMobile() {
    panels.forEach(function (p) {
      setOpen(p, mq.matches);
      var btn = p.querySelector('.image-accordion__trigger');
      if (btn) btn.setAttribute('aria-expanded', mq.matches ? 'true' : 'false');
      if (mq.matches) {
        var c = p.querySelector('.image-accordion__content');
        if (c) c.style.display = 'block';
      } else {
        var c2 = p.querySelector('.image-accordion__content');
        if (c2) c2.style.display = '';
      }
    });
  }
  applyMobile();
  if (mq.addEventListener) mq.addEventListener('change', applyMobile);
  else if (mq.addListener) mq.addListener(applyMobile);

  // desktop: klik/focus/enter przełącza
  panels.forEach(function (p) {
    var btn = p.querySelector('.image-accordion__trigger');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (mq.matches) return;
      var open = p.getAttribute('data-open') === 'true';
      closeAll(p);
      setOpen(p, !open);
    });
    btn.addEventListener('focus', function () {
      if (mq.matches) return;
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        closeAll(p);
        setOpen(p, true);
      }
    });
    btn.addEventListener('mouseenter', function () {
      if (mq.matches) return;
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        closeAll(p);
        setOpen(p, true);
      }
    });
  });

  // pierwszy panel otwarty na starcie (desktop)
  if (!mq.matches && panels[0]) setOpen(panels[0], true);
})();
```

## 6. TREŚĆ — KOMPLET HTML (do wklejenia w `<body>`)

### HEADER
```html
<header class="site-header">
  <a href="#top" class="brand">Części samochodowe</a>
</header>
```

### HERO
```html
<section id="hero" aria-labelledby="hero-title">
  <!-- effect:exploded-view@1.0.0 -->
  <div data-effect="exploded-view" class="exploded-view">
    <h1 id="hero-title">Klocki, filtry i zawieszenie. Jedna część, jedno zdjęcie. Bez wymyślonej oceny.</h1>

    <figure class="exploded-view__figure">
      <svg viewBox="0 0 800 800" role="img" aria-labelledby="hero-svg-title hero-svg-desc" xmlns="http://www.w3.org/2000/svg">
        <title id="hero-svg-title">Schematyczne przedstawienie zestawu klocków hamulcowych — widok złożony</title>
        <desc id="hero-svg-desc">Pięć elementów zestawu hamulcowego: tarcza, klocek, zacisk, prowadnica i śruba mocująca.</desc>
        <rect width="800" height="800" fill="#0c0c0c"/>
        <circle cx="400" cy="380" r="240" fill="#1a1a1a" stroke="#a3a3a3" stroke-width="2"/>
        <circle cx="400" cy="380" r="60" fill="#0c0c0c" stroke="#a3a3a3" stroke-width="2"/>
        <rect x="250" y="180" width="300" height="70" rx="6" fill="#262626" stroke="#ff6b35" stroke-width="2"/>
        <path d="M220 250 Q220 200 270 200 L530 200 Q580 200 580 250 L580 480 Q580 530 530 530 L470 530 L470 430 L330 430 L330 530 L270 530 Q220 530 220 480 Z" fill="#1a1a1a" stroke="#f3f3f3" stroke-width="2"/>
        <line x1="260" y1="620" x2="540" y2="620" stroke="#a3a3a3" stroke-width="6" stroke-linecap="round"/>
        <circle cx="400" cy="690" r="22" fill="#0c0c0c" stroke="#ff6b35" stroke-width="3"/>
      </svg>
      <figcaption>Schematyczny widok złożony zestawu klocków hamulcowych.</figcaption>
    </figure>

    <h2 class="exploded-view__subtitle">Elementy zestawu</h2>
    <ol class="exploded-view__layers">
      <li>Tarcza hamulcowa</li>
      <li>Klocek hamulcowy</li>
      <li>Zacisk</li>
      <li>Prowadnica</li>
      <li>Śruba mocująca</li>
    </ol>
  </div>
</section>
```

### GALLERY
```html
<section id="gallery" aria-labelledby="gallery-title">
  <!-- effect:image-accordion@1.0.0 -->
  <div data-effect="image-accordion" class="image-accordion">
    <h2 id="gallery-title">Cztery grupy: hamulce, filtry, oleje, zawieszenie. Podpis to nazwa grupy.</h2>

    <ul class="image-accordion__panels" role="list">
      <li class="image-accordion__panel" data-open="true">
        <button type="button" class="image-accordion__trigger" aria-expanded="true" aria-controls="panel-hamulce">
          <h3 id="panel-hamulce-title">Hamulce</h3>
        </button>
        <div id="panel-hamulce" role="region" aria-labelledby="panel-hamulce-title" class="image-accordion__content">
          <p>Hamulce</p>
        </div>
      </li>
      <li class="image-accordion__panel" data-open="false">
        <button type="button" class="image-accordion__trigger" aria-expanded="false" aria-controls="panel-filtry">
          <h3 id="panel-filtry-title">Filtry</h3>
        </button>
        <div id="panel-filtry" role="region" aria-labelledby="panel-filtry-title" class="image-accordion__content">
          <p>Filtry</p>
        </div>
      </li>
      <li class="image-accordion__panel" data-open="false">
        <button type="button" class="image-accordion__trigger" aria-expanded="false" aria-controls="panel-oleje">
          <h3 id="panel-oleje-title">Oleje</h3>
        </button>
        <div id="panel-oleje" role="region" aria-labelledby="panel-oleje-title" class="image-accordion__content">
          <p>Oleje</p>
        </div>
      </li>
      <li class="image-accordion__panel" data-open="false">
        <button type="button" class="image-accordion__trigger" aria-expanded="false" aria-controls="panel-zawieszenie">
          <h3 id="panel-zawieszenie-title">Zawieszenie</h3>
        </button>
        <div id="panel-zawieszenie" role="region" aria-labelledby="panel-zawieszenie-title" class="image-accordion__content">
          <p>Zawieszenie</p>
        </div>
      </li>
    </ul>
  </div>
</section>
```

### CTA
```html
<section id="cta" aria-labelledby="cta-title">
  <!-- effect:venom-button@1.1.0 -->
  <div data-effect="venom-button" class="venom-button">
    <h2 id="cta-title">Zapytaj, której części szukasz. Numer części podaje klient.</h2>
    <a class="venom-button__control"
       href="mailto:kontakt@czescisamochodowe.pl?subject=Zapytanie%20o%20cz%C4%99%C5%9B%C4%87&body=Dzie%C5%84%20dobry%2C%0A%0ASzukam%20cz%C4%99%C5%9Bci%20o%20numerze%3A%20%0A%0AMarka%20i%20model%20samochodu%3A%20%0A%0AZ%20pozdrowieniami">
      Zapytaj o część
    </a>
  </div>
</section>
```

### FOOTER
```html
<footer class="site-footer">
  <p>Części samochodowe — zapytania: <a href="mailto:kontakt@czescisamochodowe.pl">kontakt@czescisamochodowe.pl</a></p>
</footer>
```

## 7. DOSTĘPNOŚĆ (weryfikacja)
- `lang="pl"` na `<html>`.
- Hierarchia: `h1` (hero) → `h2` (gallery, cta, „Elementy zestawu”) → `h3` (panele).
- Każdy `<button>` akordeonu: `aria-expanded` + `aria-controls`.
- Każdy `<div role="region">`: `aria-labelledby`.
- Kontrast:
  - `--fg` #f3f3f3 na `--bg` #0c0c0c: ~18:1 ✔
  - `--secondary` #a3a3a3 na `--bg`: ~7:1 ✔
  - `--bg` #0c0c0c na `--accent` #ff6b35: ~7:1 ✔ (tekst przycisku)
  - Tekst treści NIGDY nie leży na `--accent`.
- `:focus-visible` wszędzie: `outline: 2px solid #ff6b35; outline-offset: 2px`.
- `prefers-reduced-motion: reduce` → zero przejść, zero animacji.
- Klawiatura: `Tab` przez linki i przyciski, `Enter`/`Space` na przyciskach, `Enter` na linku CTA.
- SVG ma `<title>` i `<desc>` + `role="img"` + `aria-labelledby`.

## 8. PERFORMANCE (oszacowanie)
- HTML: ~14 KB
- CSS inline: ~4 KB
- JS inline: ~2 KB
- SVG inline: ~1 KB
- Favicon inline: <1 KB
- **Suma transferu: ~21 KB. Zero requestów zewnętrznych.**
- DOM: ~130 węzłów.
- LCP: HTML (inline SVG) — < 500 ms na 4G.
- CLS: 0 (`aspect-ratio: 1` na SVG, brak zewnętrznych fontów).

## 9. CZEGO NIE ROBIĆ
- Zero WebGL, zero three.js, zero drugiego kontekstu.
- Zero zewnętrznych requestów (fontów, obrazów, ikon, CDN).
- Zero bibliotek animacji (GSAP, Lenis, Framer Motion).
- Zero kolorów spoza tokenów.
- Zero sekcji poza: header, hero, gallery, cta, footer.
- Zero tekstu angielskiego w UI.
- Zero placeholderów typu „Lorem ipsum”, „TODO”, „example.com”.
- Zero zmiany istniejących tekstów (sekcja 2).

## 10. KRYTERIA AKCEPTACJI (komplet)
- **AC-01** LCP < 1500 ms (mobile-4G) — spełnione (inline, ~21 KB).
- **AC-02** CLS < 0.02 — spełnione (`aspect-ratio: 1`).
- **AC-03** Dla każdego `[data-effect]`: `prefers-reduced-motion` wyłącza ruch. Wszystkie trzy efekty są statyczne/CSS-only → spełnione z definicji.
- **AC-04** Marker `data-effect="exploded-view"` + komentarz `<!-- effect:exploded-view@1.0.0 -->` — obecne.
- **AC-05** Marker `data-effect="image-accordion"` + komentarz `<!-- effect:image-accordion@1.0.0 -->` — obecne.
- **AC-06** Marker `data-effect="venom-button"` + komentarz `<!-- effect:venom-button@1.1.0 -->` — obecne.
- **AC-07** Exploded View uruchamia się 0 razy (statyk) — spełnione.
- **AC-08** CTA: `mailto:kontakt@czescisamochodowe.pl` z prefilled subject i body — obecne.
- **AC-09** Zero tekstu angielskiego w UI — spełnione.
- **AC-10** Kontrast tekstu ≥ 4,5:1 — spełnione (sekcja 7).
- **AC-11** Zero zewnętrznych requestów — spełnione.
- **AC-12** Transfer < 60 KB — spełnione (~21 KB).
- **AC-13** DOM < 300 węzłów — spełnione (~130).
- **AC-14** JS < 4 KB — spełnione (~2 KB).
- **AC-15** Wszystkie elementy interaktywne dostępne klawiaturą — spełnione.
- **AC-16** Istniejące teksty (sekcja 2) niezmienione verbatim — spełnione.
- **AC-17** `lang="pl"` na `<html>` — spełnione.
- **AC-18** `<title>`, `<meta description>`, favicon obecne — spełnione.

## 11. CHECKLIST DOSTAWY (wszystko ✔)
- [x] Adres e-mail CTA: `kontakt@czescisamochodowe.pl`
- [x] Prefilled subject i body maila (po polsku, URL-encoded)
- [x] Inline SVG hero z `<title>` i `<desc>`
- [x] 5 warstw po polsku
- [x] 4 panele akordeonu z `aria-expanded` i `aria-controls`
- [x] JS akordeonu: klik, focus, hover (desktop), mobile (wszystkie otwarte)
- [x] `prefers-reduced-motion` obsłużony w CSS
- [x] Focus `:focus-visible` zdefiniowany
- [x] Wszystkie tokeny w `:root`
- [x] Breakpointy 767px i mobile layout
- [x] Header, footer, meta, favicon
- [x] Zero TODO, zero placeholderów, zero angielskiego
- [x] Wszystkie istniejące teksty zachowane
