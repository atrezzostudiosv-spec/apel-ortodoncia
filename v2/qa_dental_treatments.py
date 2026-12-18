"""Read-only QA of the 69 localized Dental treatment pages and original archive."""
import argparse
from collections import Counter
import json
from pathlib import Path
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urljoin, urlsplit, unquote
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
PREFIX="/apel-ortodoncia/"
LANGS=("es","en","de")
DATA={l:json.loads((ROOT/"v2"/f"dental-treatment-{l}.json").read_text()) for l in LANGS}
SHARED={l:json.loads((ROOT/"v2"/f"dental-shared-treatment-{l}.json").read_text())["entries"] for l in LANGS}
def check():
    errors=[]; total=0; original_blocks=0
    def need(ok,msg):
        if not ok: errors.append(msg)
    def traces(s): return Counter(b for n in s.select("[data-apel-block]") for b in n["data-apel-block"].split())
    for lang in LANGS:
        entries=DATA[lang]["entries"]; need(len(entries)==14,f"{lang}: entry count")
        for key,e in entries.items():
            total+=1; path=ROOT/e["path"]; p=e["path"]
            doc=BeautifulSoup(path.read_text(),"html.parser")
            m=doc.select_one("main"); hist=BeautifulSoup(DATA[lang]["archive"][key]["original"],"html.parser")
            archive=doc.select_one("[data-atz-archive-ref]")
            need(archive is not None and archive.has_attr("hidden"),f"{p}: archive")
            need(traces(hist)==traces(m),f"{p}: historical trace mismatch")
            original_blocks+=sum(traces(hist).values())
            need(doc.html.get("lang")==lang and len(doc.select("h1"))==1,f"{p}: language/h1")
            need(doc.title.get_text()==e["title"],f"{p}: title")
            need(doc.select_one('meta[name=description]')["content"]==e["description"],f"{p}: description")
            need("noindex" in doc.select_one('meta[name=robots]')["content"],f"{p}: noindex")
            route=PREFIX+p.removesuffix("index.html")
            need(doc.select_one('link[rel=canonical]')["href"]==route,f"{p}: canonical")
            need({a["hreflang"]:a["href"] for a in doc.select("link[hreflang]")}=={l:PREFIX+DATA[l]["entries"][key]["path"].removesuffix("index.html") for l in LANGS},f"{p}: hreflang")
            ids=Counter(n["id"] for n in doc.select("[id]"))
            need(all(v==1 for v in ids.values()),f"{p}: duplicate IDs")
            need(all(a["id"] in ids for a in hist.select('[id^="d-"]')),f"{p}: historical anchors")
            need(len(m.select(".atz-dental-treatment-hero"))==1,f"{p}: hero")
            if key=="d-tratamientos":
                links=[a["href"] for a in m.select(".atz-treatment-card>a")]
                need(len(links)==7 and len(set(links))==7,f"{p}: seven original appliance topics")
                need(len(m.select(".atz-complementary-card"))==3,f"{p}: three original complementary topics")
                catalog_links={a["href"] for a in m.select(".atz-treatment-card>a,.atz-complementary-card a.atz-complementary-access")}
                expected={PREFIX+v["path"].removesuffix("index.html") for v in SHARED[lang].values()}|{PREFIX+entries["d-blanqueamiento"]["path"].removesuffix("index.html")}
                need(catalog_links==expected,f"{p}: all ten catalogue destinations stay in Dental")
                need(len(m.select(".atz-treatment-card-visual img,.atz-complementary-photo img"))==10,f"{p}: ten illustrations")
                nav=doc.select_one(".primary-navigation")
                need(nav is not None,f"{p}: primary navigation")
                if nav:
                    targets={a["href"] for a in nav.select("a[href]")}
                    need({PREFIX+v["path"].removesuffix("index.html") for k,v in entries.items() if k!=key}.issubset(targets),f"{p}: original thirteen menu routes")
            else:
                need(len(m.select(".atz-editorial-section"))>=4,f"{p}: sections")
                need(len(m.select('img[src*="/apel-dental-original-"]'))==1,f"{p}: one original source photo")
                need(len(m.select(".atz-treatment-question"))>=2,f"{p}: FAQ")
                need(len(m.select(".atz-dental-full-menu li a"))==13,f"{p}: full treatment menu")
                need(len(m.select(".atz-editorial-cta .button"))==1,f"{p}: CTA")
            need(not m.select("form"),f"{p}: unexpected form")
            for n in m.select("a[href],img[src],source[srcset]"):
                ref=n.get("href",n.get("src",n.get("srcset")))
                u=urlsplit(urljoin("https://preview.invalid"+route,ref))
                if u.netloc!="preview.invalid" or u.scheme!="https": continue
                need(u.path.startswith(PREFIX),f"{p}: escaped prefix {ref}")
                f=ROOT/unquote(u.path.removeprefix(PREFIX))
                if f.is_dir(): f=f/"index.html"
                need(f.is_file(),f"{p}: missing {ref}")
                if u.fragment and u.path==route: need(u.fragment in ids,f"{p}: broken anchor {ref}")
    for lang in LANGS:
        entries=SHARED[lang]
        need(len(entries)==9,f"{lang}: nine adapted topics")
        catalog=PREFIX+DATA[lang]["entries"]["d-tratamientos"]["path"].removesuffix("index.html")
        for key,e in entries.items():
            total+=1
            p=e["path"]
            route=PREFIX+p.removesuffix("index.html")
            doc=BeautifulSoup((ROOT/p).read_text(),"html.parser")
            m=doc.select_one("main")
            need(doc.html.get("lang")==lang and len(doc.select("h1"))==1,f"{p}: localized title")
            need(doc.select_one(".unit-header-d") is not None,f"{p}: Dental header")
            need(len(doc.select(".atz-dental-treatment-hero"))==1,f"{p}: Dental hero")
            need(doc.select_one('link[rel=canonical]')["href"]==e["canonical"],f"{p}: canonical")
            need({a["hreflang"]:a["href"] for a in doc.select("link[hreflang]")}=={a["lang"]:a["href"] for a in e["alternates"]},f"{p}: canonical hreflang")
            need({a["hreflang"]:a["href"] for a in doc.select(".locale a[hreflang]")}=={a["lang"]:a["href"] for a in e["locale"]},f"{p}: Dental locale switch")
            need("noindex" in doc.select_one('meta[name=robots]')["content"],f"{p}: preview noindex")
            ids=Counter(n["id"] for n in doc.select("[id]"))
            need(all(v==1 for v in ids.values()),f"{p}: duplicate IDs")
            need(len(m.select(".atz-dental-treatment-sidebar a[href]"))==10,f"{p}: nine related topics and return")
            need(catalog in [a["href"] for a in m.select("a[href]")],f"{p}: return to catalogue")
            book=doc.select_one(".header-book-cta")["href"]
            need(all(a["href"]==book for a in m.select(".atz-hero-content .button,.atz-editorial-cta .button")),f"{p}: Dental booking")
            for n in m.select("a[href],img[src],source[srcset]"):
                ref=n.get("href",n.get("src",n.get("srcset")))
                u=urlsplit(urljoin("https://preview.invalid"+route,ref))
                need(u.netloc=="preview.invalid" and u.path.startswith(PREFIX),f"{p}: unexpected link {ref}")
                if n.name=="a":
                    need(u.path.startswith(catalog) or u.path==book,f"{p}: escaped Dental treatments {ref}")
                f=ROOT/unquote(u.path.removeprefix(PREFIX))
                if f.is_dir(): f=f/"index.html"
                need(f.is_file(),f"{p}: missing {ref}")
    need(total==69,"69 Dental treatment pages")
    print(json.dumps({"routes":total,"historical_source_ids":original_blocks,"errors":errors},ensure_ascii=False,indent=2))
    return bool(errors)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
