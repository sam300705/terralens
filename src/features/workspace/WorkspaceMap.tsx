import { useEffect, useRef, useState } from "react";
import { GeoJsonLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { Map, NavigationControl } from "maplibre-gl";
import { graticule } from "@/geo/graticule";
import type { ImageryScene } from "@/geo/providers";
import "maplibre-gl/dist/maplibre-gl.css";

type Props = {
  scene: ImageryScene | null;
  label?: string;
  testId?: string;
  fitScene?: boolean;
  onMapChange: (map: Map | null) => void;
};

export function WorkspaceMap({ scene, label = "Map workspace", testId = "map", fitScene = true, onMapChange }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Map | null>(null);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let instance: Map;
    try {
      const surface = getComputedStyle(container.current).getPropertyValue("--map-surface").trim();
      instance = new Map({
        container: container.current,
        style: {
          version: 8,
          sources: {},
          layers: [{ id: "background", type: "background", paint: { "background-color": surface } }],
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
      onMapChange(instance);
    });
    return () => {
      onMapChange(null);
      instance.remove();
    };
  }, [onMapChange]);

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
    if (fitScene) map.fitBounds([[west, south], [east, north]], { padding: 36, duration: 0 });
    return () => {
      if (map.getLayer("scene")) map.removeLayer("scene");
      if (map.getSource("scene")) map.removeSource("scene");
      URL.revokeObjectURL(url);
    };
  }, [map, scene, fitScene]);

  return (
    <section className="relative isolate min-h-96 flex-1 bg-map-surface" aria-label={label}>
      <div className="absolute inset-0">
        <div ref={container} className="h-full w-full" data-ready={Boolean(map)} data-testid={testId} />
      </div>
      {label !== "Map workspace" && (
        <span className="absolute top-3 left-3 z-1 rounded-md border border-line bg-surface px-3 py-2 text-xs">
          {label}
        </span>
      )}
      {mapError ? (
        <p role="alert" className="relative mx-4 my-4 rounded-md bg-surface p-3 text-sm">
          Map rendering requires WebGL. Enable hardware acceleration and reload the workspace.
        </p>
      ) : !map && (
        <p role="status" className="relative mx-4 my-4 w-fit rounded-md bg-surface p-3 text-sm">
          Preparing the map…
        </p>
      )}
      <div className="absolute bottom-10 left-3 z-1 max-w-[calc(100%-2rem)] rounded-md border border-line bg-surface px-3 py-2 text-xs wrap-anywhere md:max-w-3/4">
        {scene ? (
          <><p>{scene.source} · <time dateTime={scene.acquiredAt}>{scene.acquiredAt}</time></p>
            <p className="mt-1 text-muted">{scene.attribution}</p></>
        ) : <p className="text-muted">Coordinate grid · No imagery loaded</p>}
      </div>
    </section>
  );
}
