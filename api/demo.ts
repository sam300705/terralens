import { assamCase } from "../src/features/demo/assamCase.js";

export default {
  async fetch(request: Request): Promise<Response> {
    const headers = {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    };
    if (request.method === "HEAD") {
      return new Response(null, { headers: { ...headers, "Content-Type": "application/json" } });
    }
    if (request.method !== "GET") {
      return Response.json({ error: "Method not allowed." }, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    return Response.json(assamCase, { headers });
  },
};
