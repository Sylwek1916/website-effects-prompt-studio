# Website Effects Prompt Studio

Kreator promptów do efektów na stronach. Interfejs jest po polsku. Ten sam stan projektu daje ten sam `promptHash`.

Projekty siedzą w przeglądarce (`localStorage`). Nie ma konta ani bazy, której trzeba pilnować.

## Lokalnie

```bash
npm install
npm run dev
```

Aplikacja wstaje na [http://127.0.0.1:8080](http://127.0.0.1:8080).

```bash
npm run studio:check
npm run typecheck
```

## Co edytować

- `src/lib/studio/catalog.ts` — efekty, konflikty, wersje
- `src/lib/studio/engine.ts` — składanie promptu, diagnostyka, hash
- `src/components/studio/` — ekrany kreatora
- `src/routes/wynik.tsx` — przykładowa strona złożona z promptu

Podgląd tej strony: `/wynik`.
