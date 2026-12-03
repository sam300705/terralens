import { isBounds, type ImageryProvider, type SceneMetadata } from "./providers";

type OfflineFiles = { image: File; metadata: File };

function parseMetadata(input: unknown): SceneMetadata {
  if (!input || typeof input !== "object") throw new Error("Choose a valid scene manifest.");
  const { bounds, source, attribution, acquiredAt, crs } = input as Record<string, unknown>;
  if (crs !== "EPSG:3857" || !isBounds(bounds)) {
    throw new Error("Use a Web Mercator export with west, south, east and north bounds in degrees.");
  }
  if (typeof source !== "string" || !source.trim() || typeof attribution !== "string"
    || !attribution.trim() || typeof acquiredAt !== "string" || !Number.isFinite(Date.parse(acquiredAt))) {
    throw new Error("The manifest needs a source, attribution and acquisition date.");
  }
  return { bounds, source, attribution, acquiredAt };
}

export const offlineImagery: ImageryProvider<OfflineFiles> = {
  async load({ image, metadata }) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(image.type) || image.size > 25 * 1024 * 1024) {
      throw new Error("Choose a PNG, JPEG or WebP export up to 25 MB.");
    }
    if (metadata.size > 32 * 1024) throw new Error("The manifest must be under 32 KB.");
    const scene = parseMetadata(JSON.parse(await metadata.text()));
    const bitmap = await createImageBitmap(image);
    bitmap.close();
    return { ...scene, image };
  },
};
