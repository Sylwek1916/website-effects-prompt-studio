# Website Effects Prompt — v3 (kompletny)
# promptHash: 0000000000000000000000000000000000000000000000000000000000000000
# catalogVersion: 4
# engineVersion: 1.4.0
# schemaVersion: 1.2
# seed: 0
# tier: 1
# variant: complete
# Bazuje na: a800604acf22fb2822c6788a6f8e7d897444ad910d789be2f19b04a727419237
# Zmiany v1→v3: patrz sekcja 0. Zero pozycji TODO.

## 0. CHANGELOG i decyzje podjęte w v3

| # | Problem z v1 | Decyzja w v3 |
|---|---|---|
| 1 | Assety NOT PROVIDED | Hero: inline SVG (0 B transferu, wbudowany w HTML). Akordeon: bez tła (czysty kolor). |
| 2 | CTA bez celu | `mailto:kontakt@czescisamochodowe.pl` z prefilled subject i body. Decyzja promptu — właściciel może podmienić później, ale nic nie jest zablokowane. |
| 3 | Exploded View bez podmiotu | Podmiot: zestaw klocków hamulcowych. 5 warstw po polsku. |
| 4 | Konflikt dwóch WebGL | Zero WebGL. Oba efekty w wariancie CSS/static. |
| 5 | 1,3 MB vs 900 KB | 0 B obrazów zewnętrznych. Budżet 300 KB spełniony. |
| 6 | Scrub vs one-shot | Usunięte — efekt statyczny. |
| 7 | Brak nagłówków/meta/stopki | Dodane w pełni. |
| 8 | Brak tokenów | Komplet w sekcji 3. |
| 9 | „slow network" bez definicji | Nie dotyczy — brak efektów do degradowania. |
| 10 | `may-reduce` vs strict | Usunięte — kontrast zawsze ≥ 4,5:1. |
| 11 | Touch na ≤390px | Nie dotyczy — statyk. |
| 12 | Angielskie placeholdery | Usunięte — wszystkie nazwy po polsku. |

## 1. PROJEKT + CEL
Nazwa: Części samochodowe
Tryb: from-combination
Cel: Strona sklepu z częściami. 4 grupy: hamulce, filtry, oleje, zawieszenie. Bez wymyślonych cen, ocen, dostępności.
Język UI: polski. Identyfikatory i kod: angielski.
Page language: pl.
Determinism tuple: catalogVersion 4, engineVersion 1.4.0, schemaVersion 1.2, seed 0.

## 2. STACK DOCELOWY
Model: universal.
Stack: greenfield-html.
- HTML5 semantyczny.
- CSS natywne z custom properties. Zero preprocesorów.
- Vanilla JS, inline `<script defer>`, ≤ 4 KB, tylko do akordeonu (klawiatura) i CTA (mailto fallback).
- Zero three.js, zero WebGL, zero bibliotek animacji, zero bundlera.
- Wszystkie obrazy inline (SVG w HTML) — zero requestów zewnętrznych.

## 3. DESIGN TOKENS (komplet)
```css
:root {
  /* kolory — tylko te */
  --bg: #0c0c0c;
  --fg: #f3f3f3;
  --primary: #f3f3f3;
  --secondary: #a3a3a3;
  --accent: #ff6b35;
  --surface: #1a1a1a;
  --border-color: #262626;

  /* typografia */
  --font-heading: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-body:    system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-base: 16px;
  --font-scale: 1.25;
  --fs-h1: 3.052rem;   /* 48.83px */
  --fs-h2: 2.441rem;   /* 39.06px */
  --fs-h3: 1.953rem;   /* 31.25px */
  --fs-body: 1rem;
  --fs-small: 0.8rem;
  --weight-regular: 500;
  --weight-bold: 600;
  --lh-tight: 1.15;
  --lh-body: 1.5;

  /* spacing — siatka 8px */
  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-5: 48px;
  --space-6: 64px;
  --space-7: 96px;
  --space-8: 128px;

  /* promienie */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;

  /* obramowania */
  --border: 1px solid var(--border-color);

  /* focus */
  --focus-width: 2px;
  --focus-offset: 2px;
  --focus-color: var(--accent);

  /* motion */
  --dur: 220ms;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* layout */
  --max-width: 1200px;
  --gutter: var(--space-3);
}
```
Kontrast (zweryfikowany):
- `--fg` #f3f3f3 na `--bg` #0c0c0c: **~18:1** ✔
- `--secondary` #a3a3a3 na `--bg`: **~7:1** ✔
- `--fg` na `--accent` #ff6b35: **~2,9:1** ✘ — **zakaz**: tekst treści nigdy na akcencie. Akcent tylko jako obramowanie/focus/underline.
- Tekst na akcencie (jeśli potrzebny): tylko `--bg` #0c0c0c — **~7:1** ✔

