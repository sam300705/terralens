import { useState, type FormEvent, type SyntheticEvent } from "react";
import { ReviewExport } from "../demo/ReviewExport";
import type { ReviewEvidence } from "../demo/reviewReport";
import { defaults, height, isRegion, isSensor, regions, sensors, todayUtc, validDate, width, worldview, type Comparison } from "./gibsConfig";

const limits = [
  "These are dated true-color visualizations from NASA GIBS, not raw science files or a flood-extent map.",
  "Clouds and missing coverage can obscure the surface; missing data must not be interpreted as dry land.",
];
const states = ["loading", "ready", "empty", "error"] as const;
type FrameState = (typeof states)[number];

function fromUrl(): Comparison {
  const q = new URLSearchParams(window.location.search);
  const region = q.get("region"), sensor = q.get("sensor"), before = q.get("before"), after = q.get("after");
  if (isRegion(region) && isSensor(sensor) && validDate(before, sensor) && validDate(after, sensor) && before < after) {
    return { region, sensor, before, after };
  }
  return defaults;
}

function dateOffset(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function Scene({ title, date, active, state, onState }: {
  title: string; date: string; active: Comparison; state: FrameState; onState: (state: FrameState) => void;
}) {
  const url = "/api/nasa?" + new URLSearchParams({ region: active.region, sensor: active.sensor, date });
  function inspect(event: SyntheticEvent<HTMLImageElement>) {
    const image = event.currentTarget;
    if (image.naturalWidth !== width || image.naturalHeight !== height) return onState("error");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const context = canvas.getContext("2d");
    if (!context) return onState("error");
    try {
      context.drawImage(image, 0, 0, 32, 32);
      const rgba = context.getImageData(0, 0, 32, 32).data;
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] > 0) return onState("ready");
      onState("empty");
    } catch {
      onState("error");
    }
  }

  return (
    <figure className="min-w-0 overflow-hidden rounded-2xl border border-line bg-surface">
      <figcaption className="border-b border-line px-4 py-3 sm:px-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">{title}</p>
        <p className="mt-1 text-lg font-semibold tabular-nums"><time dateTime={date}>{date}</time></p>
      </figcaption>
      <div className="relative aspect-[75/62] bg-map-surface">
        {state !== "error" && state !== "empty" && (
          <img src={url} width={width} height={height} onLoad={inspect} onError={() => onState("error")}
            alt={`NASA ${sensors[active.sensor].label} true color near ${regions[active.region].label} on ${date}`}
            className={`h-full w-full object-contain ${state === "ready" ? "" : "opacity-0"}`} />
        )}
        {state !== "ready" && (
          <p role="status" className="absolute inset-0 flex items-center justify-center p-5 text-center text-sm text-muted">
            {state === "loading" ? "Loading from NASA…" : state === "empty" ? "NASA returned no visible coverage for this date. Try a nearby date." : "NASA imagery could not load. Retry or open the source."}
          </p>
        )}
      </div>
      <a className="inline-flex min-h-11 items-center px-4 text-sm text-primary underline underline-offset-4 sm:px-5" href={worldview(active, date)}>
        View {date} in NASA Worldview
      </a>
    </figure>
  );
}

