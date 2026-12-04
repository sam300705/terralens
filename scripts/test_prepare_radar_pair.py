import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import numpy as np
from osgeo import gdal, osr

SCRIPT = Path(__file__).with_name("prepare_radar_pair.py")


class RadarPairTest(unittest.TestCase):
    def test_common_grid_scaling_and_nodata(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            crs = osr.SpatialReference()
            crs.ImportFromEPSG(4326)
            for name, power in (("first", 0.01), ("second", 0.1)):
                ds = gdal.GetDriverByName("GTiff").Create(str(base / f"{name}.tif"), 8, 8, 1, gdal.GDT_Float32)
                ds.SetGeoTransform((92.70, 0.03, 0, 25, 0, -0.03))
                ds.SetProjection(crs.ExportToWkt())
                band = ds.GetRasterBand(1)
                grid = np.full((8, 8), power, dtype=np.float32)
                grid[:, :3] = -9999
                band.SetNoDataValue(-9999)
                band.WriteArray(grid)
                band = ds = None
            out = base / "out"
            subprocess.run([
                sys.executable, str(SCRIPT), "--before", str(base/"first.tif"),
                "--after", str(base/"second.tif"), "--before-id", "test-a",
                "--after-id", "test-b", "--before-at", "2022-06-04T11:56:44Z",
                "--after-at", "2022-06-16T11:56:45Z", "--bounds", "92.72", "24.79", "92.91", "24.97",
                "--polarization", "VV", "--credit", "Synthetic test, no flood claim",
                "--max-edge", "64", "--out", str(out),
            ], check=True)
            ref = gdal.Open(str(out/"reference.png"))
            event = gdal.Open(str(out/"event.png"))
            before = ref.ReadAsArray()
            after = event.ReadAsArray()
            self.assertEqual(before.shape, after.shape)
            self.assertEqual(np.unique(before[0][before[1] == 255]).tolist(), [51])
            self.assertEqual(np.unique(after[0][after[1] == 255]).tolist(), [153])
            self.assertIn(0, before[1])
            self.assertTrue(np.array_equal(before[1], after[1]))
            self.assertEqual(json.loads((out/"reference.json").read_text())["crs"], "EPSG:3857")


if __name__ == "__main__":
    unittest.main()
