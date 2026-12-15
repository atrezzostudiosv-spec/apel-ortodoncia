"""APEL Ortodoncia — read-only static and focused browser QA.
No external services, form submissions, deployment, or changes to Dental.
Run from checkout: python v2/qa_ortho_site.py [--browser].
"""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "/apel-ortodoncia/"
LANG_ROOT = {"es": "ortodoncia", "en": "en/orthodontics", "de": "de/kieferorthopaedie"}
PATHS = {"/" + p.relative_to(ROOT).as_posix().removesuffix("index.html"): p
         for root in LANG_ROOT.values() for p in (ROOT / root).rglob("index.html")}
ROUTES = {PREFIX.rstrip("/") + path: file for path, file in PATHS.items()}

class Page(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.title = ""
        self.in_title = False
        self.h1 = 0
        self.meta = {}
        self.canonicals = []
        self.alternates = []
        self.refs = []
        self.ids = []
        self.gallery = []
        self.questions = 0
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang", "")
        elif tag == "title":
            self.in_title = True
        elif tag == "h1":
            self.h1 += 1
        elif tag == "meta" and a.get("name"):
            self.meta[a["name"]] = a.get("content", "")
        elif tag == "link":
            if a.get("rel") == "canonical":
                self.canonicals.append(a.get("href", ""))
            if a.get("rel") == "alternate" and a.get("hreflang"):
                self.alternates.append((a["hreflang"], a.get("href", "")))
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "details" and "atz-patient-question" in a.get("class", "").split():
            self.questions += 1
        if tag == "a" and "data-gallery-photo" in a:
            self.gallery.append(a.get("href", ""))
        for attr in ("href", "src"):
            if a.get(attr) and tag in ("a", "img", "link", "script", "source", "iframe"):
                self.refs.append((tag, a[attr]))
        if tag in ("source", "img") and a.get("srcset"):
            for candidate in a["srcset"].split(","):
                if candidate.strip():
                    self.refs.append((tag, candidate.strip().split()[0]))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data

def static():
    errors, warnings = [], []
    docs = {route: Page(p.read_text(encoding="utf-8")) for route, p in ROUTES.items()}
    if len(docs) != 81:
        errors.append(f"Expected 81 routes, found {len(docs)}")
    for lang, root in LANG_ROOT.items():
        count = sum(route.startswith(PREFIX + root + "/") for route in docs)
        if count != 27:
            errors.append(f"{lang}: expected 27 routes, found {count}")
    if "Disallow: /" not in (ROOT / "robots.txt").read_text():
        errors.append("Preview robots protection missing")
    seen = {}
    for route, doc in docs.items():
        lang = next((l for l, root in LANG_ROOT.items() if route.startswith(PREFIX + root + "/")), "")
        if doc.lang != lang or doc.h1 != 1 or doc.canonicals != [route]:
            errors.append(f"{route}: language/H1/canonical mismatch")
        if "noindex" not in doc.meta.get("robots", "").split(","):
            errors.append(f"{route}: noindex missing")
        alt = dict(doc.alternates)
        if len(doc.alternates) != 3 or set(alt) != set(LANG_ROOT) or alt.get(lang) != route:
            errors.append(f"{route}: hreflang mismatch")
        for l, target in alt.items():
            if target not in docs or docs[target].lang != l or dict(docs[target].alternates) != alt:
                errors.append(f"{route}: nonreciprocal alternate {l} {target}")
        for duplicate, count in Counter(doc.ids).items():
            if count > 1:
                errors.append(f"{route}: duplicate id {duplicate}")
        desc = doc.meta.get("description", "").strip()
        title = doc.title.strip()
        if not title or not desc:
            errors.append(f"{route}: missing metadata")
        if desc == title or len(desc) < 55:
            warnings.append(f"{route}: generic/short description ({len(desc)}) {desc}")
        if len(desc) > 165:
            warnings.append(f"{route}: long description ({len(desc)})")
        if "apel" not in title.lower():
            warnings.append(f"{route}: brand absent in title {title}")
        if (lang, title) in seen:
            warnings.append(f"{route}: duplicate title with {seen[(lang, title)]}")
        seen[(lang, title)] = route
        for tag, ref in doc.refs:
            url = urlsplit(urljoin("https://preview.invalid" + route, ref))
            if url.scheme != "https" or url.netloc != "preview.invalid":
                continue
            path = unquote(url.path)
            if not path.startswith(PREFIX):
                errors.append(f"{route}: link outside preview prefix {ref}")
                continue
            rel = path.removeprefix(PREFIX)
            target = ROOT / rel
            if target.is_dir():
                target /= "index.html"
            if not target.is_file() or ROOT not in target.resolve().parents:
                errors.append(f"{route}: missing local resource {ref}")
            elif tag == "a" and url.fragment and path in docs and unquote(url.fragment) not in docs[path].ids:
                warnings.append(f"{route}: missing static anchor {ref}")
    for lang, root in LANG_ROOT.items():
        fq = {"es": "pacientes/preguntas-frecuentes", "en": "patients/faq", "de": "patienten/faq"}[lang]
        ga = {"es": "clinica/galeria", "en": "clinic/gallery", "de": "praxis/galerie"}[lang]
        if docs[PREFIX + root + "/" + fq + "/"].questions != 5:
            errors.append(f"{lang}: FAQ must retain five questions")
        photos = docs[PREFIX + root + "/" + ga + "/"].gallery
        if len(photos) != 8 or len(set(photos)) != 8:
            errors.append(f"{lang}: gallery must retain eight unique zoom links")
    return {"routes": len(docs), "errors": sorted(set(errors)), "metadata_and_anchor_warnings": sorted(set(warnings))}

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def browser():
    from playwright.sync_api import sync_playwright
    errors, tested = [], 0
    with tempfile.TemporaryDirectory() as temp:
        (Path(temp) / "apel-ortodoncia").symlink_to(ROOT, target_is_directory=True)
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=temp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                b = pw.chromium.launch()
                for width in (390, 1440):
                    ctx = b.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
                    ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin + "/") else route.abort())
                    page = ctx.new_page()
                    for lang, root in LANG_ROOT.items():
                        patient = {"es": "pacientes", "en": "patients", "de": "patienten"}[lang]
                        fq = "preguntas-frecuentes" if lang == "es" else "faq"
                        ga = {"es": "clinica/galeria", "en": "clinic/gallery", "de": "praxis/galerie"}[lang]
                        for kind, slug in (("faq", patient+"/"+fq), ("patients", patient), ("gallery", ga)):
                            path = PREFIX + root + "/" + slug + "/"
                            try:
                                response = page.goto(origin + path, wait_until="domcontentloaded", timeout=20000)
                                assert response and response.status == 200
                                page.locator(".unit-header .site-utility .unit-social").wait_for(state="visible")
                                assert page.locator(".unit-header .site-utility .unit-social a").count() == 3
                                assert page.locator(".unit-header .site-utility .portal-back").count() == 0
                                footer = page.locator("footer.apel-ortho-footer")
                                assert footer.count() == 1
                                assert footer.locator(".apel-ortho-footer-grid > *").count() == 4
                                assert footer.locator("a[href='tel:+50360061230']").count() == 1
                                assert footer.locator("a[href='tel:+50322439979']").count() == 1
                                assert footer.locator(".aof-social a").count() == 3
                                assert footer.evaluate("(e)=>getComputedStyle(e).backgroundColor") == "rgb(245, 245, 245)"
                                assert footer.locator(".aof-bottom").evaluate("(e)=>getComputedStyle(e).backgroundColor") == "rgb(100, 54, 8)"
                                assert footer.evaluate("(e)=>[...e.querySelectorAll('a[href]')].every(a=>{const r=a.getBoundingClientRect();return r.left>=-2&&r.right<=innerWidth+2})")

                                page.locator(".atz-clinic-hero").wait_for(state="visible", timeout=8000)
                                if kind == "faq":
                                    questions = page.locator(".atz-patient-question")
                                    assert questions.count() == 5
                                    for q in questions.all():
                                        summary = q.locator("summary")
                                        summary.click()
                                        assert q.get_attribute("open") is not None
                                        assert q.locator("p").is_visible()
                                        summary.click()
                                        assert q.get_attribute("open") is None
                                elif kind == "patients":
                                    cards = page.locator(".atz-patient-grid > a")
                                    assert cards.count() == 4
                                    assert len(set(cards.evaluate_all("a=>a.map(x=>x.href)"))) == 4
                                    for card in cards.all():
                                        assert card.is_visible()
                                else:
                                    photos = page.locator(".atz-gallery [data-gallery-photo]")
                                    assert photos.count() == 8
                                    photos.first.click()
                                    dialog = page.locator(".atz-gallery dialog")
                                    assert dialog.is_visible()
                                    page.keyboard.press("Escape")
                                    assert not dialog.is_visible()
                                assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2")
                                tested += 1
                            except Exception as exc:
                                errors.append(f"{width} {path}: {exc}")
                    ctx.close()
                b.close()
        finally:
            server.shutdown()
            server.server_close()
    return {"browser_cases_passed": tested, "expected": 18, "errors": errors}

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--browser", action="store_true")
    args = parser.parse_args()
    result = browser() if args.browser else static()
    print(json.dumps(result, ensure_ascii=False, indent=2))
    raise SystemExit(bool(result["errors"]))
