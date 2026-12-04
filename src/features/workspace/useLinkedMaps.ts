import { useEffect } from "react";
import type { Map } from "maplibre-gl";
import type { Bounds } from "@/geo/providers";

export function useLinkedMaps(primary: Map | null, reference: Map | null, extent: Bounds | null) {
  useEffect(() => {
    if (!primary || !reference || !extent) return;

    let synchronizing = false;
    function copyCamera(from: Map, to: Map) {
      if (synchronizing) return;
      synchronizing = true;
      try {
        to.jumpTo({
          center: from.getCenter(),
          zoom: from.getZoom(),
          bearing: from.getBearing(),
          pitch: from.getPitch(),
        });
      } finally {
        synchronizing = false;
      }
    }
    const syncFromPrimary = () => copyCamera(primary, reference);
    const syncFromReference = () => copyCamera(reference, primary);
    const [west, south, east, north] = extent;

    // Wait one frame for the new two-pane layout to settle before calculating the fit.
    const frame = requestAnimationFrame(() => {
      primary.resize();
      reference.resize();
      primary.fitBounds([[west, south], [east, north]], { padding: 36, duration: 0 });
      syncFromPrimary();
      primary.on("move", syncFromPrimary);
      reference.on("move", syncFromReference);
    });
    return () => {
      cancelAnimationFrame(frame);
      primary.off("move", syncFromPrimary);
      reference.off("move", syncFromReference);
    };
  }, [primary, reference, extent]);
}
