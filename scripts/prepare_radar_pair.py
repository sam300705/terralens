#!/usr/bin/env python3
"""Export two calibrated, single-band SAR power rasters for TerraLens offline review."""
import argparse
import json
import math
from datetime import datetime
from pathlib import Path

import numpy as np
from osgeo import gdal

RADIUS = 6_378_137


def utc(value):
    if not value.endswith("Z") or "T" not in value:
        raise argparse.ArgumentTypeError("Use a UTC ISO timestamp ending in Z.")
    try:
        return datetime.fromisoformat(value[:-1] + "+00:00")
    except ValueError as error:
        raise argparse.ArgumentTypeError("Invalid UTC acquisition timestamp.") from error


def grid(bounds, max_edge):
    west, south, east, north = bounds
    if not (all(math.isfinite(v) for v in bounds)
            and -180 <= west < east <= 180 and -85 <= south < north <= 85):
        raise ValueError("Use ordered WGS84 bounds within ±85° and no antimeridian crossing.")
    x = lambda lon: RADIUS * math.radians(lon)
    y = lambda lat: RADIUS * math.asinh(math.tan(math.radians(lat)))
    extent = (x(west), y(south), x(east), y(north))
    span_x, span_y = extent[2] - extent[0], extent[3] - extent[1]
    scale = max_edge / max(span_x, span_y)
    return extent, max(1, round(span_x * scale)), max(1, round(span_y * scale))


def render(path, extent, width, height, db_min, db_max):
    if not path.is_file():
        raise ValueError(f"Input file not found: {path.name}")
    src = gdal.OpenEx(str(path), gdal.OF_RASTER | gdal.OF_READONLY)
    if not src or src.RasterCount != 1 or not src.GetProjection():
        raise ValueError(f"{path.name} must be a georeferenced single-band power raster.")
    source_type = src.GetRasterBand(1).DataType
    if source_type not in (gdal.GDT_Float32, gdal.GDT_Float64):
        raise ValueError(f"{path.name} must contain calibrated floating-point linear power, not integer imagery.")
    projected = gdal.Warp(
        "", src, format="MEM", dstSRS="EPSG:3857", outputBounds=extent,
        width=width, height=height, outputType=gdal.GDT_Float32,
        dstNodata=float("nan"), resampleAlg="near",
    )
    if projected is None:
        raise ValueError(f"Could not map {path.name} onto the common grid.")
    power = projected.GetRasterBand(1).ReadAsArray()
    valid = np.isfinite(power) & (power > 0)
    gray = np.zeros((height, width), dtype=np.uint8)
    db = 10 * np.log10(power[valid].astype(np.float64))
    gray[valid] = np.rint(np.clip((db - db_min) / (db_max - db_min), 0, 1) * 255).astype(np.uint8)
    return gray, valid


def save_png(filename, gray, valid):
    height, width = gray.shape
    out = gdal.GetDriverByName("MEM").Create("", width, height, 2, gdal.GDT_Byte)
    for index, (data, interpretation) in enumerate((
        (gray, gdal.GCI_GrayIndex), (np.where(valid, 255, 0).astype(np.uint8), gdal.GCI_AlphaBand)
    ), 1):
        band = out.GetRasterBand(index)
        band.WriteArray(data)
        band.SetColorInterpretation(interpretation)
    if gdal.Translate(str(filename), out, format="PNG") is None:
        raise ValueError("Could not export PNG.")


def prepare(args):
    if args.before_at >= args.after_at:
        raise ValueError("The reference acquisition must precede the event acquisition.")
    if not (2 <= args.max_edge <= 2048 and
            math.isfinite(args.db_min) and math.isfinite(args.db_max) and args.db_min < args.db_max):
        raise ValueError("Provide 2–2048 pixels and an increasing finite dB range.")
    if not all(s.strip() for s in (args.before_id, args.after_id, args.credit)) or args.before_id == args.after_id:
        raise ValueError("Provide distinct source IDs and a non-empty credit.")
    extent, width, height = grid(args.bounds, args.max_edge)
    shared = (extent, width, height, args.db_min, args.db_max)
    before = render(args.before, *shared)
    after = render(args.after, *shared)
    if not np.any(before[1] & after[1]):
        raise ValueError("No shared valid radar coverage exists on the requested grid.")
    args.out.mkdir(parents=True, exist_ok=False)
    for slug, image, source, acquired in (
        ("reference", before, args.before_id, args.before_at),
        ("event", after, args.after_id, args.after_at),
    ):
        save_png(args.out / f"{slug}.png", *image)
        meta = {
            "bounds": args.bounds, "crs": "EPSG:3857", "source": f"{source} · {args.polarization}",
            "attribution": args.credit, "acquiredAt": acquired.isoformat().replace("+00:00", "Z"),
        }
        (args.out / f"{slug}.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    record = {
        "projection": "EPSG:3857", "dimensions": [width, height], "bounds": args.bounds,
        "polarization": args.polarization, "dbRange": [args.db_min, args.db_max],
        "warning": "Visual backscatter only. Transparent pixels are not dry land; this does not measure flood extent.",
    }
    (args.out / "processing.json").write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for label in ("before", "after"):
        parser.add_argument(f"--{label}", required=True, type=Path)
        parser.add_argument(f"--{label}-id", required=True)
        parser.add_argument(f"--{label}-at", required=True, type=utc)
    parser.add_argument("--bounds", required=True, type=float, nargs=4, metavar=("WEST", "SOUTH", "EAST", "NORTH"))
    parser.add_argument("--polarization", choices=("VV", "VH", "HH", "HV"), required=True)
    parser.add_argument("--credit", required=True)
    parser.add_argument("--max-edge", type=int, default=512)
    parser.add_argument("--db-min", type=float, default=-25)
    parser.add_argument("--db-max", type=float, default=0)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    try:
        gdal.UseExceptions()
        prepare(args)
    except (ValueError, FileExistsError, RuntimeError) as error:
        parser.exit(2, f"{error}\n")


if __name__ == "__main__":
    main()
