"""Verify the approved Dental header across 108 routes and responsive widths."""
import argparse, json, tempfile, threading
from collections import Counter
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
P="/apel-ortodoncia/"
ROOTS={"es":"dental/","en":"en/dental/","de":"de/dental/"}
SECTIONS={"es":("clinica/","especialistas/","tratamientos/","contacto/","citas/","ortodoncia/"),"en":("clinic/","specialists/","treatments/","contact/","appointments/","en/orthodontics/"),"de":("praxis/","spezialisten/","behandlungen/","kontakt/","termine/","de/kieferorthopaedie/")}
KEYS=["clinic","team","treatments","esthetics","specialties","contact"]
def static():
    errors=[]; total=0
    def need(ok,msg):
        if not ok: errors.append(msg)
    for lang,root in ROOTS.items():
        clinic,team,treatment,contact,booking,other=SECTIONS[lang]
        paths=sorted((ROOT/root).rglob("index.html"))
        need(len(paths)==36,lang+": 36 routes")
        original=json.loads((ROOT/"v2"/f"dental-treatment-{lang}.json").read_text())["entries"]
        expected_treatments={P+e["path"].removesuffix("index.html") for k,e in original.items() if k!="d-tratamientos"}
        for path in paths:
            total+=1
            rel=path.relative_to(ROOT).as_posix()
            route=P+rel.removesuffix("index.html")
            doc=BeautifulSoup(path.read_text(),"html.parser")
            header=doc.select_one(".unit-header-d"); nav=header.select_one(".primary-navigation")
            need([x.get("data-dental-nav") for x in nav.select(":scope > ul > li")]==KEYS,rel+": six primary items")
            need(not nav.select("details details,.header-subgroup,.header-submenu-wide"),rel+": no nested menus")
            need(len(nav.select("details"))==3,rel+": three disclosures")
            for key,sub in (("clinic",clinic),("treatments",treatment),("contact",contact)):
                node=nav.select_one(f'[data-dental-nav="{key}"] > a')
                need(node is not None and node.get("href")==P+root+sub,rel+": direct "+key)
            links=lambda k:[a["href"] for a in nav.select(f'[data-dental-nav="{k}"] .header-submenu a')]
            est,spec,doctors=links("esthetics"),links("specialties"),links("team")
            need(len(est)==5 and len(spec)==8 and len(set(est+spec))==13 and set(est+spec)==expected_treatments,rel+": 13 unique services")
            need(len(doctors)==7 and doctors[1:3]==[P+root+team+"andre-apel/",P+root+team+"veronica-de-apel/"],rel+": Apel first")
            need(header.select_one(".header-logo")["href"]==P+root,rel+": home logo")
            need(len(header.select(".header-book-cta"))==1 and header.select_one(".header-book-cta")["href"]==P+root+booking,rel+": standalone booking")
            need(header.select_one(".site-utility .cw-clinic-switch")["href"]==P+other,rel+": ortho switch")
            actual=[x["href"] for x in header.select('a[aria-current="page"]:not([hreflang])')]
            need(actual==([route] if route in [a["href"] for a in header.select("a[href]:not([hreflang])")] else []),rel+": current route")
            for a in header.select("a[href]"):
                href=a["href"]
                if href.startswith(P):
                    f=ROOT/href.removeprefix(P)
                    if f.is_dir(): f=f/"index.html"
                    need(f.is_file(),rel+": missing "+href)
    print(json.dumps({"routes":total,"errors":errors},ensure_ascii=False))
    return bool(errors) or total!=108
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
def browser(width):
    from playwright.sync_api import sync_playwright
    errors=[]; passed=0
    out=ROOT/"qa-dental-header-output";out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        (Path(temp)/"apel-ortodoncia").symlink_to(ROOT,target_is_directory=True)
        srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=temp))
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        origin=f"http://127.0.0.1:{srv.server_port}"
        try:
            with sync_playwright() as pw:
                br=pw.chromium.launch()
                ctx=br.new_context(viewport={"width":width,"height":900},reduced_motion="reduce")
                ctx.route("**/*",lambda route:route.continue_() if route.request.url.startswith(origin+"/") else route.abort())
                page=ctx.new_page()
                for lang,root in ROOTS.items():
                    try:
                        page.goto(origin+P+root,wait_until="domcontentloaded")
                        header=page.locator(".unit-header-d")
                        header.locator(".carewell-menu-toggle").wait_for(state="attached")
                        page.evaluate("document.fonts.ready")
                        toggle=header.locator(".carewell-menu-toggle")
                        nav=header.locator(".primary-navigation")
                        assert header.locator(".site-utility .unit-social a").count()==3
                        assert header.locator(".site-utility .portal-back").count()==0
                        assert header.locator(".site-utility .unit-social").is_visible()
                        assert header.locator(".header-book-cta").count()==1
                        assert header.locator(".header-book-cta").is_visible()
                        assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+2"),"page overflow"
                        if width<1280:
                            assert toggle.is_visible() and not nav.is_visible(),"mobile collapsed"
                            toggle.click()
                            assert nav.is_visible(),"mobile open"
                        else:
                            assert not toggle.is_visible() and nav.is_visible(),"desktop navigation"
                            assert header.evaluate("""h=>{const row=h.querySelector('.header-row'),r=row.getBoundingClientRect(),items=[...row.querySelectorAll('.header-logo,.primary-navigation > ul > li,.header-book-cta')].map(e=>e.getBoundingClientRect());return items.every(x=>x.left>=r.left-1&&x.right<=r.right+1)&&items.every((x,i)=>i===0||x.left>=items[i-1].right-2)}"""),"header fit"
                        for key,count in (("team",7),("esthetics",5),("specialties",8)):
                            d=nav.locator(f'[data-dental-nav="{key}"] details')
                            summary=d.locator("summary")
                            if width>=1280: summary.hover()
                            else: summary.click()
                            assert d.evaluate("(d)=>d.open"),key+" disclosure"
                            panel=d.locator(".header-submenu")
                            assert panel.locator("a").count()==count,key+" links"
                            assert panel.evaluate("(p)=>{const r=p.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1}"),key+" menu fit"
                            assert nav.locator("details[open]").count()==1,key+" exclusive"
                            page.screenshot(path=str(out/f"{width}-{lang}-{key}.png"),animations="disabled")
                            if width>=1280:
                                summary.focus();summary.press("Escape")
                            else: summary.click()
                            assert not d.evaluate("(d)=>d.open"),key+" closes"
                        if width<1280:
                            toggle.click()
                            assert not nav.is_visible()
                        passed+=1
                    except Exception as exc: errors.append(f"{width} {lang}: {exc}")
                br.close()
        finally: srv.shutdown();srv.server_close()
    print(json.dumps({"width":width,"passed":passed,"errors":errors},ensure_ascii=False))
    return bool(errors) or passed!=3
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--browser",type=int);a=p.parse_args()
    raise SystemExit(browser(a.browser) if a.browser else static())
