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
                errors=[]
                page.on("pageerror",lambda e: errors.append(str(e)))
                page.add_init_script("""window.motionEvents=[];document.addEventListener('animationstart',e=>{if(e.animationName.startsWith('apelMotion'))window.motionEvents.push({el:e.target,hero:!!e.target.closest('.atz-clinic-hero,.atz-hero-copy,.carewell-hero,.interior-title,.treatment-cover,.profile-cover,.patient-hero')})})""")
                for path in ROUTES:
                    print(f"Testing {WIDTH} {mode} /{path}",flush=True)
                    errors.clear()
                    page.goto(origin+path,wait_until="load")
                    if mode=="no-preference":
                        try:
                            page.wait_for_function("document.documentElement.dataset.apelMotionReady==='true'",timeout=6000)
                        except Exception as exc:
                            raise AssertionError(f"{path}: motion initialization failed; page errors={errors}") from exc
                        eligible=int(page.locator("html").get_attribute("data-apel-motion-eligible") or 0)
                        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
                        assert page.evaluate("!window.motionEvents.some(e=>e.hero)"),path+": entry hero animated"
                        # Confirm the title is not running a reveal while the initial screen is visible.
                        assert page.locator("main h1[data-apel-motion],.atz-hero-copy [data-apel-motion]").count()==0,path
                        # Use actual incremental scroll, bypassing global smooth-scroll CSS.
                        page.evaluate("""async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight*.35){window.scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,65))}window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})}""")
                        if eligible:
                            page.wait_for_function("window.motionEvents.length>0",timeout=3000)
                        page.wait_for_function("!document.querySelector('[data-apel-motion]')",timeout=4000)
                        assert page.evaluate("window.motionEvents.length===new Set(window.motionEvents.map(e=>e.el)).size"),path+": repeated animation"
                        assert page.evaluate("!window.motionEvents.some(e=>e.hero)"),path+": hero animated on scroll"
                        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
                        page.wait_for_timeout(150)
                        assert page.evaluate("window.motionEvents.length===new Set(window.motionEvents.map(e=>e.el)).size"),path
                    else:
                        assert page.locator("[data-apel-motion]").count()==0,path
                        assert page.evaluate("!document.documentElement.dataset.apelMotionReady"),path
                    assert page.locator("main").is_visible(),path
                    assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+2"),path+": overflow"
                    assert page.locator("form[data-apel-motion],dialog[data-apel-motion],nav[data-apel-motion],.atz-andre-nav[data-apel-motion]").count()==0,path
                    if errors:
                        print(f"{path}: other page script errors: {errors}",flush=True)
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