def browser(width):
    from playwright.sync_api import sync_playwright
    errors=[]; passed=0
    out=ROOT/"qa-dental-treatment-output"; out.mkdir(exist_ok=True)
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
                for lang in LANGS:
                    for key,e in {**DATA[lang]["entries"],**SHARED[lang]}.items():
                        p=e["path"]
                        try:
                            res=page.goto(origin+PREFIX+p.removesuffix("index.html"),wait_until="domcontentloaded",timeout=20000)
                            assert res and res.status==200,"HTTP"
                            hero=page.locator("main .atz-dental-treatment-hero")
                            hero.wait_for(state="visible",timeout=6000)
                            hero.locator("img").evaluate("(i)=>i.decode()")
                            assert hero.evaluate("""h=>{const v=h.querySelector(':scope > .atz-hero-visual'),i=v.querySelector('img'),r=e=>e.getBoundingClientRect(),a=r(h),b=r(v),c=r(i),near=(x,y)=>Math.abs(x-y)<=2;return near(a.width,document.documentElement.clientWidth)&&near(a.width,b.width)&&near(a.left,b.left)&&near(a.top,b.top)&&near(b.width,c.width)&&near(b.height,c.height)&&getComputedStyle(i).objectFit==='cover'&&i.naturalWidth>0&&(innerWidth<=680?b.height>0&&b.height<=a.height+2:near(a.height,b.height))}"""),"Hero geometry"
                            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+2"),"Horizontal overflow"
                            if key=="d-tratamientos":
                                assert page.locator(".atz-treatment-card>a").count()==7
                                assert page.locator(".atz-complementary-card").count()==3
                                assert page.locator(".atz-treatment-card-visual img,.atz-complementary-photo img").count()==10
                                # Legacy anchors must not consume the first grid track:
                                # all photo panels must precede their copy and occupy
                                # the intended width across all supported breakpoints.
                                cards=page.locator(".atz-dental-complementary .atz-complementary-card")
                                assert cards.count()==3,"Missing Dental supplementary cards"
                                for idx in range(3):
                                    item=cards.nth(idx)
                                    geometry=item.evaluate("""e=>{
                                        const box=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
                                        const a=e.querySelector('.atz-legacy-detail-anchor');
                                        return {anchor:getComputedStyle(a).position,card:box(e),
                                                photo:box(e.querySelector('.atz-complementary-photo')),
                                                copy:box(e.querySelector('.atz-complementary-copy'))};
                                    }""")
                                    c,f,t=geometry["card"],geometry["photo"],geometry["copy"]
                                    near=lambda a,b:abs(a-b)<=3
                                    assert geometry["anchor"]=="absolute",f"Card {idx}: legacy anchor alters layout"
                                    assert near(f["x"],c["x"]),f"Card {idx}: photograph not left-aligned"
                                    if width<=900 or idx<2:
                                        assert near(f["w"],c["w"]) and t["y"]>=f["bottom"]-3,f"Card {idx}: stacked photograph/text broken"
                                    else:
                                        assert f["right"]<=t["x"]+3 and t["w"]>0,f"Card {idx}: wide photo/text misaligned"
                                if width>900:
                                    first,second=(cards.nth(i).bounding_box() for i in (0,1))
                                    assert abs(first["y"]-second["y"])<=3 and abs(first["height"]-second["height"])<=3,"Uneven aesthetic cards"
                            elif key in SHARED[lang]:
                                assert page.locator(".unit-header-d").count()==1
                                assert page.locator(".atz-dental-treatment-sidebar a[href]").count()==10
                                faq=page.locator(".atz-treatment-question").first
                                if faq.count():
                                    faq.locator("summary").click()
                                    assert faq.evaluate("(d)=>d.open"),"Shared FAQ toggle"
                                    faq.locator("summary").click()
                            else:
                                faq=page.locator(".atz-treatment-question").first
                                faq.locator("summary").click()
                                assert faq.evaluate("(d)=>d.open"),"FAQ toggle"
                                faq.locator("summary").click()
                                menu=page.locator(".atz-dental-full-menu")
                                menu.locator("summary").click()
                                assert menu.evaluate("(d)=>d.open"),"Treatment directory toggle"
                                assert menu.locator("li a").count()==13
                                menu.locator("summary").click()
                            if key in ("d-tratamientos","d-implantes","d-infantil","d-blanqueamiento"):
                                page.screenshot(path=str(out/f"{width}-{lang}-{key}.png"),full_page=True,animations="disabled",timeout=15000)
                            passed+=1
                        except Exception as exc: errors.append(f"{p}: {exc}")
                br.close()
        finally: srv.shutdown(); srv.server_close()
    report={"width":width,"passed":passed,"expected":69,"errors":errors}
    (out/f"report-{width}.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps(report,ensure_ascii=False,indent=2))
    return bool(errors) or passed!=69
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--browser",type=int)
    args=parser.parse_args()
    raise SystemExit(browser(args.browser) if args.browser else check())
