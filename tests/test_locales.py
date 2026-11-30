import json
import re
import unittest
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "assets" / "js"
TOKENS = re.compile(r"\{[a-z][a-z0-9_]*\}")
HTML_KEYS = re.compile(r'\bdata-i18n(?:-alt|-title|-aria-label|-lightbox-title)?="(\w+)"')


def load_json(source):
    def unique_keys(pairs):
        table = dict(pairs)
        if len(pairs) != len(table):
            raise ValueError("Duplicate JSON key")
        return table

    return json.loads(source, object_pairs_hook=unique_keys)


class LocaleTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = (SCRIPTS / "i18n-data.js").read_text(encoding="utf-8")
        cls.data = load_json(source.split("=", 1)[1].strip().removesuffix(";"))
        cls.english = cls.data["strings"]["en"]

    def test_every_enabled_language_has_one_catalog(self):
        codes = [language["code"] for language in self.data["languages"]]
        self.assertEqual(len(set(codes)), 30)
        self.assertEqual(len(codes), 30)
        self.assertEqual(codes[0], "en")
        self.assertIn("tr", codes)
        self.assertEqual({path.stem for path in (SCRIPTS / "locales").glob("*.json")}, set(codes) - {"en"})

    def test_catalogs_translate_every_key_and_preserve_parameters(self):
        for language in self.data["languages"][1:]:
            code = language["code"]
            with self.subTest(locale=code):
                catalog = load_json((SCRIPTS / "locales" / f"{code}.json").read_text(encoding="utf-8"))
                self.assertEqual(catalog.keys(), self.english.keys())
                for key, source in self.english.items():
                    value = catalog[key]
                    self.assertTrue(isinstance(value, str) and value.strip(), f"{code}: {key} is empty")
                    self.assertEqual(Counter(TOKENS.findall(value)), Counter(TOKENS.findall(source)), f"{code}: {key}")
                    if re.fullmatch(r"quote_\d+", key):
                        body, separator, attribution = value.rpartition(" — ")
                        self.assertTrue(body.strip() and separator and attribution.strip(), f"{code}: {key} is missing its attribution")

    def test_annotated_html_uses_catalog_keys(self):
        for page in ROOT.glob("*.html"):
            with self.subTest(page=page.name):
                markers = set(HTML_KEYS.findall(page.read_text(encoding="utf-8")))
                self.assertTrue(markers)
                self.assertFalse(markers - self.english.keys(), f"Unknown keys: {markers - self.english.keys()}")

    def test_literal_ui_keys_resolve(self):
        source = (SCRIPTS / "app.js").read_text(encoding="utf-8")
        keys = set(re.findall(r'\bt\("(\w+)"', source))
        self.assertTrue(keys)
        self.assertFalse(keys - self.english.keys(), f"Unknown UI keys: {keys - self.english.keys()}")


if __name__ == "__main__":
    unittest.main()
