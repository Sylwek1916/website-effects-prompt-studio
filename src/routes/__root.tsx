import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { HOME_DESCRIPTION, pageMeta } from "@/lib/site-meta";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import appCss from "../styles.css?url";

const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Website Effects Prompt Studio",
  url: "https://website-effects-prompt-studio.netlify.app/",
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  inLanguage: "pl",
  isAccessibleForFree: true,
  description: HOME_DESCRIPTION,
});

export const Route = createRootRoute({
  head: ({ matches }) => {
    const path = matches.at(-1)?.pathname ?? "/";
    const page = pageMeta(path);
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: page.title },
        { name: "description", content: page.description },
        ...(page.robots ? [{ name: "robots", content: page.robots }] : []),
        { name: "theme-color", content: "#0b0b0c" },
      ],
      links: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "stylesheet", href: appCss },
        { rel: "canonical", href: page.canonical },
        { rel: "manifest", href: "/__grok/manifest.webmanifest" },
        { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
      ],
    };
  },
  component: () => (
    <html lang="pl" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      </head>
      <body>
        <noscript>
          <p className="bg-bg px-5 py-4 text-sm text-fg">
            Kreator układa prompt w przeglądarce i potrzebuje JavaScript. Opis strony jest w tym HTML. Bez skryptu nie da się zapisać projektu.
          </p>
        </noscript>
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});