export function NasaExplorer() {
  const [active, setActive] = useState(fromUrl);
  const [draft, setDraft] = useState<Comparison>(active);
  const [beforeState, setBeforeState] = useState<FrameState>("loading");
  const [afterState, setAfterState] = useState<FrameState>("loading");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");

  function show(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validDate(draft.before, draft.sensor) || !validDate(draft.after, draft.sensor) || draft.before >= draft.after) {
      setError("Choose two valid dates for this sensor. The reference must come first.");
      return;
    }
    setError("");
    setBeforeState("loading");
    setAfterState("loading");
    setRevision(rev => rev + 1);
    setActive(draft);
    window.history.replaceState(null, "", "/?" + new URLSearchParams({ view: "nasa", ...draft }));
  }

  function pickSensor(value: string) {
    if (!isSensor(value)) return;
    setDraft(previous => value === "viirs" && (!validDate(previous.before, value) || !validDate(previous.after, value))
      ? { ...previous, sensor: value, before: dateOffset(14), after: dateOffset(7) }
      : { ...previous, sensor: value });
  }

  const evidence: ReviewEvidence = {
    id: `nasa-${active.region}-${active.before}-${active.after}`,
    title: `NASA imagery comparison · ${sensors[active.sensor].label}`,
    location: regions[active.region].label,
    scenes: [
      { role: "Reference", acquired: active.before, source: "NASA GIBS true color" },
      { role: "Comparison", acquired: active.after, source: "NASA GIBS true color" },
    ],
    sources: [
      { label: "Reference in NASA Worldview", url: worldview(active, active.before) },
      { label: "Comparison in NASA Worldview", url: worldview(active, active.after) },
    ],
    limitations: limits,
  };

  const field = "mt-1.5 min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm";
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-5 py-3 sm:px-9">
          <a href="/" className="text-lg font-semibold tracking-tight">TerraLens</a>
          <nav aria-label="TerraLens workspace" className="flex flex-wrap gap-2">
            <a href="/?demo=assam" className="inline-flex min-h-11 items-center px-2 text-sm text-muted hover:text-foreground">Assam optical case</a>
            <a href="/?demo=silchar" className="inline-flex min-h-11 items-center px-2 text-sm text-muted hover:text-foreground">Silchar radar case</a>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1280px] px-5 pb-12 pt-8 sm:px-9 sm:pt-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Satellite imagery · NASA Earthdata</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">NASA imagery explorer</h1>
        <p className="mt-3 max-w-[70ch] text-sm leading-6 text-muted sm:text-base">Choose a location, one sensor and two dates. TerraLens requests the same map extent from NASA GIBS for both dates. No sign-in is needed.</p>

        <form noValidate onSubmit={show} className="mt-8 rounded-2xl border border-line bg-surface p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="min-w-0">
              <label htmlFor="nasa-region" className="block text-sm font-medium">Location</label>
              <select id="nasa-region" value={draft.region} onChange={e => { const value = e.target.value; if (isRegion(value)) setDraft(d => ({ ...d, region: value })); }} className={field}>
                {Object.entries(regions).map(([id, region]) => <option key={id} value={id}>{region.label}</option>)}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="nasa-sensor" className="block text-sm font-medium">Sensor</label>
              <select id="nasa-sensor" value={draft.sensor} onChange={e => pickSensor(e.target.value)} className={field}>
                {Object.entries(sensors).map(([id, sensor]) => <option key={id} value={id}>{sensor.label}</option>)}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="nasa-before" className="block text-sm font-medium">Reference date</label>
              <input id="nasa-before" type="date" value={draft.before} min={sensors[draft.sensor].min} max={todayUtc()}
                className={field} onChange={e => setDraft(d => ({ ...d, before: e.target.value }))} />
            </div>
            <div className="min-w-0">
              <label htmlFor="nasa-after" className="block text-sm font-medium">Comparison date</label>
              <input id="nasa-after" type="date" value={draft.after} min={sensors[draft.sensor].min} max={todayUtc()}
                className={field} onChange={e => setDraft(d => ({ ...d, after: e.target.value }))} />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">Load comparison</button>
            {error && <p role="alert" className="text-sm text-error-text">{error}</p>}
          </div>
        </form>

        <section className="mt-8" aria-labelledby="compare-heading">
          <h2 id="compare-heading" className="text-xl font-semibold">{regions[active.region].label}</h2>
          <p className="mt-1 text-sm text-muted">{sensors[active.sensor].label} · True-color imagery · Dates in UTC</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Scene key={`before-${revision}`} title="Reference" active={active} date={active.before} state={beforeState} onState={setBeforeState} />
            <Scene key={`after-${revision}`} title="Comparison" active={active} date={active.after} state={afterState} onState={setAfterState} />
          </div>
          <p className="mt-4 text-sm leading-6 text-muted">Source: NASA Global Imagery Browse Services (GIBS). {limits[0]} {limits[1]}</p>
          {beforeState === "ready" && afterState === "ready" && <ReviewExport key={revision} evidence={evidence} />}
        </section>
      </div>
    </main>
  );
}
