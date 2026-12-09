import { createFileRoute } from "@tanstack/react-router";
import { PlainPage } from "@/components/studio/plain-page";

export const Route = createFileRoute("/prywatnosc")({
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <PlainPage
      title="Prywatność"
      lede="Kreator nie zakłada konta i nie wysyła projektu na serwer."
    >
      <p>Nazwa projektu, brief, efekty i historia zostają w pamięci tej przeglądarki. Usunięcie danych strony kasuje je. Inna przeglądarka ich nie zobaczy.</p>
      <p>Nie ma tu analityki, pikseli reklamowych ani ciasteczek śledzących. Nie trzeba wyrażać zgody na śledzenie, bo go nie ma.</p>
      <p>Link podglądu niesie tylko tekst sekcji i identyfikatory znanych efektów. Nie wkleja dowolnego HTML i nie uruchamia go.</p>
      <p>
        <a className="font-medium text-accent" href="/">
          Wróć do kreatora
        </a>
      </p>
    </PlainPage>
  );
}
