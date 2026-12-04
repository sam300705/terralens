# TerraLens

TerraLens is an independent Earth observation portfolio project. It explores how a flood reviewer can compare dated satellite observations, trace each image back to its source, and flag what still needs verification.

## Start here: 60-second portfolio walkthrough

1. **[Compare optical imagery in Assam (2012)](https://terralens-sigma.vercel.app/?demo=assam).** Switch from side-by-side to the swipe slider and use the arrow keys to move the divider. The dates, sensors and source stay visible while you compare.
2. **[Review radar evidence from Silchar (2022)](https://terralens-sigma.vercel.app/?demo=silchar).** Compare two Sentinel-1A VV observations over the same area at the same display scale. Expand a catalog ID to inspect the acquisition, then check which review steps are still pending.
3. **Export an evidence review.** Open the review panel in either case, choose a review status, and optionally add notes. Download a plain-text record with the scene dates, sources and limitations. The report is created in the browser, with no upload.
4. **[Inspect the design](https://www.figma.com/design/FA8MUVCtcrjQwOiK0oWLJm?node-id=1-71).** The Figma case study shows desktop and mobile decisions. The live demos above work without sign-in or Figma access.

**Design question:** How do we keep two scenes easy to compare without making uncertainty easy to miss? Both cases keep acquisition details beside the images and separate visual observations from claims that need independent evidence. TerraLens does not report a flood-area estimate. The browser and API suite includes keyboard comparison, source metadata, offline import, and review download checks. Participant usability testing has not yet been conducted.

## Explore imagery directly from NASA

[Open the NASA imagery explorer](https://terralens-sigma.vercel.app/?view=nasa). Choose Tezpur or Silchar, one sensor, and two UTC dates. The comparison uses equal extents on the (Web Mercator) imagery grid. Copy the page URL to share the dates and location. When both images load, you can export a local evidence review. This does not calculate flood extent.

The no-key `GET /api/nasa?region=tezpur&sensor=terra&date=2012-07-02` endpoint requests dated NASA [GIBS](https://www.earthdata.nasa.gov/data/projects/gibs) true-color visualizations. The endpoint accepts two fixed regions and two fixed sensors (Terra MODIS and NOAA-20 VIIRS), validates dates, limits the output to a 600 × 496 PNG and sets a request timeout. It does not proxy arbitrary URLs. Latest availability depends on the chosen sensor and NASA’s processing; cloud and coverage gaps remain possible.

## Open the Assam comparison

[Open the no-login Assam demo](https://terralens-sigma.vercel.app/?demo=assam). Compare two [NASA Earth Observatory false-color MODIS scenes](https://science.nasa.gov/earth/earth-observatory/flooding-in-northeastern-india-78425/), dated 18 June and 2 July 2012, side by side or with a keyboard-operable divider. The review checklist explains which observations need independent verification.

The packaged case works without a live imagery account. `GET /api/demo` exposes the same read-only provenance metadata on Vercel. NASA’s published JPEGs are display images, not verified EPSG:3857 map inputs. The demo does not calculate flood extent. Imagery credit: NASA Earth Observatory, using data from the LANCE MODIS Rapid Response Team at NASA GSFC.

## Explore the Silchar radar evidence

[Open the Silchar evidence case](https://terralens-sigma.vercel.app/?demo=silchar) to review two catalog-confirmed Sentinel-1A acquisitions from June 2022. This is a separate event from the 2012 optical case. It shows matching acquisition settings and two terrain-corrected VV radar images on a common display scale. No flood area is estimated. The metadata is also available at `GET /api/demo?case=silchar`. See the [radar evidence notes](docs/radar-evidence.md) for sources and acceptance criteria.

## Foundation in progress

The current build includes the map workspace, provider boundaries, provisional design tokens, and an offline comparison workflow. Live catalog search, SAR-specific interpretation and flood review have separate acceptance criteria.

- [Architecture and delivery phases](docs/architecture.md)
- [UX structure and Figma design foundation](docs/ux-and-design.md)

![TerraLens foundation with coordinate grid and offline imagery inspector](docs/screenshots/workspace-desktop.png)

The screenshot shows the initial workspace before a scene is loaded. [View the mobile layout](docs/screenshots/workspace-mobile.png).

## Development

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
npm run build
npx playwright install chromium
npm test
```

Playwright serves the production build on port 4173. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use an existing Chromium binary. For example, on the Codex Cloud machine use `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm test`.

## Offline demonstration

Run the local app and select a genuine, north-up satellite export in PNG, JPEG or WebP format. The raster must be projected in EPSG:3857. Select a matching JSON manifest beside it. Use the true acquisition timestamp, source and required attribution from the export. Export mosaics with a verified single acquisition timestamp for this initial workflow.

| Manifest field | Value |
| --- | --- |
| `crs` | `EPSG:3857` |
| `bounds` | Four WGS84 degrees in west, south, east, north order for the raster edges. Use bounds within ±85° latitude that do not cross the antimeridian. |
| `acquiredAt` | ISO 8601 acquisition timestamp |
| `source` | Sensor or collection and scene identifier |
| `attribution` | Provider credit for the export |

The image and manifest stay in browser memory. The app displays the supplied provenance. Verify the provenance when preparing the demonstration. Choose **Clear scene** to remove the active raster from the map. The eight most recently imported scenes remain available in session history, ordered by acquisition date. Select **Compare with** to open linked maps and inspect their provenance independently. Reload the page to release the session history. Keep the production build and approved exports on the demo machine to run without internet access.

## Architecture

- `src/app` composes the React workspace and defines the semantic theme. `src/features/workspace` owns the MapLibre view and the offline scene inspector. deck.gl renders vector overlays. Turf builds the initial coordinate grid.
- `src/geo` defines imagery and vector provider contracts. The browser file adapter is the default imagery path. CARTO is optional and currently unavailable under the Cloud proxy policy. A future CARTO adapter can implement `VectorProvider` and return GeoJSON to the same overlay renderer.
- `server/sentinel.ts` owns the Copernicus Data Space Sentinel Hub token exchange and bounded Sentinel-2 L2A true-color render. `api/sentinel.ts` exposes a credential-gated server-to-server Vercel Function. The map’s offline import works independently of this endpoint.
- `src/components/ui` holds the local shadcn/ui component source and Tailwind theme hooks. The current tokens and the vendored [Icons8 Flat Color image icon](https://github.com/icons8/flat-color-icons) are provisional. Motion respects the user's reduced-motion setting.

## Vercel and live imagery

The Vercel project configuration uses the Vite preset. For the protected server endpoint, configure `SENTINEL_CLIENT_ID`, `SENTINEL_CLIENT_SECRET` and a generated `IMAGERY_API_TOKEN` as server-only environment variables. See `.env.example` for names. Keep the route token with trusted server callers.

The endpoint accepts `POST /api/sentinel` with an Authorization bearer token and JSON keys `bbox`, `from` and `to`. It returns the Process API PNG for the requested interval. A Process API render can composite observations from that interval. Establish acquisition provenance from catalog or export metadata before presenting an image as an individual scene.

Vite serves the frontend for local work. Run the Function in a Vercel-compatible server environment for live integration. The Cloud proxy currently blocks Sentinel Hub and its identity service. Browser tests use a clearly labeled synthetic fixture solely to verify the raster import and rendering path. The map workspace ships without georeferenced demo inputs or analytical results; the separate Assam view provides a bundled visual comparison.

## Figma handoff

Use Figma to validate user workflows and establish typography, color, density and interaction states before styling product screens. Keep visual tokens in `src/app/styles.css` and component primitives under `src/components/ui`. Keep map rendering, data provenance and provider contracts independent of those decisions.
