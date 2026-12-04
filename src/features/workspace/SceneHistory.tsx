import type { ImageryScene } from "@/geo/providers";

export type HistoryEntry = ImageryScene & { id: number };

type Props = {
  entries: HistoryEntry[];
  active: number | null;
  reference: number | null;
  onSelect: (id: number) => void;
  onCompare: (id: number | null) => void;
};

const selectClasses = "block mt-1 min-h-11 w-full rounded-md border border-input bg-surface px-2 text-sm";

export function SceneHistory({ entries, active, reference, onSelect, onCompare }: Props) {
  if (!entries.length) return null;

  return (
    <section aria-labelledby="history-title" className="mt-4 space-y-3 border-t border-line pt-4">
      <h2 id="history-title" className="font-medium">Scene history</h2>
      <p className="text-xs text-muted">This session’s imports, newest acquisition first.</p>
      <label className="block text-sm">
        Active scene
        <select className={selectClasses} value={active ?? ""} onChange={(event) => onSelect(Number(event.target.value))}>
          <option value="" disabled>Choose a scene</option>
          {entries.map((scene) => (
            <option key={scene.id} value={scene.id}>{scene.acquiredAt} · {scene.source}</option>
          ))}
        </select>
      </label>
      {entries.length > 1 && active !== null && (
        <label className="block text-sm">
          Compare with
          <select className={selectClasses} value={reference ?? ""} onChange={(event) => {
            onCompare(event.target.value === "" ? null : Number(event.target.value));
          }}>
            <option value="">Single scene</option>
            {entries.filter((scene) => scene.id !== active).map((scene) => (
              <option key={scene.id} value={scene.id}>{scene.acquiredAt} · {scene.source}</option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}
