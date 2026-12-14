"""APEL portal: intro, responsive layout and reduced motion."""
import sys
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTH = int(sys.argv[1])
with tempfile.TemporaryDirectory() as temp:
    (Path(temp) / "apel-ortodoncia").symlink_to(ROOT, target_is_directory=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=temp))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            for lang in ("", "en/", "de/"):
                url = f"http://127.0.0.1:{server.server_port}/apel-ortodoncia/{lang}"
                for reduced in ("no-preference", "reduce"):
                    context = browser.new_context(viewport={"width": WIDTH, "height": 900}, reduced_motion=reduced)
                    page = context.new_page()
                    page.goto(url, wait_until="domcontentloaded")
                    intro = page.locator(".apel-brand-reveal")
                    assert intro.count() == 1
                    assert intro.locator("img").count() == 1
                    assert intro.locator(".apel-reveal-apple img").count() == 1
                    assert page.locator(".portal-entry").count() == 2
                    assert page.locator(".portal-social a").count() == 3
                    if reduced == "no-preference":
                        # Check the boot marker even if the animation completed on a slow runner.
                        assert page.evaluate("sessionStorage.getItem('apel.portal.welcome.v2')") == "1"
                        page.wait_for_function("!document.documentElement.classList.contains('apel-welcome')", timeout=4500)
                        page.reload(wait_until="domcontentloaded")
                        assert not page.locator("html").evaluate("(e)=>e.classList.contains('apel-welcome')")
                    else:
                        assert not intro.is_visible()
                    cards = page.locator(".portal-entry").evaluate_all("(els)=>els.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,y:r.y,x:r.x}})")
                    assert abs(cards[0]["w"]-cards[1]["w"]) <= 2
                    assert abs(cards[0]["h"]-cards[1]["h"]) <= 2
                    assert (abs(cards[0]["y"]-cards[1]["y"]) <= 2) == (WIDTH>680)
                    assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+2")
                    assert page.locator(".portal-entry").evaluate_all("(els)=>els.every(e=>getComputedStyle(e).backgroundImage==='none')")
                    assert page.locator(".portal-photo img").evaluate_all("(els)=>Promise.all(els.map(e=>e.decode())).then(()=>els.every(e=>e.naturalWidth>0))")
                    context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
