import { timingSafeEqual } from "node:crypto";
import { sentinelHub, type SatelliteRenderProvider } from "../server/sentinel.js";
import { isBounds } from "../src/geo/providers.js";

let warmProvider: { clientId: string; clientSecret: string; provider: SatelliteRenderProvider } | undefined;

function providerFor(clientId: string, clientSecret: string) {
  if (warmProvider?.clientId === clientId && warmProvider.clientSecret === clientSecret) return warmProvider.provider;
  const provider = sentinelHub(clientId, clientSecret);
  warmProvider = { clientId, clientSecret, provider };
  return provider;
}

function authorized(header: string | null, token: string) {
  const actual = Buffer.from(header ?? "");
  const expected = Buffer.from(`Bearer ${token}`);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    }
    const { SENTINEL_CLIENT_ID, SENTINEL_CLIENT_SECRET, IMAGERY_API_TOKEN } = process.env;
    if (!SENTINEL_CLIENT_ID || !SENTINEL_CLIENT_SECRET || !IMAGERY_API_TOKEN) {
      return Response.json({ error: "Live imagery is unavailable." }, { status: 503 });
    }
    if (!authorized(request.headers.get("authorization"), IMAGERY_API_TOKEN)) {
      return Response.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body: unknown = await request.json().catch(() => null);
    const { bbox, from, to } = (body ?? {}) as Record<string, unknown>;
    const first = typeof from === "string" ? Date.parse(from) : NaN;
    const last = typeof to === "string" ? Date.parse(to) : NaN;
    const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/;
    if (!isBounds(bbox) || typeof from !== "string" || typeof to !== "string"
      || !iso.test(from) || !iso.test(to) || !Number.isFinite(last - first)
      || last <= first || last - first > 31 * 86400_000) {
      return Response.json({ error: "Provide valid bounds and a UTC interval of up to 31 days." }, { status: 400 });
    }
    try {
      const image = await providerFor(SENTINEL_CLIENT_ID, SENTINEL_CLIENT_SECRET).render({
        bbox, from: new Date(first).toISOString(), to: new Date(last).toISOString(),
      });
      return new Response(image, {
        headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
      });
    } catch (error) {
      if (error instanceof Error) console.error("Sentinel rendering unavailable", error.name);
      return Response.json({ error: "The imagery provider is unavailable." }, { status: 502 });
    }
  },
};
