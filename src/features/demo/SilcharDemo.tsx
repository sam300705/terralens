import { silcharCase } from "./silcharCase";

const fields = [
  ["Sensor", silcharCase.acquisition.platform],
  ["Orbit and frame", `Track ${silcharCase.acquisition.relativeOrbit} · Frame ${silcharCase.acquisition.frame}`],
  ["Direction", silcharCase.acquisition.direction],
  ["Mode", silcharCase.acquisition.mode],
  ["Polarization", silcharCase.acquisition.polarization],
  ["Product", silcharCase.acquisition.product],
] as const;

const checklist = [
  { label: "Catalog pairing", detail: "Two acquisitions match on orbit, frame, direction and polarization.", ready: true },
  { label: "Processing and alignment", detail: "Render both dates with the same area, polarization and display scale.", ready: false },
  { label: "Flood interpretation", detail: "Check against a documented agency product. Do not estimate extent from metadata.", ready: false },
] as const;

export function SilcharDemo() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-3 sm:px-9">
          <a href="/" className="text-lg font-semibold tracking-tight">TerraLens</a>
          <nav aria-label="Evidence cases" className="flex flex-wrap gap-x-2">
            <a href="/?demo=assam" className="inline-flex min-h-11 items-center px-2 text-sm text-muted hover:text-foreground">Assam optical</a>
            <a href="/?demo=silchar" aria-current="page" className="inline-flex min-h-11 items-center px-2 text-sm text-primary underline underline-offset-4">Silchar radar</a>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1240px] px-5 pb-12 pt-8 sm:px-9 sm:pt-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Evidence case 02 · Assam, 2022</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-5xl">{silcharCase.title}</h1>
        <p className="mt-3 max-w-[68ch] text-sm leading-6 text-muted sm:text-base">
          {silcharCase.location}. Review the source and compatibility of two radar acquisitions before interpreting flood evidence.
        </p>
        <p className="mt-5 inline-block rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-primary">Catalog records verified · Imagery not rendered</p>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)]">
          <section aria-labelledby="evidence-pair" className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
            <h2 id="evidence-pair" className="text-xl font-semibold">Acquisition pair</h2>
            <p className="mt-1 text-sm text-muted">Coverage checked at the Silchar sample point: {silcharCase.point.latitude}° N, {silcharCase.point.longitude}° E.</p>
            <ol className="mt-5 grid gap-3 sm:grid-cols-2">
              {silcharCase.scenes.map((scene) => (
                <li key={scene.id} className="min-w-0 rounded-xl border border-line bg-background p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">{scene.role}</p>
                  <time dateTime={scene.acquiredAt} className="mt-2 block text-xl font-semibold tabular-nums">{scene.date}</time>
                  <p className="mt-1 text-sm text-muted">{scene.acquiredAt.slice(11, 19)} UTC</p>
                  <details className="mt-3 text-sm">
                    <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-primary underline underline-offset-4">Catalog ID</summary>
                    <code className="mt-1 block select-all break-all text-xs leading-5 text-muted">{scene.id}</code>
                  </details>
                </li>
              ))}
            </ol>
            <h3 className="mt-6 text-sm font-semibold">Shared acquisition settings</h3>
            <dl className="mt-2 grid grid-cols-2 gap-3 border-y border-line py-4 sm:grid-cols-3">
              {fields.map(([name, value]) => (
                <div key={name} className="min-w-0">
                  <dt className="text-xs text-muted">{name}</dt>
                  <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm leading-6 text-muted">{silcharCase.limits}</p>
          </section>

          <aside aria-labelledby="review-title" className="self-start rounded-2xl border border-line bg-surface p-5 sm:p-6">
            <h2 id="review-title" className="text-xl font-semibold">Evidence readiness</h2>
            <ol className="mt-4">
              {checklist.map(({ label, detail, ready }) => (
                <li key={label} className="border-t border-line py-3">
                  <p className="text-xs font-semibold text-primary">{ready ? "Confirmed" : "Pending"}</p>
                  <p className="mt-1 text-sm font-semibold">{label}</p>
                  <p className="mt-1 text-sm leading-5 text-muted">{detail}</p>
                </li>
              ))}
            </ol>
            <div className="mt-2 grid">
              <a className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4" href={silcharCase.sources.catalog}>View both records in the ASF catalog</a>
              <a className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4" href={silcharCase.sources.event}>Open Sentinel Asia’s event sources</a>
              <a className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4" href={silcharCase.sources.method}>Read the processing plan</a>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted">{silcharCase.attribution}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
