import json
import unittest
from pathlib import Path

import numpy as np

from cartography import affine_fit, pixels_per_foot


ROOT = Path(__file__).resolve().parents[1]


class RegistrationTests(unittest.TestCase):
    def test_scale_from_measured_segment(self):
        self.assertEqual(pixels_per_foot([23, 30], [109, 30], 500), 0.172)

    def test_reject_collapse_and_bad_holdout(self):
        pts = [{"id": str(i), "pixels": point, "feet": point}
               for i, point in enumerate([[0, 0], [5, 0], [8, 0], [6, 6]])]
        with self.assertRaisesRegex(ValueError, "collinear"):
            affine_fit(pts[:3], pts[3:], 1)
        pts[2]["pixels"] = [8, 8]
        pts[2]["feet"] = [8, 8]
        pts[3]["feet"] = [9, 9]
        with self.assertRaisesRegex(ValueError, "exceeds tolerance"):
            affine_fit(pts[:3], pts[3:], 1)

    def test_registered_scan_separates_fit_and_holdout(self):
        frame = json.loads((ROOT / "source-data/city-frame.json").read_text())
        scale = frame["scaleEvidence"]["feetPerKeyWorkingPixel"]
        roles = {role: [] for role in ("fit", "check")}
        for point in frame["controls"]:
            roles[point["role"]].append({"id": point["id"], "pixels": point["under"],
                "feet": [value * scale for value in point["keyed"]]})
        matrix, residuals = affine_fit(roles["fit"], roles["check"], 22)
        self.assertEqual(len(roles["fit"]), 8)
        self.assertEqual(len(roles["check"]), 4)
        self.assertGreater(np.linalg.det(matrix[:2, :2]), 0)
        self.assertLess(max(point["errorFeet"] for point in residuals if point["role"] == "check"), 20)
