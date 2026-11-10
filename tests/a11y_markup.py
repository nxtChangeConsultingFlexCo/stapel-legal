"""Offline A11y-Markup-Validator (nur Standardbibliothek)."""
from html.parser import HTMLParser

VOID = {"img", "input", "br", "hr", "meta", "link", "source", "area", "base", "col", "embed", "wbr"}


class _P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = None; self.title = ""; self.in_title = False
        self.headings = []; self.ids = []; self.labels_for = []; self.label_depth = 0
        self.controls = []; self.imgs = []; self.stack = []
        self.cur = None  # offenes Element mit Textsammlung: [tag, attrs, text, has_label_wrap]

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html": self.lang = a.get("lang")
        if tag == "title": self.in_title = True
        if "id" in a: self.ids.append(a["id"])
        if tag == "label":
            self.label_depth += 1
            if a.get("for"): self.labels_for.append(a["for"])
        if tag == "img": self.imgs.append(a)
        if tag in ("input", "select", "textarea") and a.get("type") != "hidden":
            self.controls.append({"tag": tag, "a": a, "wrapped": self.label_depth > 0, "text": ""})
        if tag in ("button", "a") or (tag[0] == "h" and tag[1:].isdigit()):
            self.cur = {"tag": tag, "a": a, "text": "", "wrapped": False}
            self.stack.append(self.cur)
            if tag in ("button",): self.controls.append(self.cur)
            if tag == "a" and "href" in a: self.controls.append(self.cur)
            if tag[0] == "h": self.headings.append(self.cur)
        if tag == "img" and self.stack:
            alt = a.get("alt")
            if alt: self.stack[-1]["text"] += alt

    def handle_endtag(self, tag):
        if tag == "title": self.in_title = False
        if tag == "label": self.label_depth = max(0, self.label_depth - 1)
        if tag in ("button", "a") or (tag[0] == "h" and tag[1:].isdigit()):
            for i in range(len(self.stack) - 1, -1, -1):
                if self.stack[i]["tag"] == tag:
                    del self.stack[i:]; break

    def handle_data(self, d):
        if self.in_title: self.title += d
        for e in self.stack: e["text"] += d


def check(html):
    """Gibt Liste von (regel, meldung) zurück."""
    p = _P(); p.feed(html); f = []
    if not p.lang or not p.lang.strip(): f.append(("lang", "html ohne lang"))
    elif p.lang[:2] not in ("de", "en"): f.append(("lang", "lang nicht de/en: " + p.lang))
    if not p.title.strip(): f.append(("title", "title fehlt/leer"))
    h1 = [h for h in p.headings if h["tag"] == "h1"]
    if len(h1) != 1: f.append(("h1", f"{len(h1)} h1 statt 1"))
    prev = 0
    for h in p.headings:
        lvl = int(h["tag"][1])
        if prev and lvl > prev + 1: f.append(("heading-order", f"Sprung h{prev}->h{lvl}"))
        if not h["text"].strip(): f.append(("heading-empty", "leere Überschrift"))
        prev = lvl
    seen = set()
    for i in p.ids:
        if i in seen: f.append(("dup-id", i))
        seen.add(i)
    for l in p.labels_for:
        if l not in seen: f.append(("label-for", "label for ohne Ziel: " + l))
    for c in p.controls:
        a = c["a"]; tag = c.get("tag")
        if tag in ("input", "select", "textarea"):
            ok = c["wrapped"] or a.get("id") in p.labels_for or a.get("aria-label", "").strip() or a.get("aria-labelledby") or a.get("type") in ("submit", "button") and a.get("value")
            if not ok: f.append(("control-label", f"{tag} ohne Label"))
        else:
            if not (c["text"].strip() or a.get("aria-label", "").strip() or a.get("aria-labelledby")):
                f.append(("control-name", f"{tag} ohne zugänglichen Namen"))
    for a in p.imgs:
        if "alt" not in a: f.append(("img-alt", "img ohne alt: " + a.get("src", "?")))
    return f


def rules(findings): return {r for r, _ in findings}
