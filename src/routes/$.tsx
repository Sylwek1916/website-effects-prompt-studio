import { createFileRoute, notFound } from "@tanstack/react-router";
import { PlainPage } from "@/components/studio/plain-page";

export const Route = createFileRoute("/$")({
  beforeLoad: () => {
    throw notFound();
  },
  notFoundComponent: NotFoundPage,
});

function NotFoundPage() {
  return (
    <PlainPage title="Nie ma takiej strony" lede="Ten adres nie prowadzi do kreatora.">
      <p>
        <a className="inline-flex min-h-11 items-center font-medium text-accent" href="/">
          Wróć na start
        </a>
      </p>
    </PlainPage>
  );
}
