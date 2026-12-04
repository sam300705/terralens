import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { offlineImagery } from "@/geo/offline";
import type { ImageryScene } from "@/geo/providers";

type ImportStatus =
  | { state: "idle" | "loading" }
  | { state: "success" | "error"; message: string };

type Props = {
  hasScene: boolean;
  onSceneChange: (scene: ImageryScene | null) => void;
  children?: ReactNode;
};

const fileInputClasses = "mt-1 block w-full min-h-11 rounded-md border border-input px-2 py-2 text-sm file:me-2 file:font-medium";

export function OfflineScenePanel({ hasScene, onSceneChange, children }: Props) {
  const [status, setStatus] = useState<ImportStatus>({ state: "idle" });
  const loading = status.state === "loading";

  async function importScene(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const files = new FormData(event.currentTarget);
    const image = files.get("image");
    const metadata = files.get("metadata");
    if (!(image instanceof File) || !(metadata instanceof File)) return;

    setStatus({ state: "loading" });
    try {
      onSceneChange(await offlineImagery.load({ image, metadata }));
      setStatus({ state: "success", message: "Scene loaded from local files." });
    } catch (error) {
      const message = error instanceof SyntaxError ? "The scene manifest contains invalid JSON."
        : error instanceof Error ? error.message : "Unable to read the scene.";
      setStatus({ state: "error", message });
    }
  }

  return (
    <aside aria-labelledby="offline-title" className="shrink-0 border-t border-line bg-surface p-5 md:w-80 md:border-t-0 md:border-l">
      <h2 id="offline-title" className="flex items-center gap-2 font-medium">
        <img src="/icons8/image-file.svg" width="20" height="20" alt="" />
        Offline imagery
      </h2>
      <p id="offline-help" className="mt-2 mb-4 text-sm leading-relaxed text-muted">
        Import a satellite export and its matching scene manifest. Both files stay on this device.
      </p>
      <form aria-describedby="offline-help" aria-busy={loading} className="flex flex-col gap-4 text-sm" onSubmit={importScene}>
        <label>
          Satellite image
          <input className={fileInputClasses} name="image" type="file" accept="image/png,image/jpeg,image/webp" required />
        </label>
        <label>
          Scene manifest
          <input className={fileInputClasses} name="metadata" type="file" accept=".json,application/json" required />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button className="min-h-11" type="submit" disabled={loading}>
            {loading ? "Loading…" : "Load scene"}
          </Button>
          {hasScene && (
            <Button type="button" variant="ghost" className="min-h-11" disabled={loading} onClick={() => {
              onSceneChange(null);
              setStatus({ state: "success", message: "Scene cleared." });
            }}>
              Clear scene
            </Button>
          )}
        </div>
      </form>
      <div className="mt-3 text-sm">
        <p role="status" className="text-muted">{status.state === "success" ? status.message : ""}</p>
        <p role="alert" className="text-error-text">{status.state === "error" ? status.message : ""}</p>
      </div>
      {children}
    </aside>
  );
}
