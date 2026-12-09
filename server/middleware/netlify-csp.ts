/**
 * CSP only on the public Netlify host. The Grok preview still loads
 * grok.com chrome, so this header must not apply there.
 */
interface CspEvent {
  url: URL;
  req: { method: string; headers: Headers };
}

const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

function hostOf(event: CspEvent) {
  return event.req.headers.get("x-forwarded-host") ?? event.req.headers.get("host") ?? event.url.host ?? "";
}

export default async function netlifyCsp(event: CspEvent, next: () => unknown | Promise<unknown>) {
  const response = await next();
  if (!(response instanceof Response)) return response;
  if (!/netlify\.(app|com)/i.test(hostOf(event))) return response;
  const headers = new Headers(response.headers);
  if (!headers.has("content-security-policy")) headers.set("content-security-policy", POLICY);
  if (!headers.has("x-content-type-options")) headers.set("x-content-type-options", "nosniff");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
