# Candidate radar evidence: Assam, June 2022

This would be a separate case from the 2012 Tezpur NASA optical comparison. The scenes are different events and cannot be treated as matching observations or used in a shared change slider.

## Verified source candidates

- [Sentinel Asia activation for the June 2022 flood](https://sentinel-asia.org/EO/2022/article20220615IN.html). The event record was requested by ISRO. It lists MBRSC Sentinel-1 flood maps by locality, for the 16 June acquisition, and an ISRO ALOS-2 inundation product for 22 June.
- [Sentinel Asia site policy](https://sentinel-asia.org/sitepolicy/SitePolicy.html). The public portfolio should link to agency products unless the precise product's reuse conditions are confirmed.
- [Copernicus Sentinel Hub authentication](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Overview/Authentication.html). Live render credentials are server-only and are not required for the historical NASA case.

## Catalog-confirmed candidate pair: Silchar

The [Alaska Satellite Facility search API](https://docs.asf.alaska.edu/api/basics/) confirmed that both products intersect the sample point 92.79° E, 24.83° N. Both are Sentinel-1A IW, high-resolution GRD, ascending relative orbit 41, frame 75, with VV+VH polarization. This is a point check, not a guarantee about full AOI overlap or post-processing alignment.

| Candidate | Acquisition (UTC) | ASF scene name |
| --- | --- | --- |
| Earlier reference (not asserted to be dry) | 2022-06-04 11:56:44 | `S1A_IW_GRDH_1SDV_20220604T115644_20220604T115709_043513_053205_F404` |
| Event scene | 2022-06-16 11:56:45 | `S1A_IW_GRDH_1SDV_20220616T115645_20220616T115710_043688_05373A_DFAB` |

Use the same georeferenced AOI, selected polarization, preprocessing and display scale for both dates. Inspect the published Sentinel Asia map as independent context; the shared date does not establish that it used the identical granule. The ASF catalog search works without login, but the raw archives need a secure Earthdata login. No raw products were downloaded or rendered during discovery.

## Acceptance criteria before publishing another comparison

1. Lock one locality and a documented window. Confirm coverage, native projection, acquisition time, sensor, and provider credit.
2. For a paired radar comparison, choose compatible observations: same footprint and matching orbit geometry and polarization where possible. Otherwise present dated evidence cards, not a visual difference that implies comparability.
3. Keep provider-derived flood extent separate from TerraLens observations. Do not convert a reference map, transparent pixels, or unreviewed imagery into area estimates.
4. State the source and known limitations beside each view. Explicitly label water, unknown or unobserved areas, and the dates to which any published extent applies.

## Prepare the radar pair for TerraLens

Use two **calibrated, single-band floating-point linear power** rasters with the same polarization and compatible terrain correction and backscatter convention. Do not pass a raw GRD archive, an already log-scaled raster, or an 8-bit browse preview. Confirm the coverage and redistribution terms before obtaining assets.

With Python 3, NumPy and the GDAL Python bindings in the same environment, run:

```sh
python3 scripts/prepare_radar_pair.py \
  --before reference-vv-power.tif --before-id '<verified reference product ID>' \
  --before-at 2022-06-04T11:56:44Z \
  --after event-vv-power.tif --after-id '<verified event product ID>' \
  --after-at 2022-06-16T11:56:45Z \
  --bounds 92.74 24.78 92.85 24.89 --polarization VV \
  --credit '<verified provider credit>' --out silchar-radar-export
```

The sample bounds above define a proposed inspection window, not a polygon of inundated land. The tool uses the same EPSG:3857 grid and display range (default −25 to 0 dB) for both images, leaves invalid cells transparent, and refuses a pair with no shared valid coverage. Each PNG and its same-named JSON manifest can be loaded in the existing offline map workspace. Keep the processing record with the exported assets. The exporter has a synthetic regression test: `python3 scripts/test_prepare_radar_pair.py`. This is a preparation tool, not a flood classifier.

## Rendered portfolio comparison

The two matching Sentinel-1A scenes were found in the [Microsoft Planetary Computer Sentinel-1 RTC collection](https://planetarycomputer.microsoft.com/dataset/sentinel-1-rtc), reported as [CC BY 4.0 by the collection publisher](https://github.com/microsoft/PlanetaryComputer/releases). The ASF catalog IDs above provide acquisition metadata; the rendered assets are from the corresponding terrain-corrected RTC items (event item `S1A_IW_GRDH_1SDV_20220616T115645_20220616T115710_043688_05373A_rtc`; reference item `S1A_IW_GRDH_1SDV_20220604T115644_20220604T115709_043513_053205_rtc`).

- Polarization: VV, using linear backscatter power.
- Crop: 92.74° E–92.85° E and 24.78° N–24.89° N. Shared EPSG:3857 grid, 465 by 512 pixels, with −25 to 0 dB applied to both frames.
- Processing: the terrain-corrected source assets were cropped, reprojected, displayed as grayscale and encoded as WebP. Both rendered crops have valid data across the sampled grid. No flood extent, exposure or accuracy figure is inferred from the comparison.
- Credit: contains modified Copernicus Sentinel data (2022). Sentinel-1 RTC via Microsoft Planetary Computer, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Display changes by TerraLens.
