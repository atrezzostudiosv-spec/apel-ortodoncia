"""Geometry and content regression test for the three Dental homepages.
Serves the checked-out website at its Pages prefix; no forms or external services.
Run: python v2/qa_ortho_heroes.py 1440
"""
import json
import sys
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTH = int(sys.argv[1]) if len(sys.argv) > 1 else 1440
PREFIX = "/apel-ortodoncia/"
ROUTES = sorted(p.relative_to(ROOT).as_posix()
                for folder in ("dental", "en/dental", "de/dental")
                for p in [(ROOT / folder / "index.html")])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def near(a, b):
    return abs(a-b) <= 2

def main():
    report = {"width": WIDTH, "expected": 3, "routes": len(ROUTES), "results": [], "errors": []}
    if len(ROUTES) != 3:
        report["errors"].append(f"Expected 3 routes, found {len(ROUTES)}")
    output = ROOT / "qa-dental-home-output"
    output.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        (Path(temp) / "apel-ortodoncia").symlink_to(ROOT, target_is_directory=True)
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=temp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch()
                context = browser.new_context(viewport={"width": WIDTH, "height": 900}, reduced_motion="reduce")
                context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                page = context.new_page()
                for path in ROUTES:
                    try:
                        response = page.goto(origin+PREFIX+path.removesuffix("index.html"), wait_until="domcontentloaded", timeout=20000)
                        if response is None or response.status != 200:
                            raise RuntimeError("Page HTTP failure")
                        hero = page.locator("main .atz-clinic-hero")
                        hero.wait_for(state="visible", timeout=6000)
                        if hero.count() != 1:
                            raise RuntimeError(f"Expected one hero, found {hero.count()}")
                        image = hero.locator(".atz-hero-visual img")
                        image.evaluate("(img)=>img.decode()")
                        geometry = hero.evaluate("""h=>{
                            const v=h.querySelector(':scope > .atz-hero-visual');
                            const i=v.querySelector('img');
                            const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
                            return {hero:rect(h),visual:rect(v),image:rect(i),fit:getComputedStyle(i).objectFit,
                                    photo:getComputedStyle(h).getPropertyValue('--atz-mobile-photo').trim(),
                                    source:i.currentSrc,natural:[i.naturalWidth,i.naturalHeight],
                                    pageWidth:document.documentElement.clientWidth};
                        }""")
                        H,V,I = (geometry[k] for k in ("hero","visual","image"))
                        ok = (near(H["w"],geometry["pageWidth"]) and near(V["w"],H["w"])
                              and near(V["x"],H["x"]) and near(V["y"],H["y"])
                              and all(near(V[k],I[k]) for k in ("x","y","w","h"))
                              and geometry["fit"]=="cover" and min(geometry["natural"])>0
                              and (near(V["h"],H["h"]) if WIDTH>680 else 0<V["h"]<=H["h"]+2))
                        assert page.locator("main h1").count()==1
                        assert page.locator(".atz-dental-person").count()==6
                        assert page.locator(".atz-dental-person-lead").count()==2
                        assert "/andre-apel/" in page.locator(".atz-dental-person>a").nth(0).get_attribute("href")
                        assert "/veronica-de-apel/" in page.locator(".atz-dental-person>a").nth(1).get_attribute("href")
                        assert page.locator(".atz-dental-person>a").count()==6
                        expected_order = ["andre-apel","veronica-de-apel","jaime-fuentes","minerva-quevedo","david-arguello","mirna-arevalo"]
                        assert page.locator(".atz-dental-person>a").evaluate_all("(els)=>els.map(e=>e.getAttribute('href').split('/').filter(Boolean).pop())") == expected_order
                        cards = page.locator(".atz-dental-person>a").evaluate_all("(els)=>els.map(e=>{const r=e.getBoundingClientRect();const f=e.querySelector('figure').getBoundingClientRect();const t=e.querySelector('.atz-home-treatment-access').getBoundingClientRect();return {w:r.width,h:r.height,y:r.y,fw:f.width,fh:f.height,cta:r.bottom-t.bottom}})")
                        assert max(c["w"] for c in cards)-min(c["w"] for c in cards)<=2, "Unequal card widths"
                        assert max(c["h"] for c in cards)-min(c["h"] for c in cards)<=2, "Unequal card heights"
                        assert max(c["fh"] for c in cards)-min(c["fh"] for c in cards)<=2, "Unequal image heights"
                        assert max(c["cta"] for c in cards)-min(c["cta"] for c in cards)<=2, "Unequal CTA alignment"
                        columns = 3 if WIDTH>900 else 2 if WIDTH>480 else 1
                        assert sum(near(c["y"],cards[0]["y"]) for c in cards)==columns, "Incorrect grid columns"
                        assert page.locator(".atz-dental-family").count()==4
                        assert page.locator(".atz-dental-family-photo img").count()==4
                        assert page.locator(".atz-dental-family-photo img").evaluate_all("(imgs)=>Promise.all(imgs.map(i=>i.decode())).then(()=>imgs.every(i=>i.naturalWidth>0))"), "Treatment visual missing"
                        assert page.locator(".atz-dental-family li a").count()==8
                        assert page.locator(".atz-dental-ortho-inline a").count()==1
                        assert "/dental/" in page.locator(".atz-dental-ortho-inline a").get_attribute("href")
                        assert page.locator(".atz-dental-team .atz-dental-center").count()==0
                        assert page.locator(".atz-dental-clinic .action-row a").count()==1
                        assert page.locator(".atz-dental-home > section").evaluate_all("(els)=>els.map(e=>e.id)") == ["d-home-02","dental-team","d-home-05","d-home-07"]
                        assert page.locator(".unit-header-d .site-utility").evaluate("(e)=>getComputedStyle(e).backgroundColor") == "rgb(229, 229, 229)"
                        assert page.locator('main [href="#d-home-02"]').count()==1
                        assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+2"), "Horizontal overflow"
                        assert page.locator("main .atz-dental-person img").evaluate_all("(imgs)=>Promise.all(imgs.map(i=>i.decode())).then(()=>imgs.every(i=>i.naturalWidth>0))"), "Portrait image missing"
                        report["results"].append({"path":path,"pass":ok,**geometry})
                        if not ok:
                            report["errors"].append(f"{path}: geometry mismatch {geometry}")
                        if True:
                            page.screenshot(full_page=True,path=str(output / (str(WIDTH)+"-"+path.replace("/","_")+".png")),animations="disabled",timeout=10000)
                    except Exception as exc:
                        report["errors"].append(f"{path}: {exc}")
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
    (output / f"report-{WIDTH}.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
    print(json.dumps({"width":WIDTH,"routes":len(ROUTES),"passed":sum(r["pass"] for r in report["results"]),"errors":report["errors"]},ensure_ascii=False,indent=2))
    return 1 if report["errors"] else 0

if __name__=="__main__":
    sys.exit(main())
