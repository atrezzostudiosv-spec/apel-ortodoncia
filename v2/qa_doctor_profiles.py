"""Browser regression checks for all APEL doctor profile routes."""
import json
import sys
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
WIDTH=int(sys.argv[1])
PREFIX="/apel-ortodoncia/"
DOCTORS=("andre-apel","david-arguello","jaime-fuentes","minerva-quevedo","mirna-arevalo","veronica-de-apel")
ROUTES=[root+name+"/index.html" for root in ("dental/especialistas/","en/dental/specialists/","de/dental/spezialisten/") for name in DOCTORS]
ROUTES += [root+"andre-apel/index.html" for root in ("ortodoncia/doctores/","en/orthodontics/doctors/","de/kieferorthopaedie/aerzte/")]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def main():
    report={"width":WIDTH,"routes":len(ROUTES),"passed":[],"errors":[]}
    output=ROOT/"qa-doctor-profiles-output"
    output.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        (Path(temp)/"apel-ortodoncia").symlink_to(ROOT,target_is_directory=True)
        server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=temp))
        threading.Thread(target=server.serve_forever,daemon=True).start()
        origin=f"http://127.0.0.1:{server.server_port}"
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch()
                context=browser.new_context(viewport={"width":WIDTH,"height":900},reduced_motion="reduce")
                context.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                page=context.new_page()
                for path in ROUTES:
                    stage='load'
                    try:
                        response=page.goto(origin+PREFIX+path.removesuffix("index.html"),wait_until="domcontentloaded",timeout=20000)
                        assert response and response.status==200,"HTTP failure"
                        hero=page.locator(".atz-doctor-hero")
                        assert hero.count()==1,"missing shared hero"
                        hero.locator("img").evaluate("(i)=>i.decode()")
                        assert hero.evaluate("""h=>{const r=h.getBoundingClientRect(),v=h.querySelector('.atz-hero-visual').getBoundingClientRect(),i=h.querySelector('img');return Math.abs(r.width-v.width)<2 && getComputedStyle(i).objectFit==='cover' && (innerWidth<=680 || Math.abs(r.height-v.height)<2)}"""),"hero coverage"
                        nav=page.locator(".atz-andre-nav")
                        if WIDTH>900:
                            page.locator(".atz-andre-intro").evaluate("(e)=>document.fonts.ready")
                            alignment=page.locator(".atz-andre-editorial").evaluate("""e=>{
                                const rect=s=>e.querySelector(s).getBoundingClientRect();
                                const photo=rect('.atz-andre-intro>figure'),intro=rect('.atz-andre-intro>div'),
                                      nav=rect('.atz-andre-reading>.atz-andre-nav'),reading=rect('.atz-andre-reading>.atz-andre-grid');
                                return {left:Math.abs(photo.left-nav.left),railWidth:Math.abs(photo.width-nav.width),
                                        right:Math.abs(intro.left-reading.left),contentWidth:Math.abs(intro.width-reading.width)};
                            }""")
                            assert max(alignment.values())<=2, f"Profile column misalignment: {alignment}"

                        groups=page.locator(".atz-andre-group")
                        count=groups.count()
                        assert 2<=count<=6,"invalid section count"
                        assert page.locator(".atz-andre-next").count()==count-1 and page.locator(".atz-andre-previous").count()==count-1,"navigation continuity"
                        page.locator(".atz-andre-reading.is-enhanced").wait_for(timeout=5000)
                        last=groups.last.get_attribute("id")
                        if WIDTH<=900:
                            page.locator("#andre-chapter-select").select_option(last)
                        else:
                            nav.locator("a[href='#"+last+"']").click()
                        stage="last anchor"
                        page.wait_for_function("(id)=>location.hash==='#'+id",arg=last)
                        stage="sticky rail geometry"
                        page.wait_for_function("""()=>{const n=document.querySelector('.atz-andre-nav');const h=document.querySelector('.unit-header');const r=n.getBoundingClientRect();return r.top>=h.getBoundingClientRect().bottom-3 && r.bottom<=innerHeight+3}""",timeout=5000)
                        stage="active section"
                        page.wait_for_function("(id)=>document.querySelector('.atz-andre-nav-links a[aria-current=location]')?.hash==='#'+id",arg=last,timeout=5000)
                        stage="responsive section controls"
                        if WIDTH<=900:
                            assert not page.locator(".atz-andre-chapter-links").first.is_visible(),"duplicate mobile navigation visible"
                            assert groups.nth(1).evaluate("(g)=>getComputedStyle(g).borderTopWidth")=="1px","missing section divider"
                            assert groups.nth(1).locator("h2").evaluate("(h)=>getComputedStyle(h,'::before').backgroundColor")=="rgb(192, 215, 43)","missing APEL green section accent"
                        else:
                            assert groups.last.locator(".atz-andre-previous").is_visible(),"desktop navigation unexpectedly hidden"
                        stage="previous section"
                        previous=groups.nth(count-2).get_attribute("id")
                        if WIDTH<=900:
                            page.locator("#andre-chapter-select").select_option(previous)
                        else:
                            groups.last.locator(".atz-andre-previous").click()
                        page.wait_for_function("(id)=>location.hash==='#'+id",arg=previous)
                        if path in ("ortodoncia/doctores/andre-apel/index.html","dental/especialistas/veronica-de-apel/index.html","dental/especialistas/minerva-quevedo/index.html"):
                            page.screenshot(path=str(output/(path.replace("/","_")+".png")),animations="disabled")
                        report["passed"].append(path)
                    except Exception as exc:
                        diagnostics=page.evaluate("""()=>{const rect=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}};return {hash:location.hash,active:document.querySelector('.atz-andre-nav-links a[aria-current=location]')?.hash,header:rect('.unit-header'),rail:rect('.atz-andre-nav'),reading:rect('.atz-andre-reading'),last:rect('.atz-andre-group:last-child'),viewport:innerHeight,scrollY:scrollY}}""")
                        report["errors"].append(f"{path}: {stage}: {exc}; {diagnostics}")
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
    (output/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
    print(json.dumps(report,indent=2,ensure_ascii=False))
    return 1 if report["errors"] else 0

if __name__=="__main__":
    sys.exit(main())
