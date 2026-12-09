import { appendFileSync, existsSync } from "node:fs";

const file = "dist/_headers";
if (!existsSync(file)) process.exit(0);

appendFileSync(
  file,
  [
    "",
    "/*",
    "  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()",
    "  X-Frame-Options: SAMEORIGIN",
    "",
  ].join("\n"),
);
