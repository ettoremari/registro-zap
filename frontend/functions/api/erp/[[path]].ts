const ERP_ORIGIN = "https://registro-zap-erp.ettoremari.workers.dev";
const ERP_PREFIX = "/api/erp";

export async function onRequest({ request }: { request: Request }): Promise<Response> {
  const incoming = new URL(request.url);

  // Remove only the public mount prefix. The ERP Worker continues to receive
  // its original routes (/ for the SPA, /assets/* for files and /api/* for data).
  const upstreamPath = incoming.pathname.slice(ERP_PREFIX.length) || "/";
  const upstream = new URL(ERP_ORIGIN);
  upstream.pathname = upstreamPath.startsWith("/") ? upstreamPath : `/${upstreamPath}`;
  upstream.search = incoming.search;

  // Keep the Cloudflare Access JWT header and session cookies intact so the
  // ERP API can independently validate the authenticated request.
  const upstreamRequest = new Request(upstream.toString(), request);
  const response = await fetch(upstreamRequest);

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  const shouldRewrite =
    request.method !== "HEAD" &&
    (contentType.includes("text/html") ||
      contentType.includes("javascript") ||
      contentType.includes("text/css"));

  if (!shouldRewrite) return response;

  let body = await response.text();

  if (contentType.includes("text/html") || contentType.includes("text/css")) {
    // The existing ERP build uses root-relative Vite asset paths. Mount them
    // below /api/erp without changing the public Registro Zap application.
    body = body.replace(/(["'(])\/assets\//g, "$1/api/erp/assets/");
  }

  if (contentType.includes("javascript")) {
    // Route ERP data requests through this protected Pages path as well.
    body = body
      .replace(/(["'])\/api\/records\1/g, '$1/api/erp/api/records$1')
      .replace(/(["'])\/api\/health\1/g, '$1/api/erp/api/health$1');
  }

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("content-md5");
  headers.delete("etag");
  if (contentType.includes("text/html")) headers.set("cache-control", "private, no-store");

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
