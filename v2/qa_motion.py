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
ENGINE=sys.argv[2] if len(sys.argv)>2 else 'chromium'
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
            browser=getattr(pw,ENGINE).launch()
            origin=f"http://127.0.0.1:{server.server_port}/apel-ortodoncia/"
            for mode in ("no-preference","reduce"):
                ctx=browser.new_context(viewport={"width":WIDTH,"height":850},reduced_motion=mode)
                ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(origin) else r.abort())
                page=ctx.new_page()
                errors=[]
                page.on("pageerror",lambda e: errors.append(str(e)))
                page.add_init_script("""window.motionEvents=[];document.addEventListener('animationstart',e=>{if(e.animationName.startsWith('apelMotion')){const r=e.target.getBoundingClientRect(),s=getComputedStyle(e.target);window.motionEvents.push({el:e.target,hero:!!e.target.closest('.atz-clinic-hero,.atz-hero-copy,.carewell-hero,.interior-title,.treatment-cover,.profile-cover,.patient-hero'),opacity:Number(s.opacity),duration:parseFloat(s.animationDuration),visible:r.bottom>0&&r.top<innerHeight,when:performance.now(),kind:e.target.dataset.apelMotion})}})""")
                for path in ROUTES:
                    print(f"Testing {WIDTH} {mode} /{path}",flush=True)
                    errors.clear()
                    page.goto(origin+path,wait_until="load")
                        if path in ('dental/','en/dental/','de/dental/') and WIDTH<=680:
                            card_metrics=page.evaluate("""()=>{
                              const cards=[...document.querySelectorAll('.atz-dental-families>.atz-dental-family')];
                              if(cards.length!==4)return {count:cards.length};
                              const first=cards[0],second=cards[1];
                              const a=first.getBoundingClientRect(),b=second.getBoundingClientRect();
                              const st=getComputedStyle(first);
                              const pad=getComputedStyle(first.querySelector('.atz-dental-family-copy'));
                              const title=getComputedStyle(first.querySelector('h3'));
                              const list=getComputedStyle(first.querySelector('ul'));
                              return {
                                count:cards.length,
                                gap:b.top-a.bottom,
                                border:parseFloat(st.borderTopWidth),
                                radius:parseFloat(st.borderTopLeftRadius),
                                padding:parseFloat(pad.paddingLeft),
                                headingWeight:Number(title.fontWeight),
                                headingSize:parseFloat(title.fontSize),
                                listRule:parseFloat(list.borderTopWidth)
                              };
                            }""")
                            assert card_metrics['count']==4,card_metrics
                            assert card_metrics['gap']>=22,card_metrics
                            assert card_metrics['border']>=1 and card_metrics['radius']>=12,card_metrics
                            assert card_metrics['padding']>=17,card_metrics
                            assert card_metrics['headingWeight']>=600 and card_metrics['headingSize']>=20,card_metrics
                            assert card_metrics['listRule']>=1,card_metrics
                    if mode=="no-preference":
                        try:
                            page.wait_for_function("document.documentElement.dataset.apelMotionReady==='true'",timeout=6000)
                        except Exception as exc:
                            raise AssertionError(f"{path}: motion initialization failed; page errors={errors}") from exc
                        eligible=int(page.locator("html").get_attribute("data-apel-motion-armed") or 0)
                        diagnostics=page.evaluate("""()=>({candidates:document.documentElement.dataset.apelMotionCandidates,mainCandidates:document.documentElement.dataset.apelMotionMainCandidates,armed:document.documentElement.dataset.apelMotionArmed,mainArmed:document.documentElement.dataset.apelMotionMainArmed,scrollY:scrollY,height:innerHeight,documentHeight:document.documentElement.scrollHeight,pending:document.querySelectorAll('[data-apel-motion-pending]').length})""")
                        print(f'{path}: {diagnostics}',flush=True)
                        assert page.locator('html').get_attribute('data-apel-motion-version')=='6'
                        if path in ('dental/','ortodoncia/'):
                            assert int(diagnostics['mainArmed'] or 0)>=4,f'{path}: too few below-fold main candidates: {diagnostics}'
                            page.evaluate("document.fonts.ready")
                            # A card must not reveal just because a sliver is visible.
                            target=page.locator('main [data-apel-motion-pending="card"]').first.element_handle()
                            assert target is not None,path+': missing card candidate'
                            target.evaluate("e=>{window.motionCard=e;window.scrollTo({top:window.scrollY+e.getBoundingClientRect().top-innerHeight+18,behavior:'instant'})}")
                            page.wait_for_timeout(220)
                            assert target.evaluate("e=>e.hasAttribute('data-apel-motion-pending') && !window.motionEvents.some(x=>x.el===e)"),path+': premature card reveal'
                            # Advance until the card has a meaningful visible area.
                            target.evaluate("e=>window.scrollTo({top:window.scrollY+e.getBoundingClientRect().top-innerHeight*.48,behavior:'instant'})")
                            page.wait_for_function("window.motionEvents.some(e=>e.el===window.motionCard&&e.visible&&e.opacity<.65&&e.duration>=.60)",timeout=3000)
                            page.wait_for_function("!window.motionCard.hasAttribute('data-apel-motion')",timeout=3000)
                            assert target.evaluate("e=>Number(getComputedStyle(e).opacity)>.95"),path+': card never finished revealing'
                        if path=='dental/':
                            # Check the precise user reference: the specialists' visible row
                            # rises in left-to-right order, with overlapping entrances.
                            row=page.locator('.atz-dental-people .atz-dental-person').first.element_handle()
                            row.evaluate("e=>{window.motionRow=[...e.parentElement.children].filter(n=>Math.abs(n.getBoundingClientRect().top-e.getBoundingClientRect().top)<=24);window.scrollTo({top:window.scrollY+e.getBoundingClientRect().top-innerHeight*.45,behavior:'instant'})}")
                            page.wait_for_function("window.motionRow.every(el=>window.motionEvents.some(e=>e.el===el&&e.kind==='card'))",timeout=3000)
                            row_events=page.evaluate("window.motionRow.map(el=>window.motionEvents.find(e=>e.el===el&&e.kind==='card').when)")
                            print(f'Card row onset times: {row_events}',flush=True)
                            assert len(row_events)==(1 if WIDTH<=480 else 2 if WIDTH<=900 else 3),row_events
                            assert all(65<=b-a<=230 for a,b in zip(row_events,row_events[1:])),row_events
                            page.wait_for_function("window.motionRow.every(el=>!el.hasAttribute('data-apel-motion')&&Number(getComputedStyle(el).opacity)>.95)",timeout=3000)
                        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
                        assert page.evaluate("!window.motionEvents.some(e=>e.hero)"),path+": entry hero animated"
                        # Confirm the title is not running a reveal while the initial screen is visible.
                        assert page.locator("main h1[data-apel-motion],.atz-hero-copy [data-apel-motion]").count()==0,path
                        # Use actual incremental scroll, bypassing global smooth-scroll CSS.
                        page.evaluate("""async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight*.35){window.scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,65))}window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})}""")
                        if eligible:
                            page.wait_for_function("window.motionEvents.length>0",timeout=3000)
                        if path in ('dental/','ortodoncia/'):
                            assert page.evaluate('window.motionEvents.filter(e=>e.visible&&e.opacity<.65&&e.duration>=.50).length>=3'),f'{path}: insufficient visible reveals: {diagnostics}'
                        page.wait_for_function("!document.querySelector('[data-apel-motion]')",timeout=4000)
                        assert page.evaluate("window.motionEvents.length===new Set(window.motionEvents.map(e=>e.el)).size"),path+": repeated animation"
                        assert page.evaluate("!window.motionEvents.some(e=>e.hero)"),path+": hero animated on scroll"
                        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
                        page.wait_for_timeout(150)
                        assert page.evaluate("window.motionEvents.length===new Set(window.motionEvents.map(e=>e.el)).size"),path
                    else:
                        assert page.locator("[data-apel-motion],[data-apel-motion-pending]").count()==0,path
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
                assert page.locator("[data-apel-motion],[data-apel-motion-pending]").count()==0
            ctx.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
