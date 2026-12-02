import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSET_PATH = re.compile(r"\bassets/[\w./${}-]+")


class MediaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        pages = list(ROOT.glob("*.html")) + list(ROOT.glob("*.xml"))
        scripts = list((ROOT / "assets" / "js").glob("*.js"))
        styles = list((ROOT / "assets" / "css").glob("*.css"))
        cls.references = {
            asset
            for path in pages + scripts + styles + [ROOT / "site.webmanifest"]
            for asset in ASSET_PATH.findall(path.read_text(encoding="utf-8"))
            if "$" not in asset
        }
        source = (ROOT / "assets" / "js" / "app.js").read_text(encoding="utf-8")
        style_block = re.search(r"const STYLE_CAPTURES = \{(.*?)\};", source, re.S)
        if style_block is None:
            raise AssertionError("Style previews must declare their screenshot sources")
        cls.captures = set(re.findall(r'capture: "([^"]+)"', source))
        cls.captures.update(re.findall(r'"([^"]+)"', style_block.group(1)))
        cls.references.update(
            f"assets/{folder}/{capture}"
            for capture in cls.captures
            for folder in ("screenshots", "thumbnails")
        )
        paints = re.search(r"const CAR_PAINTS = \[(.*?)\];", source, re.S)
        if paints is None:
            raise AssertionError("The fleet must declare its default selector paints")
        paint_count = len(re.findall(r"#[0-9A-Fa-f]{6}", paints.group(1)))
        selectors = re.search(r'const SELECTOR_ALPHABET = "([^"]+)"', source)
        if selectors is None:
            raise AssertionError("The fleet must declare its selector order")
        cls.references.update(
            f"assets/vehicles/car-{key.lower()}-{cells}-{axis}.webp"
            for key in selectors.group(1)[:paint_count]
            for cells in (2, 3)
            for axis in ("h", "v")
        )

    def test_local_asset_references_exist(self):
        self.assertTrue(self.references)
        missing = sorted(asset for asset in self.references if not (ROOT / asset).is_file())
        self.assertEqual(missing, [], f"Missing local assets: {missing}")

    def test_dynamic_previews_have_fullsize_and_thumbnail_images(self):
        self.assertTrue(self.captures)
        for capture in self.captures:
            for folder in ("screenshots", "thumbnails"):
                with self.subTest(capture=capture, folder=folder):
                    self.assertTrue((ROOT / "assets" / folder / capture).is_file())

    def test_media_libraries_have_no_unreferenced_media(self):
        unused = sorted(
            path.relative_to(ROOT).as_posix()
            for folder in ("screenshots", "thumbnails", "vehicles")
            for path in (ROOT / "assets" / folder).iterdir()
            if path.is_file() and path.relative_to(ROOT).as_posix() not in self.references
        )
        self.assertEqual(unused, [], f"Unused screenshots or thumbnails: {unused}")


if __name__ == "__main__":
    unittest.main()
