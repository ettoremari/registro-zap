const ERP_ORIGIN = "https://registro-zap-erp.ettoremari.workers.dev";
const ERP_PREFIX = "/api/erp";

export async function proxyRegistroZapErp(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const upstreamPath = incoming.pathname.slice(ERP_PREFIX.length) || "/";
  const upstream = new URL(ERP_ORIGIN);
  upstream.pathname = upstreamPath.startsWith("/") ? upstreamPath : `/${upstreamPath}`;
  upstream.search = incoming.search;

  // Preserve Cloudflare Access assertion and cookies for the ERP API.
  const upstreamRequest = new Request(upstream.toString(), request);
  const response = await fetch(upstreamRequest);

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  const rewriteHtml = request.method !== "HEAD" && contentType.includes("text/html");
  const rewriteJs = request.method !== "HEAD" && contentType.includes("javascript");
  const rewriteCss = request.method !== "HEAD" && contentType.includes("text/css");
  if (!rewriteHtml && !rewriteJs && !rewriteCss) return response;

  let body = await response.text();
  if (rewriteHtml || rewriteCss) {
    body = body.replace(/(["'(])\/assets\//g, "$1/api/erp/assets/");
  }
  if (rewriteJs) {
    body = body
      .replace(/(["'])\/api\/records\1/g, '$1/api/erp/api/records$1')
      .replace(/(["'])\/api\/health\1/g, '$1/api/erp/api/health$1');
  }

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("content-md5");
  headers.delete("etag");
  if (rewriteHtml) headers.set("cache-control", "private, no-store");

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
