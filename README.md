# Website Effects Prompt Studio

Kreator promptów do efektów wizualnych na stronach. Składasz brief, wybierasz efekty, układasz sekcje i dostajesz jeden prompt, który można wkleić do modelu.

Interfejs jest po polsku. Ten sam stan projektu daje ten sam `promptHash`. Projekty zostają w przeglądarce. Nie ma tu konta ani bazy.

![Start kreatora](docs/start.png)

## Do czego to jest

- Złożyć zlecenie dla modelu: co ma być na stronie, jakich efektów użyć i czego nie wolno dopisać.
- Złapać konflikty, zanim prompt wyjdzie. Dwa efekty, które nie mogą stać w jednej sekcji, rozchodzą się na różne miejsca.
- Zostawić ślad decyzji: wersja katalogu, tier, hash, zaakceptowane ostrzeżenia.

To nie jest renderer WebGL. Podgląd pokazuje układ i znane efekty jako rysunek CSS, nie odpalony kod strony. Budżet wydajności to szacunek, nie pomiar.

## Jak wygląda praca

1. **Brief.** Cel strony, język, model.
2. **Efekty.** Klik kładzie efekt jako must na pasującej sekcji. Opcjonalny ustawiasz sam.
3. **Struktura.** Sekcje, copy, przenoszenie efektów.
4. **Limity.** Tier 1–4. Niższy tier zdejmuje to, co oznaczyłeś jako opcjonalne albo nice-to-have.
5. **Prompt.** Kopiowanie jest wstrzymane, dopóki zostają twarde braki albo niezaakceptowane ostrzeżenia.
6. **Weryfikacja.** Szuka markerów w kodzie, który wkleisz z powrotem. Nie odpala Lighthouse.

![Wybór efektów](docs/efekty.png)

## Lokalnie

```bash
git clone https://github.com/Sylwek1916/website-effects-prompt-studio.git
cd website-effects-prompt-studio
npm install
npm run dev
```

Kreator wstaje na [http://127.0.0.1:8080](http://127.0.0.1:8080).

```bash
npm run studio:check
npm run typecheck
```

## Co edytować

| Plik | Po co |
| --- | --- |
| `src/lib/studio/skills.ts` | Jedno źródło implementacji na efekt i reguły, których nie wolno złamać |
| `src/lib/studio/engine.ts` | Składanie promptu, diagnostyka, hash, próg migotania i hover tylko dla precyzyjnego wskaźnika |
| `src/lib/studio/engine.ts` | Składanie promptu, diagnostyka, hash |
| `src/lib/studio/store.ts` | Stan projektu i cofanie |
| `src/components/studio/` | Ekrany kreatora |
| `src/routes/wynik.tsx` | Przykładowa strona złożona z promptu |

Podgląd tej strony jest pod `/wynik`. Galeria z tamtego promptu jest w appendixie, więc nie wchodzi do budowy. Kadry są zastępcze, bo checklista assetów była pusta.

## Kontrakt

Prompt jest porównywalny tylko wtedy, gdy zgadzają się `catalogVersion`, `engineVersion`, `schemaVersion`, `seed` i hash kanonicznego stanu. Inny zestaw nie jest „tym samym promptem”.

## Czego tu nie ma

- Konta, synchronizacji między urządzeniami i planów płatnych. Zapis zostaje w przeglądarce, dopóki nie ma bazy pod ten adres.
- Monitoringu błędów w rodzaju Sentry. Nie ma tu klucza, więc nic nie jest wysyłane.
- Prawdziwego pomiaru Lighthouse ani renderu WebGL w kreatorze. Podgląd rysuje znane efekty jako układ CSS. Link podglądu niesie tylko ten układ, nie dowolny HTML.

Publiczny kreator: [website-effects-prompt-studio.netlify.app](https://website-effects-prompt-studio.netlify.app).

## Strona publiczna

- `robots.txt` puszcza roboty i wskazuje `sitemap.xml`. Podgląd `/podglad` jest wyłączony z indeksu, bo to ramka projektu, nie osobna treść.
- Opis, canonical i dane `WebApplication` są w HTML od razu. Czcionka Inter jest w paczce, nie z Google Fonts.
- Na Netlify są nagłówki: CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy` i `X-Frame-Options: SAMEORIGIN`. Podgląd w ramce tej samej strony zostaje.
- Zmienne buildu: `VITE_AUTH_ENABLED=false`, `VITE_GROK_EXTENSIONS=0`.

Czego ta lista nie obejmuje, bo nie ma klucza ani konta: weryfikacja Google Search Console, Sentry, płatności i analityka.