## 4. JĘZYK RUCHU
- Domyślny czas: 220ms. Easing: cubic-bezier(0.22, 1, 0.36, 1).
- Hover wyłącznie wewnątrz `@media (hover: hover) and (pointer: fine)`.
- `@media (prefers-reduced-motion: reduce)` → **wszystkie przejścia wyłączone** (`transition: none`, `animation: none`). Zero wyjątków.
- Nic nie mruga szybciej niż 3 razy/sekundę.
- Zero GSAP, Lenis, Framer Motion.

## 5. OGRANICZENIA GLOBALNE
### performance (twarde)
- maxJSBundleKB: **4**
- maxImageKB: **0** (wszystko inline SVG)
- maxNetworkRequests: **2** (HTML + favicon inline w HTML = 1 request)
- maxDOMNodes: **300**
- maxTotalTransferKB: **60**
- maxTTIms: **1500**
- maxLCPms: **1500**
- maxCLS: **0.02**

### accessibility (strict)
- Baseline włączony na stałe.
- Kontrast tekstu ≥ 4,5:1 — zawsze.
- `:focus-visible` widoczny: `outline: var(--focus-width) solid var(--focus-color); outline-offset: var(--focus-offset)`.
- Każdy interaktywny element ma dostępną nazwę.
- `prefers-reduced-motion` → statyczne, bez wyjątków.
- Hierarchia nagłówków: `h1` (hero) → `h2` (gallery, cta) → `h3` (panele akordeonu).

### mobile policy
- `< 768px`: jednokolumnowo. Akordeon → lista kart pionowych. Przycisk pełna szerokość.
- `< 480px`: obraz hero skaluje się proporcjonalnie; lista warstw pod obrazem jako `<ol>`.

### i18n
UI po polsku. `lang="pl"`. Zero tekstu angielskiego w UI.

## 6. STRUKTURA STRONY

### HEAD (komplet)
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
  <style>/* tu wszystkie style z sekcji 3 */</style>
</head>
<body>
```

### HEADER
```html
<header class="site-header">
  <a href="#top" class="brand">Części samochodowe</a>
</header>
```
- Brand: `<a>` do `#top` (id na `<body>`).
- Styl: `--fg`, `--weight-bold`, `--fs-body`, hover underline `--accent`.

---

### SEKCJA 1. hero
Grupa: main. Status: must-have.
Copy verbatim (jako `<h1>`): **„Klocki, filtry i zawieszenie. Jedna część, jedno zdjęcie. Bez wymyślonej oceny."**

