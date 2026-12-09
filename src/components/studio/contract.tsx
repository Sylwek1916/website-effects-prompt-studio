export function ContractView() {
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-5 text-sm leading-relaxed">
      <header>
        <p className="text-xs tracking-widest text-faint uppercase">Kontrakt silnika</p>
        <h1 className="mt-2 text-2xl font-semibold">Co jest ustalone, a co jest szacunkiem</h1>
      </header>
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">Determinizm</h2>
        <p className="mt-2 text-muted">
          promptHash to SHA-256 z kanonicznego JSON (klucze posortowane). Do środka wchodzą: snapshot generatywny projektu, catalogVersion, engineVersion, schemaVersion, seed, tier, wariant i ręczne edycje bloków. Seed jest zawsze 0 — silnik nigdzie nie losuje. createdAt i updatedAt nie wchodzą do hasha. acknowledgedAt wchodzi, bo zmienia treść promptu. Inna wersja katalogu albo silnika oznacza wynik nieporównywalny.
        </p>
      </section>
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">Budżet jest przybliżeniem</h2>
        <p className="mt-2 text-muted">
          Klasy low/medium/high dostają bazę 80/180/320 ms. Najdroższy efekt wchodzi w całości. Każdy następny dodaje bazę razy (1 − udział wspólnego runtime). Udział to heurystyka: WebGL/Three 0.45, canvas 0.40, CSS/SVG 0.65, obce stosy 0.10. Wynik pokazywany jest jako przedział ±30%. To nie jest pomiar TTI, LCP ani transferu. Progi w limitach są kontraktem. Szacunek mówi tylko, czy próg wygląda na zagrożony.
        </p>
      </section>
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">Trace</h2>
        <p className="mt-2 text-muted">
          Każdy fragment ma traceId, block, templateId, source, params, chars i fragmentHash. source to jedno z: template, user-edit, default, constraint, degradation. fragmentHash to 12 znaków SHA-256 tego fragmentu. Trace jest w panelu i w JSON, nie w tekście wysyłanym do modelu.
        </p>
      </section>
      <section className="rounded-xl border border-line bg-surface p-4">
        <h2 className="font-medium">Migracja katalogu</h2>
        <p className="mt-2 text-muted">
          Gdy projekt ma starszy catalogVersion, widać baner z listą zmian: efekt, stara wersja, nowa wersja, rodzaj semver i co realnie zmieni się w prompcie. Nic nie jest podmieniane przed kliknięciem „Zastosuj migrację”. Po zgodzie wersje instancji wskakują na snapshot nowego katalogu, a stara historia promptów zostaje. „Zostaw katalog” zwija baner i pozwala generować na starej wersji. Major nie jest wykonywany po cichu — w tej wersji katalogu jedyna różnica to minor Venom Button 1.0.0 → 1.1.0 (pole viscosity).
        </p>
      </section>
    </article>
  );
}
