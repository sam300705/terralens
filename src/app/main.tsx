import { useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { GeoJsonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { Map, NavigationControl } from "maplibre-gl";
import { MotionConfig } from "motion/react";
import { Button } from "@/components/ui/button";
import { graticule } from "@/geo/graticule";
import { offlineImagery } from "@/geo/offline";
import type { ImageryScene } from "@/geo/providers";
import "maplibre-gl/dist/maplibre-gl.css";
import "./styles.css";

function TerrainMap({ scene }: { scene: ImageryScene | null }) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map | null>(null);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let instance: Map;
    try {
      instance = new Map({
        container: container.current,
        style: {
          version: 8,
          sources: {},
          layers: [{ id: "background", type: "background", paint: { "background-color": "#141d20" } }],
        },
        center: [78, 22],
        zoom: 2,
      });
    } catch {
      setMapError(true);
      return;
    }
    instance.addControl(new NavigationControl({ showCompass: false }));
    instance.once("load", () => {
      instance.addControl(new MapboxOverlay({
        layers: [new GeoJsonLayer({
          id: "coordinate-grid",
          data: graticule,
          getLineColor: [116, 156, 161, 90],
          lineWidthMinPixels: 1,
        })],
      }));
      setMap(instance);
    });
    return () => instance.remove();
  }, []);

  useEffect(() => {
    if (!map || !scene) return;
    const [west, south, east, north] = scene.bounds;
    const url = URL.createObjectURL(scene.image);
    map.addSource("scene", {
      type: "image",
      url,
      coordinates: [[west, north], [east, north], [east, south], [west, south]],
    });
    map.addLayer({ id: "scene", source: "scene", type: "raster", paint: { "raster-fade-duration": 0 } });
    map.fitBounds([[west, south], [east, north]], { padding: 36, duration: 0 });
    return () => {
      if (map.getLayer("scene")) map.removeLayer("scene");
      if (map.getSource("scene")) map.removeSource("scene");
      URL.revokeObjectURL(url);
    };
  }, [map, scene]);

  return (
    <section className="relative min-h-[24rem] flex-1 bg-[#141d20]" aria-label="Map workspace">
      <div className="absolute inset-0">
        <div ref={container} className="h-full w-full" data-ready={Boolean(map)} data-testid="map" />
      </div>
      {mapError && <p role="alert" className="relative p-4">Map rendering requires WebGL.</p>}
      <div className="pointer-events-none absolute bottom-4 left-4 max-w-[70%] rounded bg-background p-3 text-xs">
        {scene ? (
          <><p>{scene.source} · {scene.acquiredAt}</p><p>{scene.attribution}</p></>
        ) : <p>Coordinate grid · No imagery loaded</p>}
      </div>
    </section>
  );
}

function App() {
  const [scene, setScene] = useState<ImageryScene | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function importScene(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const files = new FormData(event.currentTarget);
    const image = files.get("image");
    const metadata = files.get("metadata");
    if (!(image instanceof File) || !(metadata instanceof File)) return;

    setLoading(true);
    setMessage("");
    try {
      setScene(await offlineImagery.load({ image, metadata }));
      setMessage("Scene loaded from local files.");
    } catch (error) {
      setMessage(error instanceof SyntaxError ? "The scene manifest contains invalid JSON."
        : error instanceof Error ? error.message : "Unable to read the scene.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-dvh flex-col bg-background text-foreground">
        <header className="border-b border-white/15 px-5 py-4">
          <h1 className="text-lg font-semibold">TerraLens</h1>
        </header>
        <div className="flex flex-1 flex-col md:flex-row">
          <TerrainMap scene={scene} />
          <aside className="border-t border-white/15 p-5 md:w-80 md:border-t-0 md:border-l">
            <h2 className="mb-3 flex items-center gap-2 font-medium"><img src="/icons8/image-file.svg" width="20" height="20" alt="" />Offline imagery</h2>
            <form className="flex flex-col gap-4 text-sm" onSubmit={importScene}>
              <label>Satellite image<input className="mt-1 block max-w-full" name="image"
                type="file" accept="image/png,image/jpeg,image/webp" required /></label>
              <label>Scene manifest<input className="mt-1 block max-w-full" name="metadata"
                type="file" accept=".json,application/json" required /></label>
              <Button className="self-start" type="submit" disabled={loading}>
                {loading ? "Loading…" : "Load scene"}
              </Button>
            </form>
            <p className="mt-3 text-sm" aria-live="polite">{message}</p>
          </aside>
        </div>
      </main>
    </MotionConfig>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
