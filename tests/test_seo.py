import json
import unittest
import xml.etree.ElementTree as ET
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


ROOT = Path(__file__).resolve().parents[1]
BASE = "https://bulentozkir.github.io/mooncurb-site/"
NS = {
    "s": "http://www.sitemaps.org/schemas/sitemap/0.9",
    "image": "http://www.google.com/schemas/sitemap-image/1.1",
    "video": "http://www.google.com/schemas/sitemap-video/1.1",
}
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img",
    "input", "link", "meta", "param", "source", "track", "wbr",
}


def text(element):
    return " ".join("".join(element.itertext()).split())


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.root = ET.Element("document")
        self.stack = [self.root]
        self.feed(path.read_text(encoding="utf-8"))
        self.head = self.root.find("./html/head")
        self.title = text(self.head.find("title"))
        self.meta = {
            element.get("name") or element.get("property"): element.get("content")
            for element in self.head.findall("meta")
            if element.get("name") or element.get("property")
        }
        self.canonical = self.head.find("link[@rel='canonical']")
        self.graph = [
            entity
            for script in self.head.findall("script[@type='application/ld+json']")
            for entity in json.loads(script.text)["@graph"]
        ]

    def handle_starttag(self, tag, attrs):
        element = ET.SubElement(self.stack[-1], tag, {key: value or "" for key, value in attrs})
        if tag not in VOID_TAGS:
            self.stack.append(element)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        element = self.stack[-1]
        if len(element):
            element[-1].tail = (element[-1].tail or "") + data
        else:
            element.text = (element.text or "") + data


class SeoTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {path.name: Page(path) for path in ROOT.glob("*.html")}
        cls.indexable = [page for page in cls.pages.values() if "noindex" not in page.meta["robots"]]
        cls.sitemap = ET.parse(ROOT / "sitemap.xml").getroot()
        cls.entries = {entry.findtext("s:loc", namespaces=NS): entry for entry in cls.sitemap}
        source = (ROOT / "assets" / "js" / "i18n-data.js").read_text(encoding="utf-8")
        cls.english = json.loads(source.split("=", 1)[1].strip().removesuffix(";"))["strings"]["en-US"]

    def test_search_social_and_structured_metadata_agree_without_javascript(self):
        for page in self.indexable:
            with self.subTest(page=page.path.name):
                expected_url = urljoin(BASE, "" if page.path.name == "index.html" else page.path.name)
                self.assertEqual(len(page.head.findall("title")), 1)
                self.assertEqual(len(page.head.findall("meta[@name='description']")), 1)
                self.assertEqual(len(page.head.findall("link[@rel='canonical']")), 1)
                self.assertEqual(page.canonical.get("href"), expected_url)
                self.assertEqual(page.meta["og:url"], expected_url)
                self.assertEqual(page.meta["og:title"], page.title)
                self.assertEqual(page.meta["twitter:title"], page.title)
                self.assertEqual(page.meta["og:description"], page.meta["description"])
                self.assertEqual(page.meta["twitter:description"], page.meta["description"])
                self.assertEqual(len(page.root.findall(".//h1")), 1)
                self.assertTrue(page.title.strip() and page.meta["description"].strip())
                for element in page.head.iter():
                    key = element.get("data-i18n-content")
                    if key:
                        self.assertEqual(element.get("content"), self.english[key], key)
                entity = next(item for item in page.graph if item["@type"] in ("WebPage", "FAQPage"))
                self.assertEqual(entity["url"], expected_url)
                self.assertEqual(entity["name"], page.title)
                self.assertEqual(entity["description"], page.meta["description"])
                self.assertEqual(entity["inLanguage"], page.root.find("html").get("lang"))
                image = entity["primaryImageOfPage"]
                self.assertEqual(image["@type"], "ImageObject")
                self.assertGreater(image["width"], 0)
                self.assertGreater(image["height"], 0)
        self.assertEqual(len({page.title for page in self.indexable}), len(self.indexable))
        self.assertEqual(len({page.meta["description"] for page in self.indexable}), len(self.indexable))

    def test_faq_and_breadcrumb_schema_match_visible_content(self):
        for page in self.indexable:
            for entity in page.graph:
                with self.subTest(page=page.path.name, entity=entity["@type"]):
                    if entity["@type"] == "BreadcrumbList":
                        items = page.root.findall(".//ol[@class='breadcrumb-list']/li")
                        self.assertEqual(
                            [item["name"] for item in entity["itemListElement"]],
                            [text(item) for item in items],
                        )
                    if entity["@type"] == "FAQPage":
                        items = page.root.findall(".//details[@class='faq-item']")
                        self.assertEqual(len(entity["mainEntity"]), len(items))
                        for question, item in zip(entity["mainEntity"], items):
                            self.assertEqual(question["name"], text(item.find("summary")))
                            answer = " ".join(text(p) for p in item.findall("p") if p.get("data-i18n"))
                            self.assertEqual(question["acceptedAnswer"]["text"], answer)

    def test_sitemap_covers_only_canonical_indexable_pages_with_real_dates(self):
        self.assertEqual(set(self.entries), {page.canonical.get("href") for page in self.indexable})
        self.assertEqual(len(self.entries), len(self.sitemap))
        for page in self.indexable:
            with self.subTest(page=page.path.name):
                entry = self.entries[page.canonical.get("href")]
                modified = entry.findtext("s:lastmod", namespaces=NS)
                self.assertLessEqual(date.fromisoformat(modified), date.today())
                entity = next(item for item in page.graph if item["@type"] in ("WebPage", "FAQPage"))
                self.assertEqual(entity["dateModified"], modified)
        self.assertIsNone(self.pages["404.html"].canonical)
        self.assertIn("noindex", self.pages["404.html"].meta["robots"])
        self.assertIn(f"Sitemap: {BASE}sitemap.xml", (ROOT / "robots.txt").read_text(encoding="utf-8"))

    def test_sitemap_images_are_originals_linked_from_their_pages(self):
        for page in self.indexable:
            with self.subTest(page=page.path.name):
                references = [
                    element.get(attribute)
                    for element in page.root.iter()
                    for attribute in ("src", "href", "poster")
                    if element.get(attribute)
                ]
                references.extend(
                    candidate.strip().split()[0]
                    for element in page.root.iter()
                    for attribute in ("srcset", "imagesrcset")
                    for candidate in element.get(attribute, "").split(",")
                    if candidate.strip()
                )
                references.extend(page.meta[key] for key in ("og:image", "twitter:image"))
                urls = {urlsplit(urljoin(page.canonical.get("href"), reference)).path for reference in references}
                entry = self.entries[page.canonical.get("href")]
                for image in entry.findall("image:image/image:loc", NS):
                    self.assertNotIn("/thumbnails/", image.text)
                    self.assertIn(urlsplit(image.text).path, urls)

    def test_video_schema_sitemap_and_embedded_media_agree(self):
        page = self.pages["trailer.html"]
        entity = next(item for item in page.graph if item["@type"] == "VideoObject")
        video = page.root.find(".//video")
        entry = self.entries[page.canonical.get("href")].find("video:video", NS)
        self.assertEqual(entity["name"], page.title)
        self.assertEqual(entity["description"], page.meta["description"])
        self.assertEqual(entity["contentUrl"], urljoin(BASE, video.find("source").get("src")))
        self.assertEqual(entity["thumbnailUrl"], urljoin(BASE, video.get("poster")))
        self.assertEqual(entity["contentUrl"], entry.findtext("video:content_loc", namespaces=NS))
        self.assertEqual(entity["thumbnailUrl"], entry.findtext("video:thumbnail_loc", namespaces=NS))
        self.assertEqual(entity["name"], entry.findtext("video:title", namespaces=NS))
        self.assertEqual(entity["description"], entry.findtext("video:description", namespaces=NS))
        self.assertEqual(entity["mainEntityOfPage"]["@id"], f"{BASE}trailer.html#webpage")

    def test_primary_media_keep_responsive_loading_and_matching_poster_preload(self):
        home = self.pages["index.html"]
        hero = home.root.find(".//img[@fetchpriority='high']")
        self.assertTrue(hero.get("srcset") and hero.get("sizes"))
        self.assertNotEqual(hero.get("loading"), "lazy")
        trailer = self.pages["trailer.html"]
        preload = trailer.head.find("link[@rel='preload'][@as='image']")
        self.assertEqual(preload.get("href"), trailer.root.find(".//video").get("poster"))

    def test_internal_links_and_fragments_resolve(self):
        for page in self.pages.values():
            base_url = urljoin(BASE, page.path.name)
            for link in page.root.findall(".//a[@href]"):
                href = urlsplit(urljoin(base_url, link.get("href")))
                if href.netloc != urlsplit(BASE).netloc:
                    continue
                with self.subTest(page=page.path.name, href=link.get("href")):
                    self.assertTrue(href.path.startswith(urlsplit(BASE).path))
                    relative = unquote(href.path.removeprefix(urlsplit(BASE).path)) or "index.html"
                    target = ROOT / relative
                    self.assertTrue(target.is_file(), f"Broken internal link: {link.get('href')}")
                    if target.suffix == ".html" and href.fragment:
                        ids = {element.get("id") for element in self.pages[target.name].root.iter()}
                        self.assertIn(unquote(href.fragment), ids)


if __name__ == "__main__":
    unittest.main()
