import { assamCase } from "../src/features/demo/assamCase.js";

import { silcharCase } from "../src/features/demo/silcharCase.js";

export default {
  async fetch(request: Request): Promise<Response> {
    const headers = {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      return Response.json({ error: "Method not allowed." }, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const id = new URL(request.url).searchParams.get("case");
    const selected = id === "silchar" ? silcharCase : id === null || id === "assam" ? assamCase : null;
    const status = selected ? 200 : 404;
    const responseHeaders = selected ? headers : { ...headers, "Cache-Control": "no-store" };
    if (request.method === "HEAD") {
      return new Response(null, { status, headers: { ...responseHeaders, "Content-Type": "application/json" } });
    }
    return Response.json(selected ?? { error: "Case not found." }, { status, headers: responseHeaders });
  },
};
