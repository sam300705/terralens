export const regions = {
  tezpur: { label: "Tezpur · Brahmaputra, Assam", bounds: [92.35, 26.33, 93.15, 26.92] },
  silchar: { label: "Silchar · Barak Valley, Assam", bounds: [92.36, 24.54, 93.16, 25.14] },
} as const;

export const sensors = {
  terra: { label: "Terra MODIS", layer: "MODIS_Terra_CorrectedReflectance_TrueColor", min: "2000-02-24" },
  viirs: { label: "NOAA-20 VIIRS", layer: "VIIRS_NOAA20_CorrectedReflectance_TrueColor", min: "2018-01-05" },
} as const;

export type RegionId = keyof typeof regions;
export type SensorId = keyof typeof sensors;
export type Comparison = { region: RegionId; sensor: SensorId; before: string; after: string };
export const defaults: Comparison = { region: "tezpur", sensor: "terra", before: "2012-06-18", after: "2012-07-02" };
export const width = 600;
export const height = 496;

export function isRegion(value: unknown): value is RegionId {
  return typeof value === "string" && Object.hasOwn(regions, value);
}

export function isSensor(value: unknown): value is SensorId {
  return typeof value === "string" && Object.hasOwn(sensors, value);
}

export function todayUtc() { return new Date().toISOString().slice(0, 10); }

export function validDate(value: unknown, sensor: SensorId, today = todayUtc()): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < sensors[sensor].min || value > today) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function worldview({ region, sensor }: Pick<Comparison, "region" | "sensor">, date: string) {
  const url = new URL("https://worldview.earthdata.nasa.gov/");
  url.search = new URLSearchParams({ l: sensors[sensor].layer, p: "geographic", t: date, v: regions[region].bounds.join(",") }).toString();
  return url.href;
}
