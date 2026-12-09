import { appendFileSync, existsSync } from "node:fs";

const file = "dist/_headers";
if (!existsSync(file)) process.exit(0);

appendFileSync(
  file,
  [
    "",
    "/*",
    "  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'self'",
    "  X-Content-Type-Options: nosniff",
    "",
  ].join("\n"),
);
