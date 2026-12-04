import { height, isRegion, isSensor, regions, sensors, validDate, width } from "../src/features/nasa/gibsConfig.js";

const origin = "https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi";
const radius = 6_378_137;
const byteLimit = 2_000_000;
const png = [137, 80, 78, 71, 13, 10, 26, 10];

function error(text: string, status: number, headers?: Record<string, string>) {
  return Response.json({ error: text }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function pngBytes(response: Response) {
  if (!response.body || response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "image/png") return null;
  if (Number(response.headers.get("content-length")) > byteLimit) {
    await response.body.cancel().catch(() => undefined);
    return null;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > byteLimit) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; }
  if (size < 45 || !png.every((byte, index) => result[index] === byte)) return null;
  if (String.fromCharCode(...result.subarray(12, 16)) !== "IHDR" || String.fromCharCode(...result.subarray(size - 8, size - 4)) !== "IEND") return null;
  const dims = new DataView(result.buffer);
  if (dims.getUint32(16) !== width || dims.getUint32(20) !== height) return null;
  return result;
}

export function nasaRoute(fetcher: typeof fetch = fetch) {
  return {
    async fetch(request: Request) {
      if (request.method !== "GET") return error("Method not allowed.", 405, { Allow: "GET" });
      const q = new URL(request.url).searchParams;
      const region = q.get("region"), sensor = q.get("sensor"), date = q.get("date");
      if (!isRegion(region) || !isSensor(sensor) || !validDate(date, sensor)) {
        return error("Choose a supported region, sensor and valid UTC date.", 400);
      }
      const [w, s, e, n] = regions[region].bounds;
      const radians = Math.PI / 180;
      const x = (lon: number) => radius * lon * radians;
      const y = (lat: number) => radius * Math.asinh(Math.tan(lat * radians));
      const url = new URL(origin);
      url.search = new URLSearchParams({
        SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: sensors[sensor].layer,
        STYLES: "", CRS: "EPSG:3857", BBOX: [x(w), y(s), x(e), y(n)].map(v => v.toFixed(2)).join(","),
        WIDTH: String(width), HEIGHT: String(height), FORMAT: "image/png", TRANSPARENT: "TRUE", TIME: date,
      }).toString();
      try {
        const response = await fetcher(url, {
          headers: { Accept: "image/png" },
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
          redirect: "error",
        });
        if (response.status === 404) return error("NASA has no scene for this selection.", 404);
        if (!response.ok) return error("NASA imagery is temporarily unavailable.", 502);
        const image = await pngBytes(response);
        if (!image) return error("NASA did not return a complete image for this selection.", 502);
        return new Response(image, {
          headers: {
            "Content-Type": "image/png", "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      } catch (cause) {
        if (cause instanceof DOMException && (cause.name === "TimeoutError" || cause.name === "AbortError")) {
          return error("The NASA request timed out. Try again shortly.", 504);
        }
        return error("NASA imagery is temporarily unavailable.", 502);
      }
    },
  };
}

export default nasaRoute();
