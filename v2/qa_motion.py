"""Regression checks for APEL's global one-shot editorial motion."""
import sys
import threading
import tempfile
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
WIDTH=int(sys.argv[1])
ROUTES=("", "dental/", "ortodoncia/", "dental/especialistas/veronica-de-apel/",
        "dental/tratamientos/endodoncia/", "ortodoncia/tratamientos/aparatos/brackets-convencionales/",
        "ortodoncia/clinica/galeria/", "ortodoncia/pacientes/ligas-de-colores/",
        "ortodoncia/contacto/", "dental/privacidad/", "en/dental/", "de/kieferorthopaedie/")
with tempfile.TemporaryDirectory() as temp:
    (Path(temp)/"apel-ortodoncia").symlink_to(ROOT,target_is_directory=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=temp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            origin=f"http://127.0.0.1:{server.server_port}/apel-ortodoncia/"
            for mode in ("no-preference","reduce"):
                ctx=browser.new_context(viewport={"width":WIDTH,"height":850},reduced_motion=mode)
                ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
                page=ctx.new_page()
                page.add_init_script("""window.motionEvents=[];document.addEventListener('animationstart',e=>{if(e.animationName.startsWith('apelMotion'))window.motionEvents.push(e.target)})""")
                for path in ROUTES:
                    page.goto(origin+path,wait_until="load")
                    if mode=="no-preference":
                        page.wait_for_function("document.documentElement.dataset.apelMotionReady==='true'",timeout=6000)
                        page.evaluate("window.scrollTo(0,0)")
                        # Traverse the document at ordinary viewport increments.
                        page.evaluate("""async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight*.8){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}window.scrollTo(0,document.documentElement.scrollHeight)}""")
                        page.wait_for_function("window.motionEvents.length>0",timeout=3000)
                        page.wait_for_function("!document.querySelector('[data-apel-motion]')",timeout=4000)
                        assert page.evaluate("window.motionEvents.length===new Set(window.motionEvents).size"),path+": repeated animation"
                        count=page.evaluate("window.motionEvents.length")
                        page.evaluate("window.scrollTo(0,0)")
                        page.wait_for_timeout(150)
                        assert page.evaluate("window.motionEvents.length") == count or page.evaluate("window.motionEvents.length===new Set(window.motionEvents).size")
                    else:
                        assert page.locator("[data-apel-motion]").count()==0,path
                        assert page.evaluate("!document.documentElement.dataset.apelMotionReady"),path
                    assert page.locator("main").is_visible(),path
                    assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+2"),path+": overflow"
                    assert page.locator("form[data-apel-motion],dialog[data-apel-motion],nav[data-apel-motion],.atz-andre-nav[data-apel-motion]").count()==0,path
                ctx.close()
            # With JavaScript disabled, the original document stays readable.
            ctx=browser.new_context(viewport={"width":WIDTH,"height":850},java_script_enabled=False)
            page=ctx.new_page()
            for path in ("","dental/","ortodoncia/"):
                page.goto(origin+path)
                assert page.locator("main").is_visible()
                assert page.locator("[data-apel-motion]").count()==0
            ctx.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
