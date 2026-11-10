import os, unittest
from a11y_markup import check, rules

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GOOD = ('<!DOCTYPE html><html lang="de"><head><title>T</title></head><body><h1>A</h1><h2>B</h2>'
        '<label for="x">L</label><input id="x"><label>W <input></label><button>Los</button>'
        '<a href="/"><img src="a.png" alt="Logo"></a><img src="d.png" alt=""></body></html>')
# Regel -> fehlerhaftes Fixture
BAD = {
 "lang": GOOD.replace(' lang="de"', ''),
 "title": GOOD.replace("<title>T</title>", "<title> </title>"),
 "h1": GOOD.replace("<h1>A</h1>", "<h1>A</h1><h1>C</h1>"),
 "heading-order": GOOD.replace("<h2>B</h2>", "<h3>B</h3>"),
 "heading-empty": GOOD.replace("<h2>B</h2>", "<h2></h2>"),
 "dup-id": GOOD.replace("<button>", '<button id="x">'),
 "label-for": GOOD.replace('for="x"', 'for="nix"'),
 "control-label": GOOD.replace('<label for="x">L</label><input id="x">', '<input id="y">'),
 "control-name": GOOD.replace("<button>Los</button>", "<button></button>"),
 "img-alt": GOOD.replace(' alt="Logo"', ""),
}


class Regeln(unittest.TestCase):
    def test_gutfall(self):
        self.assertEqual(check(GOOD), [])

    def test_rotproben(self):
        for rule, html in BAD.items():
            with self.subTest(rule=rule):
                self.assertIn(rule, rules(check(html)))


class Seiten(unittest.TestCase):
    def test_config_default_lang(self):
        cfg = open(os.path.join(ROOT, "_config.yml"), encoding="utf-8").read()
        self.assertRegex(cfg, r"(?m)^lang: de$")

    PAGES = {"index.html": "de", "en/index.html": "en"}

    def test_seiten(self):
        for rel, lang in self.PAGES.items():
            with self.subTest(page=rel):
                html = open(os.path.join(ROOT, rel), encoding="utf-8").read()
                self.assertIn(f'lang="{lang}"', html)
                self.assertEqual(check(html), [])

    def test_markdown_seiten_haben_lang_und_title(self):
        # Layout setzt <html lang> aus page.lang und <title> via {% seo %} aus title
        for n in os.listdir(ROOT):
            if n.endswith(".md") and n != "README.md":
                head = open(os.path.join(ROOT, n), encoding="utf-8").read().split("---")[1]
                with self.subTest(page=n):
                    # fehlendes lang -> _config.yml lang: de (Standard)
                    self.assertNotRegex(head, r"(?m)^lang: (?!de$|en$)")
                    self.assertRegex(head, r"(?m)^title: \S")


if __name__ == "__main__":
    unittest.main()
