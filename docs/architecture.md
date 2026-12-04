# TerraLens architecture

TerraLens is an evidence workspace for reviewing a place across time and sensors. The default path is local and works without service credentials. Each live data capability is independently replaceable.

## Implemented boundaries

| Boundary | Responsibility |
| --- | --- |
| `src/app` | Compose the workspace and hold the active scene. Connect application tokens to Tailwind utilities. |
| `src/features/workspace` | Present the map and offline scene workflow. Own MapLibre camera, raster sources, deck.gl overlays and import feedback. |
| `src/geo` | Validate coordinates, build the Turf coordinate grid and define data provider contracts. Return local image bytes and supplied provenance. |
| `api/sentinel.ts` | Validate and authorize server-to-server requests. Return explicit errors when configuration or the provider is unavailable. |
| `server/sentinel.ts` | Authenticate to Copernicus and request bounded Sentinel-2 L2A PNGs. Credentials stay on the server. |

CARTO is an optional vector adapter. Its current capability is unavailable. The map, offline scene workflow, and future comparison tools consume normalized geospatial inputs and can run without CARTO. Scheduled retries and proxy fallbacks are outside the integration design.

## Planned data model

Keep camera and presentation state separate from the evidence behind a layer. Comparison controls can change without mutating acquisition metadata. The entries below describe contracts to implement as the corresponding workflows are built.

| Entity | Minimum contract |
| --- | --- |
| Area of interest | Stable ID, valid WGS84 geometry or bounds, display name and explicit handling of unsupported antimeridian geometries |
| Catalog scene | Stable collection and item IDs, platform, sensor, acquisition time, footprint, license and source URL. Optical scenes carry cloud coverage when available. SAR scenes carry polarization, acquisition mode and orbit direction when available. |
| Rendered asset | Input scene IDs, georeference, render options, provider, attribution and any compositing interval. An interval composite keeps its interval and input IDs. |
| Comparison | Two resolved assets, shared camera and area of interest, display mode and independent provenance. Record mismatched dates, footprints or SAR acquisition settings. |
| Impact layer | Geometry or raster reference, event and observation timestamps, source and method, coverage, nodata semantics, uncertainty and optional baseline. Keep reported exposure and observed or estimated inundation as distinct fields. |

Use STAC item identifiers where available. Add a catalog adapter before creating a timed scene picker. Add abortable requests and preserve the last successfully rendered scene during a replacement. Do not silently substitute any scene, clear failed provenance, or infer an acquisition timestamp from the start of a render interval.

Keep clients on same-origin endpoints for live workflows. The existing bearer-protected route is for trusted server calls. A browser-facing workflow needs user access control, per-user quota enforcement and a server-side session boundary. Keep upstream OAuth credentials and server tokens out of client bundles and export manifests. Vercel serves the compiled client and runs the server handlers when deployed.

## Delivery sequence

| Phase | Scope | Acceptance |
| --- | --- | --- |
| 1. Foundation | Map shell, offline import, research plan, UX structure and provisional tokens | Browser renders the map and imports a georeferenced test raster. Map controls, import, error recovery and provenance remain accessible. |
| 2. Explore and compare | Area selection, scene list and history, genuine optical assets, accessible side-by-side and swipe modes | Two provenance-backed scenes share a camera. Each slot has separate loading, error and no-coverage states. Date and sensor labels remain visible and keyboard users can operate both modes. |
| 3. SAR | Sentinel-1 GRD imagery adapter and SAR inspector | Display polarization, orbit and processing details. Explain what different backscatter can mean. Verify the workflow against traceable exported scenes before enabling live access. |
| 4. Flood review | Import or retrieve event-specific evidence from a verified source, with overlay and impact context | Show observation date and coverage, source and method, and separate unknown areas from mapped areas. Present exposure metrics only when traceable input and methodology support them. |
| 5. Release | Research findings, Figma-to-code system, usability and accessibility review, and Vercel deployment | Verify the production service paths and offline demo, publish screenshots, and document provenance, controls and known limits. |

Phase 1 is complete. Phase 2 now includes chronological local history and synchronized comparison for imported scenes. Live discovery and swipe remain planned, along with the SAR and flood workflows.
