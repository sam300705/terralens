import type { FeatureCollection } from "geojson";

export type Bounds = [west: number, south: number, east: number, north: number];

export type SceneMetadata = {
  bounds: Bounds;
  source: string;
  attribution: string;
  acquiredAt: string;
};

export type ImageryScene = SceneMetadata & { image: Blob };

export interface ImageryProvider<Input> {
  load(input: Input, signal?: AbortSignal): Promise<ImageryScene>;
}

export interface VectorProvider {
  id: string;
  load(bounds: Bounds, signal?: AbortSignal): Promise<FeatureCollection>;
}

export type OptionalVectorProvider =
  | { status: "available"; provider: VectorProvider }
  | { status: "unavailable"; reason: string };

export const carto: OptionalVectorProvider = {
  status: "unavailable",
  reason: "CARTO is optional and blocked by the Cloud proxy.",
};

export function isBounds(value: unknown): value is Bounds {
  return Array.isArray(value) && value.length === 4 && value.every(Number.isFinite)
    && value[0] >= -180 && value[2] <= 180 && value[0] < value[2]
    && value[1] >= -85 && value[3] <= 85 && value[1] < value[3];
}
