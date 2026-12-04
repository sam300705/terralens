import { useState } from "react";
import { assamCase } from "./assamCase";

import { ReviewExport } from "./ReviewExport";
import type { ReviewEvidence } from "./reviewReport";

const evidence: ReviewEvidence = {
  id: assamCase.id,
  title: assamCase.title,
  location: assamCase.location,
  scenes: assamCase.scenes.map(scene => ({ role: scene.role, acquired: scene.dateISO, source: `${scene.sensor} · NASA Earth Observatory` })),
  sources: [{ label: "NASA Earth Observatory", url: assamCase.sourceUrl }],
  limitations: [assamCase.limitation, "Cloud or missing coverage is unknown. This case does not measure flood extent."],
};

const [reference, event] = assamCase.scenes;

export function AssamDemo() {
  const [view, setView] = useState<"side-by-side" | "slider">("side-by-side");
  const [position, setPosition] = useState(50);
  const [failed, setFailed] = useState<string[]>([]);
  const imageFailed = (role: string) => setFailed((previous) => previous.includes(role) ? previous : [...previous, role]);

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-9">
          <p className="font-semibold tracking-tight">TerraLens <span className="ml-2 text-sm font-normal text-muted">/ Evidence workspace</span></p>
          <nav aria-label="Evidence cases" className="flex flex-wrap items-center gap-2">
            <a className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-primary hover:bg-surface" href="/?demo=silchar">Explore Silchar radar</a>
            <a className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 text-sm font-medium hover:bg-surface" href="/">Open map workspace</a>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-9 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Historical case study · Assam, 2012</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">{assamCase.title}</h1>
        <p className="mt-3 text-sm text-muted sm:text-base">{assamCase.location}. Compare two NASA observations of the same area.</p>
        <div className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,2.2fr)_minmax(300px,1fr)]">
          <section aria-labelledby="compare-title" className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="compare-title" className="text-xl font-semibold">Compare scenes</h2>
              <div role="group" aria-label="Comparison mode" className="flex max-w-full flex-wrap gap-2">
                {([["side-by-side", "Side by side"], ["slider", "Swipe slider"]] as const).map(([mode, label]) => (
                  <button key={mode} type="button" aria-pressed={view === mode} onClick={() => setView(mode)}
                    className="min-h-11 rounded-lg border border-line px-3 text-sm font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {assamCase.scenes.map((scene) => (
                <div key={scene.role} className="min-w-0 rounded-xl border border-line bg-background p-3 sm:p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-primary">{scene.role}</p>
                  <time dateTime={scene.dateISO} className="mt-1 block text-base font-semibold sm:text-lg">{scene.date}</time>
                  <p className="text-xs text-muted sm:text-sm">{scene.sensor} · false color</p>
                </div>
              ))}
            </div>
            {failed.length > 0 && <p role="alert" className="mt-4 text-sm text-error-text">Could not load: {failed.join(", ")}. <a className="underline" href={assamCase.sourceUrl}>Open the NASA source instead.</a></p>}
            {view === "side-by-side" ? (
              <div className="mt-3 grid grid-cols-2 gap-3">
                {assamCase.scenes.map((scene) => (
                  <img key={scene.role} src={scene.image} alt={scene.alt} width={700} height={466}
                    onError={() => imageFailed(scene.role)} className="aspect-[700/466] h-auto w-full rounded-lg bg-map-surface object-contain" />
                ))}
              </div>
            ) : (
              <>
                <div className="relative mt-3 aspect-[700/466] overflow-hidden rounded-lg bg-map-surface">
                  <img src={event.image} alt={event.alt} width={700} height={466} onError={() => imageFailed(event.role)} className="absolute inset-0 h-full w-full object-contain" />
                  <img src={reference.image} alt={reference.alt} width={700} height={466} onError={() => imageFailed(reference.role)} className="absolute inset-0 h-full w-full object-contain" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }} />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 bg-white" style={{ left: `${position}%` }} />
                </div>
                <label className="mt-4 block text-sm font-medium" htmlFor="scene-divider">Reference image visible: {position}%</label>
                <input id="scene-divider" className="min-h-11 w-full accent-primary" type="range" min={0} max={100} value={position}
                  aria-valuetext={`${position}% reference image visible`} onChange={(e) => setPosition(Number(e.target.value))} />
                <p className="text-xs text-muted">Use the arrow keys or drag the slider to move the divider.</p>
              </>
            )}
            <p className="mt-4 text-sm text-muted">{assamCase.limitation}</p>
          </section>
          <aside aria-labelledby="review-title" className="self-start rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Evidence check</p>
            <h2 id="review-title" className="mt-2 text-2xl font-semibold">Needs review</h2>
            <p className="mt-3 text-sm leading-6 text-muted">Check the river and floodplain in both dates. A visible change is evidence for review, not a measured flood area.</p>
            <details className="mt-5 rounded-xl border border-line bg-background p-4">
              <summary className="cursor-pointer text-sm font-semibold">Review checklist</summary>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
                <li>Verify the scene dates, sensors and source.</li>
                <li>Mark clouds and areas without usable evidence as unknown, not dry.</li>
                <li>Use an independently validated layer before reporting affected area.</li>
              </ol>
            </details>
            <ReviewExport evidence={evidence} />
            <p className="mt-6 text-xs leading-5 text-muted">{assamCase.attribution}</p>
            <a href={assamCase.sourceUrl} className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-4">NASA imagery and source notes</a>
          </aside>
        </div>
      </div>
    </main>
  );
}
