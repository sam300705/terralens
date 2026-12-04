import { useMemo, useState } from "react";
import type { Map } from "maplibre-gl";
import { MotionConfig } from "motion/react";
import { OfflineScenePanel } from "@/features/workspace/OfflineScenePanel";
import { SceneHistory, type HistoryEntry } from "@/features/workspace/SceneHistory";
import { WorkspaceMap } from "@/features/workspace/WorkspaceMap";
import { useLinkedMaps } from "@/features/workspace/useLinkedMaps";
import type { Bounds, ImageryScene } from "@/geo/providers";

const HISTORY_LIMIT = 8;

export default function WorkspaceApp() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [referenceId, setReferenceId] = useState<number | null>(null);
  const [primaryMap, setPrimaryMap] = useState<Map | null>(null);
  const [referenceMap, setReferenceMap] = useState<Map | null>(null);
  const active = history.find((entry) => entry.id === activeId) ?? null;
  const reference = history.find((entry) => entry.id === referenceId) ?? null;
  const compare = Boolean(active && reference);
  const sharedExtent = useMemo<Bounds | null>(() => {
    if (!active || !reference) return null;
    const a = active.bounds;
    const b = reference.bounds;
    return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  }, [active, reference]);
  const hasSharedCoverage = !active || !reference || (
    Math.max(active.bounds[0], reference.bounds[0]) < Math.min(active.bounds[2], reference.bounds[2])
    && Math.max(active.bounds[1], reference.bounds[1]) < Math.min(active.bounds[3], reference.bounds[3])
  );

  useLinkedMaps(primaryMap, referenceMap, sharedExtent);

  function importScene(scene: ImageryScene | null) {
    setReferenceId(null);
    if (!scene) {
      setActiveId(null);
      return;
    }
    const id = (history[0]?.id ?? 0) + 1;
    setHistory([{ ...scene, id }, ...history].slice(0, HISTORY_LIMIT));
    setActiveId(id);
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-dvh flex-col bg-background text-foreground">
        <header className="flex flex-wrap items-baseline gap-3 border-b border-line px-5 py-3.5">
          <h1 className="text-lg font-semibold tracking-tight">TerraLens</h1>
          <span className="text-xs text-muted">Observation workspace</span>
          <nav aria-label="Evidence demos" className="ml-auto flex flex-wrap items-center gap-2">
            <a href="/?view=nasa" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground">Explore NASA imagery</a>
            <a href="/?demo=assam" className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 text-sm font-medium text-primary hover:bg-surface">Open Assam demo</a>
            <a href="/?demo=silchar" className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 text-sm font-medium text-primary hover:bg-surface">Open Silchar demo</a>
          </nav>
        </header>
        <div className="flex flex-1 flex-col md:flex-row">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex min-w-0 flex-1 flex-col gap-px bg-line lg:flex-row">
              <WorkspaceMap
                scene={active} label={compare ? "Active map" : undefined}
                fitScene={!compare} onMapChange={setPrimaryMap}
              />
              {compare && (
                <WorkspaceMap scene={reference} label="Reference map" testId="reference-map"
                  fitScene={false} onMapChange={setReferenceMap} />
              )}
            </div>
            {compare && (
              <p role="status" className="border-t border-line px-4 py-2 text-xs text-muted">
                {hasSharedCoverage ? "Map views are synchronized." : "The scene footprints do not overlap."}
              </p>
            )}
          </div>
          <OfflineScenePanel hasScene={Boolean(active)} onSceneChange={importScene}>
            <SceneHistory
              entries={history.toSorted((a, b) => Date.parse(b.acquiredAt) - Date.parse(a.acquiredAt))}
              active={activeId} reference={referenceId}
              onSelect={(id) => {
                setActiveId(id);
                if (id === referenceId) setReferenceId(null);
              }}
              onCompare={setReferenceId}
            />
          </OfflineScenePanel>
        </div>
      </main>
    </MotionConfig>
  );
}

