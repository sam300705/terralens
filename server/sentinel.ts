import type { Bounds } from "../src/geo/providers.js";

export type SentinelRequest = { bbox: Bounds; from: string; to: string };
export interface SatelliteRenderProvider {
  render(input: SentinelRequest): Promise<Blob>;
}

type TokenLease = { value: string; refreshAt: number };
type SentinelOptions = { fetcher?: typeof fetch; now?: () => number };

export function sentinelHub(clientId: string, clientSecret: string, {
  fetcher = fetch,
  now = Date.now,
}: SentinelOptions = {}): SatelliteRenderProvider {
  // Instance-local, server-only. Concurrent renders share a single refresh.
  let cached: TokenLease | undefined;
  let pending: Promise<string> | undefined;

  async function requestToken() {
    const started = now();
    const response = await fetcher(
      "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token",
      {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "client_credentials",
          client_id: clientId,
          client_secret: clientSecret,
        }),
        signal: AbortSignal.timeout(8_000),
        redirect: "error",
      },
    );
    if (!response.ok) throw new Error(`Sentinel identity HTTP ${response.status}`);
    const payload = await response.json() as { access_token?: unknown; expires_in?: unknown } | null;
    const token = payload?.access_token;
    const expiry = payload?.expires_in;
    if (typeof token !== "string" || !token) throw new Error("Missing Sentinel token.");
    if (typeof expiry === "number" && Number.isFinite(expiry) && expiry > 0) {
      const lifetime = Math.min(expiry, 3600) * 1000;
      const refreshAt = started + lifetime - Math.min(30_000, lifetime * 0.15);
      if (refreshAt > now()) cached = { value: token, refreshAt };
    }
    return token;
  }

  function getToken(): Promise<string> {
    if (cached && cached.refreshAt > now()) return Promise.resolve(cached.value);
    if (!pending) pending = requestToken().finally(() => { pending = undefined; });
    return pending;
  }

  return {
    async render({ bbox, from, to }) {
      const [west, south, east, north] = bbox;
      const mercatorY = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360));
      const ratio = ((east - west) * Math.PI / 180) / (mercatorY(north) - mercatorY(south));
      const renderScene = (token: string) => fetcher("https://sh.dataspace.copernicus.eu/api/v1/process", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          input: {
            bounds: {
              bbox: [west * 111319.49079327358, mercatorY(south) * 6378137,
                east * 111319.49079327358, mercatorY(north) * 6378137],
              properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/3857" },
            },
            data: [{ type: "sentinel-2-l2a", dataFilter: { timeRange: { from, to } } }],
          },
          output: {
            width: Math.max(1, Math.round(512 * Math.min(1, ratio))),
            height: Math.max(1, Math.round(512 * Math.min(1, 1 / ratio))),
            responses: [{ identifier: "default", format: { type: "image/png" } }],
          },
          evalscript: `//VERSION=3
function setup() {
  return {input: ["B04", "B03", "B02", "dataMask"], output: {bands: 4}};
}
function evaluatePixel(s) {
  return [2.5 * s.B04, 2.5 * s.B03, 2.5 * s.B02, s.dataMask];
}`,
        }),
        signal: AbortSignal.timeout(15_000),
        redirect: "error",
      });
      let token = await getToken();
      let response = await renderScene(token);
      if (response.status === 401) {
        if (cached?.value === token) cached = undefined;
        await response.body?.cancel().catch(() => undefined);
        token = await getToken();
        response = await renderScene(token);
        if (response.status === 401 && cached?.value === token) cached = undefined;
      }
      const mediaType = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
      if (!response.ok || mediaType !== "image/png") {
        throw new Error(`Sentinel imagery HTTP ${response.status}`);
      }
      return response.blob();
    },
  };
}
