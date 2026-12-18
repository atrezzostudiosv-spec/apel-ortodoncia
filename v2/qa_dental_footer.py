"""APEL Dental footer: native template, live enhancement and responsive QA."""
import json
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
P = "/apel-ortodoncia/"
ROUTES = {"es": ("dental/", "dental/contacto/"),
          "en": ("en/dental/", "en/dental/contact/"),
          "de": ("de/dental/", "de/dental/kontakt/")}
WIDTHS = (375, 768, 1440)
HTML = json.loads((ROOT / "v2/dental-footer.json").read_text(encoding="utf-8"))

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

def static():
    assert set(HTML) == {"es", "en", "de"}
    for lang, content in HTML.items():
        assert content.count('class="aof-brand"') == 1, lang
        assert content.count('class="aof-explore"') == 1, lang
        assert content.count('class="aof-explore aof-care"') == 1, lang
        assert content.count('class="aof-contact"') == 1, lang
        assert content.count('class="portal-social aof-social"') == 1, lang
        assert 'Edificio Torino' not in content and 'La Capilla' not in content, lang
        assert 'tel:+50322439979' in content and 'tel:+50360061230' in content, lang
        import re
        for href in re.findall(r'href="(/apel-ortodoncia/[^"]*)"', content):
            path = href.removeprefix(P)
            path = path + "index.html" if path.endswith("/") or not path else path
            assert (ROOT/path).is_file(), f"{lang}: broken internal footer link {href}"
    js = (ROOT / "assets/app.js").read_bytes()
    css = (ROOT / "assets/style.css").read_bytes()
    assert js == (ROOT / "v2/app.js").read_bytes(), "source/published JavaScript mismatch"
    assert css == (ROOT / "v2/style.css").read_bytes(), "source/published CSS mismatch"
    assert 'dental-footer.json' in (ROOT / "v2/build.py").read_text()
    print("PASS: localized template, 3 languages, safe links, matching source/published assets", flush=True)

def browser():
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp)/"apel-ortodoncia").symlink_to(ROOT, target_is_directory=True)
        srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=tmp))
        thread = threading.Thread(target=srv.serve_forever, daemon=True)
        thread.start()
        origin = f"http://127.0.0.1:{srv.server_port}"
        try:
            with sync_playwright() as pw:
                br = pw.chromium.launch()
                for width in WIDTHS:
                    ctx = br.new_context(viewport={"width":width,"height":850},reduced_motion="reduce")
                    ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                    page = ctx.new_page()
                    for lang, routes in ROUTES.items():
                        for path in routes:
                            url = origin+P+path
                            response = page.goto(url, wait_until="domcontentloaded")
                            assert response and response.status == 200, url
                            page.locator("footer.apel-dental-footer").wait_for(timeout=7000)
                            page.evaluate("document.fonts.ready")
                            footer = page.locator("footer.apel-dental-footer")
                            assert footer.is_visible(), url
                            assert footer.locator(".apel-ortho-footer-grid > *").count() == 4, url
                            assert footer.locator(".aof-social a").count() == 3, url
                            assert footer.locator(".aof-explore:not(.aof-care) li").count() == 5, url
                            assert footer.locator(".aof-care li").count() == 4, url
                            assert footer.locator('.aof-contact a[href^="tel:"]').count() == 2, url
                            assert footer.locator('.aof-logo img').get_attribute("src") == P+"assets/media/d-logo.png", url
                            expected_book = P+({"es":"dental/citas/","en":"en/dental/appointments/","de":"de/dental/termine/"}[lang])
                            assert footer.locator(".aof-book").get_attribute("href") == expected_book, url
                            colors=footer.evaluate("""e=>({bg:getComputedStyle(e).backgroundColor,bottom:getComputedStyle(e.querySelector('.aof-bottom')).backgroundColor,columns:getComputedStyle(e.querySelector('.apel-ortho-footer-grid')).gridTemplateColumns.split(' ').length})""")
                            assert colors["bg"] == "rgb(245, 245, 245)", (url,colors)
                            assert colors["bottom"] == "rgb(34, 34, 34)", (url,colors)
                            assert colors["columns"] == (4 if width>=1051 else 2 if width>=601 else 1), (url,colors)
                            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+2"), url+": horizontal overflow"
                            print(f"PASS {lang} {path} {width}px {colors}", flush=True)
                    if width == 1440:
                        page.goto(origin+P+"ortodoncia/",wait_until="domcontentloaded")
                        assert page.locator("footer.apel-ortho-footer:not(.apel-dental-footer)").count()==1
                    ctx.close()
                br.close()
        finally:
            srv.shutdown()
            srv.server_close()

if __name__ == "__main__":
    static()
    browser()
