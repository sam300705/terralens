import type { Bounds } from "../src/geo/providers.js";

export type SentinelRequest = { bbox: Bounds; from: string; to: string };
export interface SatelliteRenderProvider {
  render(input: SentinelRequest): Promise<Blob>;
}

export function sentinelHub(clientId: string, clientSecret: string): SatelliteRenderProvider {
  return {
    async render({ bbox, from, to }) {
      const token = await fetch(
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
      if (!token.ok) throw new Error(`Sentinel identity HTTP ${token.status}`);
      const { access_token } = await token.json();
      if (typeof access_token !== "string" || !access_token) throw new Error("Missing Sentinel token.");

      const [west, south, east, north] = bbox;
      const mercatorY = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360));
      const ratio = ((east - west) * Math.PI / 180) / (mercatorY(north) - mercatorY(south));
      const response = await fetch("https://sh.dataspace.copernicus.eu/api/v1/process", {
        method: "POST",
        headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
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
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/png")) {
        throw new Error(`Sentinel imagery HTTP ${response.status}`);
      }
      return response.blob();
    },
  };
}