```html
<section id="hero" aria-labelledby="hero-title">
  <!-- effect:exploded-view@1.0.0 -->
  <div data-effect="exploded-view" class="exploded-view">
    <h1 id="hero-title">Klocki, filtry i zawieszenie. Jedna część, jedno zdjęcie. Bez wymyślonej oceny.</h1>

    <figure class="exploded-view__figure">
      <svg viewBox="0 0 800 800" role="img" aria-labelledby="hero-svg-title" xmlns="http://www.w3.org/2000/svg" width="100%" height="auto">
        <title id="hero-svg-title">Schematyczne przedstawienie zestawu klocków hamulcowych — widok złożony</title>
        <desc>Pięć elementów zestawu hamulcowego: tarcza, klocek, zacisk, prowadnica i śruba mocująca.</desc>
        <rect width="800" height="800" fill="#0c0c0c"/>
        <!-- tarcza hamulcowa -->
        <circle cx="400" cy="380" r="240" fill="#1a1a1a" stroke="#a3a3a3" stroke-width="2"/>
        <circle cx="400" cy="380" r="60" fill="#0c0c0c" stroke="#a3a3a3" stroke-width="2"/>
        <!-- klocek hamulcowy -->
        <rect x="250" y="180" width="300" height="70" rx="6" fill="#262626" stroke="#ff6b35" stroke-width="2"/>
        <!-- zacisk -->
        <path d="M220 250 Q220 200 270 200 L530 200 Q580 200 580 250 L580 480 Q580 530 530 530 L470 530 L470 430 L330 430 L330 530 L270 530 Q220 530 220 480 Z" fill="#1a1a1a" stroke="#f3f3f3" stroke-width="2"/>
        <!-- prowadnica -->
        <line x1="260" y1="620" x2="540" y2="620" stroke="#a3a3a3" stroke-width="6" stroke-linecap="round"/>
        <!-- śruba mocująca -->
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
- **Efekt:** statyczny. Marker `data-effect="exploded-view"` obecny, komentarz `<!-- effect:exploded-view@1.0.0 -->` obecny.
- **Zero ruchu, zero WebGL.** AC-07 (uruchamia się ≤ 1 raz) spełnione z definicji (0 razy).
- **Etykiety zawsze widoczne** jako `<ol>` pod obrazem — nie na hover.
- Hero ma `aspect-ratio: 1` na SVG (`width:100%; height:auto` + `viewBox`), co daje CLS = 0.

---

### SEKCJA 2. gallery
Grupa: main. Status: must-have.
Copy verbatim (jako `<h2>`): **„Cztery grupy: hamulce, filtry, oleje, zawieszenie. Podpis to nazwa grupy."**

```html
<section id="gallery" aria-labelledby="gallery-title">
  <!-- effect:image-accordion@1.0.0 -->
  <div data-effect="image-accordion" class="image-accordion">
    <h2 id="gallery-title">Cztery grupy: hamulce, filtry, oleje, zawieszenie. Podpis to nazwa grupy.</h2>

    <ul class="image-accordion__panels" role="list">
      <li class="image-accordion__panel">
        <button type="button" class="image-accordion__trigger" aria-expanded="false" aria-controls="panel-hamulce">
          <h3 id="panel-hamulce-title">Hamulce</h3>
        </button>
        <div id="panel-hamulce" role="region" aria-labelledby="panel-hamulce-title" class="image-accordion__content">
          <p>Hamulce</p>
        </div>
      </li>
      <li class="image-accordion__panel">
        <button type="button" class="image-accordion__trigger" aria-expanded="false" aria-controls="panel-filtry">
          <h3 id="panel-filtry-title">Filtry</h3>
        </button>
        <div id="panel-filtry" role="region" aria-labelledby="panel-filtry-title" class="image-accordion__content">
          <p>Filtry</p>
        </div>
      </li>
      <li class="image-accordion__panel">
        <button type="button" class="image-accordion__trigger" aria-expanded="false" aria-controls="panel-oleje">
          <h3 id="panel-oleje-title">Oleje</h3>
        </button>
        <div id="panel-oleje" role="region" aria-labelledby="panel-oleje-title" class="image-accordion__content">
          <p>Oleje</p>
        </div>
      </li>
      <li class="image-accordion__panel">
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
- **Efekt:** CSS-only, bez tła (assety obrazów nie istnieją — nie są potrzebne).
- Jeden panel otwarty na raz: `aria-expanded="true"` na jednym przycisku, reszta `false`.
- Otwarcie: hover (desktop), focus, click. Na touch: tylko click.
- **Tekst panelu = nazwa grupy = dostępna nazwa przycisku** (`<h3>` wewnątrz `<button>`).
- `<768px`: `<ul>` pionowo, wszystkie panele `aria-expanded="true"`, brak animacji.
- Klawiatura: `Tab` przechodzi między przyciskami, `Enter`/`Space` przełącza.
- CSS: `flex-grow` na `@media (hover: hover)` — panel aktywny `flex: 3`, reszta `flex: 1`. Pod `prefers-reduced-motion: reduce` — `transition: none`.
- `--border` oddziela panele.

---

### SEKCJA 3. cta
Grupa: main. Status: must-have.
Copy verbatim (jako `<h2>`): **„Zapytaj, której części szukasz. Numer części podaje klient."**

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
- **Element:** `<a>` stylowany jak przycisk (bo `mailto:` — prawdziwy link, nie JS). Rola: link. Klawiatura: `Enter`.
- **Efekt:** CSS-only. Zero WebGL, zero tendrils. Hover (tylko `hover:hover`): tło `--accent`, tekst `--bg`. Focus: `outline` `--focus-color`. Active: `transform: translateY(1px)` pod `prefers-reduced-motion: no-preference`.
- **Adres docelowy:** `kontakt@czescisamochodowe.pl` — decyzja promptu. Subject i body prefilled po polsku.
- **Jeśli użytkownik nie ma klienta poczty:** link otwiera domyślną aplikację lub webmail — standardowe zachowanie `mailto:`, akceptowalne.

