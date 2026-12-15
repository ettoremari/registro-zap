import { proxyRegistroZapErp } from "../../../erp-proxy";

export function onRequest({ request }: { request: Request }): Promise<Response> {
  return proxyRegistroZapErp(request);
}
