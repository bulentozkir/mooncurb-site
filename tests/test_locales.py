import json
import re
import unittest
from collections import Counter
from html import unescape
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "assets" / "js"
TOKENS = re.compile(r"\{[a-z][a-z0-9_]*\}")
HTML_KEYS = re.compile(r'\bdata-i18n(?:-alt|-title|-aria-label|-lightbox-title|-content)?="(\w+)"')
REQUESTED_ORDER = (
    "en-US ja ko es-419 pt-BR de fr-FR hi id ar zh-Hant es-ES it ru tr "
    "vi th pl en-GB nl zh-Hans fil ms uk sv fr-CA pt-PT bn ta cs"
).split()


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
        cls.english = cls.data["strings"]["en-US"]

    def catalog(self, code):
        if code == "en-US":
            return self.english
        return load_json((SCRIPTS / "locales" / f"{code}.json").read_text(encoding="utf-8"))

    def test_every_enabled_language_has_one_catalog(self):
        codes = [language["code"] for language in self.data["languages"]]
        self.assertEqual(codes, REQUESTED_ORDER)
        self.assertEqual({path.stem for path in (SCRIPTS / "locales").glob("*.json")}, set(codes) - {"en-US"})

    def test_catalogs_translate_every_key_and_preserve_parameters(self):
        for language in self.data["languages"][1:]:
            code = language["code"]
            with self.subTest(locale=code):
                catalog = self.catalog(code)
                self.assertEqual(catalog.keys(), self.english.keys())
                for key, source in self.english.items():
                    value = catalog[key]
                    self.assertTrue(isinstance(value, str) and value.strip(), f"{code}: {key} is empty")
                    self.assertEqual(Counter(TOKENS.findall(value)), Counter(TOKENS.findall(source)), f"{code}: {key}")
                    if re.fullmatch(r"quote_\d+", key):
                        body, separator, attribution = value.rpartition(" — ")
                        self.assertTrue(body.strip() and separator and attribution.strip(), f"{code}: {key} is missing its attribution")

    def test_regional_variants_have_localized_copy(self):
        cases = [
            ("en-US", "en-GB", "btn_grayscale_proof"),
            ("es-419", "es-ES", "faq_controls_answer"),
            ("pt-BR", "pt-PT", "gameplay_still"),
            ("fr-FR", "fr-CA", "support_email_the_developer"),
            ("zh-Hans", "zh-Hant", "faq_page_title"),
        ]
        for first, second, key in cases:
            with self.subTest(locales=(first, second)):
                self.assertNotEqual(self.catalog(first)[key], self.catalog(second)[key])

    def test_game_metadata_lists_the_selector_languages(self):
        page = (ROOT / "index.html").read_text(encoding="utf-8")
        blocks = re.findall(r'<script type="application/ld\+json">\s*(.*?)\s*</script>', page, re.S)
        game = next(
            item for block in blocks for item in load_json(block)["@graph"]
            if item.get("applicationCategory") == "GameApplication"
        )
        self.assertEqual(game["inLanguage"], [locale["code"] for locale in self.data["languages"]])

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

    def test_playable_visual_data_preserves_patterns_without_overriding_selector_paints(self):
        for board in self.data["playable"]:
            with self.subTest(board=board["id"]):
                vehicles = {vehicle[0] for vehicle in board["vehicles"]}
                self.assertNotIn("colors", board)
                self.assertEqual(set(board["patterns"]), vehicles)
                self.assertLessEqual(len(vehicles), 16)
                self.assertEqual(board["patterns"][board["target"]], 0)
                self.assertTrue(all(isinstance(pattern, int) and 0 <= pattern <= 7 for pattern in board["patterns"].values()))

    def test_paint_reference_has_a_localized_name_for_every_distinct_finish(self):
        for language in self.data["languages"]:
            code = language["code"]
            with self.subTest(locale=code):
                names = self.catalog(code)["car_paint_names"].split("|")
                self.assertEqual(len(names), 16)
                self.assertEqual(len(set(names)), len(names))
                self.assertTrue(all(name.strip() for name in names))

    def test_paint_reference_keeps_matching_copy_without_javascript(self):
        page = (ROOT / "index.html").read_text(encoding="utf-8")
        for key in ("car_colors_title", "car_colors_body"):
            with self.subTest(key=key):
                match = re.search(r'data-i18n="' + key + r'">([^<]+)<', page)
                self.assertIsNotNone(match)
                self.assertEqual(unescape(match[1]), self.english[key])


if __name__ == "__main__":
    unittest.main()
