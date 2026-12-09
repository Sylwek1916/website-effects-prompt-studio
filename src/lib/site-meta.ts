export const SITE_ORIGIN = "https://website-effects-prompt-studio.netlify.app";

export const HOME_DESCRIPTION =
  "Kreator promptów do efektów na stronie. Składasz brief, wybierasz efekty i dostajesz jeden prompt. Projekty zostają w tej przeglądarce.";

export type PageMeta = {
  title: string;
  description: string;
  canonical: string;
  robots?: string;
};

export function pageMeta(pathname: string): PageMeta {
  const path = (pathname.split("?")[0] || "/").replace(/\/+$/, "") || "/";
  if (path === "/") {
    return {
      title: "Website Effects Prompt Studio",
      description: HOME_DESCRIPTION,
      canonical: `${SITE_ORIGIN}/`,
    };
  }
  if (path === "/wynik") {
    return {
      title: "Monster farm — przykład promptu",
      description: "Przykładowa strona złożona z jednego promptu. To nie jest podgląd projektu, który właśnie składasz.",
      canonical: `${SITE_ORIGIN}/wynik`,
    };
  }
  if (path === "/prywatnosc") {
    return {
      title: "Prywatność",
      description: "Projekty zostają w tej przeglądarce. Kreator nie ma konta, analityki ani ciasteczek śledzących.",
      canonical: `${SITE_ORIGIN}/prywatnosc`,
    };
  }
  if (path === "/podglad") {
    return {
      title: "Podgląd",
      description: "Podgląd układu z kreatora. Rysuje tylko znane efekty, nie dowolny kod.",
      canonical: `${SITE_ORIGIN}/podglad`,
      robots: "noindex, nofollow",
    };
  }
  return {
    title: "Nie znaleziono strony",
    description: "Ten adres nie prowadzi do kreatora ani do przykładowej strony.",
    canonical: `${SITE_ORIGIN}/`,
    robots: "noindex",
  };
}