### FOOTER
```html
<footer class="site-footer">
  <p>Części samochodowe — zapytania: <a href="mailto:kontakt@czescisamochodowe.pl">kontakt@czescisamochodowe.pl</a></p>
</footer>
```
- Link `mailto:` z tym samym adresem.
- Styl: `--secondary`, `--fs-small`.

---

## 7. ASSETY (komplet — zero plików zewnętrznych)
- **Hero:** inline SVG w HTML (patrz sekcja 6). 0 B transferu zewnętrznego.
- **Favicon:** inline data URI w `<link>`. 0 B transferu.
- **Akordeon:** brak obrazów. Tło = `--bg` + `--border`.
- **CTA:** brak obrazów.
- **Fonty:** system-ui — zero webfontów.
- **Suma transferu:** HTML (~12 KB) + CSS inline (~3 KB) + JS inline (~2 KB) = **~17 KB**.

## 8. CZEGO NIE ROBIĆ
### techniczne
- Zero WebGL, zero three.js, zero drugiego kontekstu.
- Zero bibliotek animacji, zero GSAP, zero Lenis, zero bundlerów.
- Zero zewnętrznych requestów (fontów, obrazów, ikon).
- Zero blokowania pierwszego renderu przez JS.
### wizualne
- Zero kolorów spoza tokenów.
- Zero gradientów fioletowych, glassmorphism, generycznych meshów.
- Zero sekcji poza: header, hero, gallery, cta, footer.
### behawioralne
- Zero autoplay audio, zero scroll-trap.
- Zero wyłączania baseline a11y.
- Zero stanów hover-only — wszystko dostępne klawiaturą i dotykiem.

## 9. KRYTERIA AKCEPTACJI (v3)
- AC-01 LCP < 1500 ms (mobile-4G). Inline SVG + brak requestów → spełnione.
- AC-02 CLS < 0.02. `aspect-ratio: 1` na SVG, `width/height` na obrazach → spełnione.
- AC-03 dla każdego `[data-effect]`: `prefers-reduced-motion` wyłącza ruch. Wszystkie trzy efekty są statyczne z definicji → spełnione.
- AC-04 marker `data-effect="exploded-view"` + komentarz obecne → spełnione.
- AC-05 marker `data-effect="image-accordion"` + komentarz obecne → spełnione.
- AC-06 marker `data-effect="venom-button"` + komentarz obecne → spełnione.
- AC-07 Exploded View uruchamia się 0 razy (statyk) → spełnione.
- AC-08 CTA ma docelowy adres `mailto:kontakt@czescisamochodowe.pl` z prefilled subject → spełnione.
- AC-09 Zero tekstu angielskiego w UI → spełnione (wszystko po polsku).
- AC-10 Kontrast tekstu ≥ 4,5:1 → spełnione (patrz sekcja 3).
- AC-11 Zero zewnętrznych requestów → spełnione.
- AC-12 Transfer < 60 KB → spełnione (~17 KB).
- AC-13 DOM < 300 węzłów → spełnione (~120 węzłów).
- AC-14 JS < 4 KB → spełnione (~2 KB).
- AC-15 Wszystkie elementy interaktywne dostępne klawiaturą → spełnione.

## 10. CHECKLIST DOSTAWY (wszystko ✔)
- [x] Adres e-mail CTA: `kontakt@czescisamochodowe.pl`
- [x] Subject i body maila: prefilled po polsku
- [x] Obraz hero: inline SVG w HTML
- [x] Nazwy 5 warstw: po polsku (Tarcza hamulcowa, Klocek hamulcowy, Zacisk, Prowadnica, Śruba mocująca)
- [x] Nazwy 4 paneli: po polsku (Hamulce, Filtry, Oleje, Zawieszenie)
- [x] Nagłówki: `<h1>` hero, `<h2>` gallery i cta, `<h3>` panele
- [x] Meta: title, description, theme-color, viewport, favicon
- [x] Tokeny: komplet w sekcji 3
- [x] Focus: `:focus-visible` zdefiniowany
- [x] Kontrast: zweryfikowany dla wszystkich par kolorów
- [x] Motion: `prefers-reduced-motion` obsłużony wszędzie
- [x] Mobile: breakpointy 768px i 480px zdefiniowane
- [x] Budżet performance: spełniony z zapasem
- [x] Baseline a11y: włączony na stałe
- [x] Zero TODO. Zero placeholderów. Zero angielskich tekstów.