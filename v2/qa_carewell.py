"""One review check for existing public APEL pages; no form submissions."""
import asyncio
import base64
import io
from PIL import Image
import collections
import html.parser
import http.server
import json
import pathlib
import subprocess
import threading
import urllib.parse
from functools import partial
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "qa-carewell-output"
OUT.mkdir(exist_ok=True)
PREFIX = "/apel-ortodoncia/"
BASE = "4412f2ef914ecafe08be6329e1466cb6f52e686a"
errors = []
warnings = []
pages = sorted(p.relative_to(ROOT).as_posix() for p in ROOT.rglob("index.html")
               if p.relative_to(ROOT).parts[0] in ("dental", "ortodoncia", "en", "de")
               or p == ROOT / "index.html")
route_counts = collections.Counter("en" if p.startswith("en/") else
                                   "de" if p.startswith("de/") else "es" for p in pages)
if route_counts != {"es":55,"en":55,"de":55}:
    errors.append(f"Route count mismatch: {route_counts}")

class Parse(html.parser.HTMLParser):
    def __init__(self, value):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.blocks = []
        self.refs = []
        self.alternates = []
        self.forms = []
        self.feed(value)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a: self.ids.add(a["id"])
        if "data-apel-block" in a: self.blocks.append(a["data-apel-block"])
        for attr in ("href","src"):
            if a.get(attr): self.refs.append(a[attr])
        if tag == "link" and a.get("rel") == "alternate":
            self.alternates.append(a.get("hreflang"))
        if tag == "form": self.forms.append(a)
    handle_startendtag = handle_starttag

def parse_at(path):
    return Parse((ROOT / path).read_text(encoding="utf-8"))

parsed = {p:parse_at(p) for p in pages}
link_count = 0
dental_aliases = {
    "dental/especialistas/andre-apel/index.html": "ortodoncia/doctores/andre-apel/index.html",
    "en/dental/specialists/andre-apel/index.html": "en/orthodontics/doctors/andre-apel/index.html",
    "de/dental/spezialisten/andre-apel/index.html": "de/kieferorthopaedie/aerzte/andre-apel/index.html",
}
catalog_groups = [
    ("ortodoncia/tratamientos/aparatos/", "ortodoncia/tratamientos/alineadores/index.html"),
    ("en/orthodontics/treatments/appliances/", "en/orthodontics/treatments/aligners/index.html"),
    ("de/kieferorthopaedie/behandlungen/apparaturen/", "de/kieferorthopaedie/behandlungen/aligner/index.html"),
]
editorial = json.loads((ROOT / "v2/clinical-editorial.json").read_text(encoding="utf-8"))
archive_trace = editorial["archiveTrace"]
if len(archive_trace)!=24 or editorial["status"]!="draft_pending_clinical_and_translation_approval":
    errors.append("Editorial archive/status mismatch")
for path, traces in archive_trace.items():
    historical = Parse(subprocess.check_output(["git","show",f"{editorial['historicalCommit']}:{path}"],text=True))
    if collections.Counter(traces)!=collections.Counter(historical.blocks):
        errors.append(f"Historical trace mismatch: {path}")
    if parsed[path].blocks:
        errors.append(f"Historical clinical text still in live detail: {path}")
concept = json.loads((ROOT / "v2/concept-editorial.json").read_text(encoding="utf-8"))
concept_trace = concept["archiveTrace"]
for path,traces in concept_trace.items():
    original = Parse(subprocess.check_output(["git","show",f"{concept['historicalCommit']}:{path}"],text=True))
    if collections.Counter(original.blocks)!=collections.Counter(traces) or parsed[path].blocks:
        errors.append(f"Concept archive trace mismatch: {path}")
start = json.loads((ROOT / "v2/starting-treatment-editorial.json").read_text(encoding="utf-8"))
start_trace = start["archiveTrace"]
for path,traces in start_trace.items():
    original = Parse(subprocess.check_output(["git","show",f"{start['historicalCommit']}:{path}"],text=True))
    if collections.Counter(original.blocks)!=collections.Counter(traces) or parsed[path].blocks:
        errors.append(f"Starting treatment source trace mismatch: {path}")
complementary = json.loads((ROOT / "v2/complementary-editorial.json").read_text(encoding="utf-8"))
complementary_trace = complementary["archiveTrace"]
for path,traces in complementary_trace.items():
    original = Parse(subprocess.check_output(["git","show",f"{complementary['historicalCommit']}:{path}"],text=True))
    if collections.Counter(original.blocks)!=collections.Counter(traces) or parsed[path].blocks:
        errors.append(f"Complementary archive trace mismatch: {path}")
six = json.loads((ROOT / "v2/six-editorial.json").read_text(encoding="utf-8"))
six_trace = six["archiveTrace"]
for path,traces in six_trace.items():
    original = Parse(subprocess.check_output(["git","show",f"{six['historicalCommit']}:{path}"],text=True))
    if collections.Counter(original.blocks)!=collections.Counter(traces) or parsed[path].blocks:
        errors.append(f"Six editorial archive trace mismatch: {path}")
staff = json.loads((ROOT / "v2/staff-editorial.json").read_text(encoding="utf-8"))
staff_trace = staff["archiveTrace"]
for path,traces in staff_trace.items():
    original = Parse(subprocess.check_output(["git","show",f"{staff['historicalCommit']}:{path}"],text=True))
    if collections.Counter(original.blocks)!=collections.Counter(traces) or parsed[path].blocks:
        errors.append(f"Staff archive trace mismatch: {path}")
restructured = set()
for catalog, aligner in catalog_groups:
    group = [p for p in pages if p.startswith(catalog) or p==aligner]
    restructured.update(group)
    prior = collections.Counter()
    for path in (catalog+"index.html",aligner):
        prior.update(Parse(subprocess.check_output(["git","show",f"{BASE}:{path}"],text=True)).blocks)
    actual=collections.Counter()
    for path in group:
        actual.update(parsed[path].blocks)
        actual.update(archive_trace.get(path, []))
    if actual!=prior: errors.append(f"Clinical source trace lost or duplicated: {catalog}")
    if len(group)!=9: errors.append(f"Incorrect catalog route group: {catalog}")

for path, doc in parsed.items():
    if path in restructured:
        old = doc
    else:
        old = Parse(subprocess.check_output(["git","show",f"{BASE}:{dental_aliases.get(path,path)}"],text=True))
        if collections.Counter(doc.blocks + concept_trace.get(path, []) + start_trace.get(path, []) + complementary_trace.get(path, []) + six_trace.get(path, []) + staff_trace.get(path, [])) != collections.Counter(old.blocks):
            errors.append(f"Content trace changed: {path}")
    if sorted(doc.alternates) != ["de","en","es"]:
        errors.append(f"Hreflang: {path}")
    for value in doc.refs:
        if path.startswith(("dental/","en/dental/","de/dental/")) and value.split("#")[0] in {PREFIX+p.removesuffix("index.html") for p in dental_aliases.values()}:
            errors.append(f"Dental profile link leaves its clinic: {path} -> {value}")
        if "apelortodoncia.blogspot.com" in value: errors.append(f"Obsolete blog link: {path}")
        if not (value.startswith(PREFIX) or value.startswith("#")): continue
        link_count += 1
        url = urllib.parse.urlsplit(value)
        target = urllib.parse.unquote(url.path[len(PREFIX):]) if url.path else path
        if not target or target.endswith("/"): target += "index.html"
        if not (ROOT / target).is_file():
            errors.append(f"Missing resource {path} -> {value}")
        elif url.fragment and target in parsed and urllib.parse.unquote(url.fragment) not in parsed[target].ids:
            issue = f"Missing fragment {path} -> {value}"
            (warnings if value in old.refs else errors).append(issue)
    for form in doc.forms:
        if form.get("method") != "dialog":
            errors.append(f"Unexpected active form: {path}")

approved_images = {
    "assets/media/apel-doctor-andre-retrato.webp": "b102226eb2e148c1e9157b25edd50a557dda4c9f",
    "assets/media/apel-doctora-veronica-retrato.webp": "0afd104099969ee3df6433b6cc67195d4e6ae7ff",
    "assets/media/apel-hero-doctores-apel.webp": "4bb2690a39e2ef870db6459284b876f2d3edb92e",
    "assets/media/apel-doctores-apel.webp": "5ce5dc753591504d84fa0a33a8c22d60860c32d2",
    "assets/media/apel-com-003-hero-apnea-sueno-ronquido-movil.webp": "c5214dc5c0d49ddd50f0add4d6eb920aee9cc605",
    "assets/media/apel-com-003-apnea-sueno-ronquido.webp": "2885b94eaef32b3de94a5464d573db6351da0157",
    "assets/media/apel-com-002-hero-piercings-dentales-movil.webp": "f9b3d47045c70c3754e9eba1d3d0869f931f3218",
    "assets/media/apel-com-002-piercings-dentales.webp": "46759a026766cc7c74f4887cd96b8971428e5e9a",
    "assets/media/apel-com-001-hero-blanqueamiento-dental-movil.webp": "393b0d47c55ac725d4e9e0e60e8adbcc7fbd8b8b",
    "assets/media/apel-com-001-hero-blanqueamiento-dental.webp": "413ef8768fff2f23733f329bc7f83b2693200ea0",
    "assets/media/apel-com-001-blanqueamiento-dental.webp": "162de75b89616c3a10cbfed4ebffe6fb145ee321",
    "assets/media/apel-complementario-blanqueamiento.webp": "b358d015daaffa60b2cb757bf5e77757d0be14ad",
    "assets/media/apel-ort-006-hero-brackets-esteticos-ceramicos-movil-centrado.webp": "069b59382c939858d77ec0affb21790a21cdace4",
    "assets/media/apel-ort-006-hero-brackets-esteticos-ceramicos.webp": "ce5af5ccc23f819f36d831ffd9b7120a11e93c48",
    "assets/media/apel-ort-006-brackets-esteticos-ceramicos.webp": "1d800a2924c1833c3171d09a75642fd76dc2e39d",
    "assets/media/apel-ort-007-hero-brackets-linguales-movil.webp": "f0b81040ddf827d0f8d04961c8200f14fe68708e",
    "assets/media/apel-ort-007-hero-brackets-linguales.webp": "5397925eff8994afb5fbad90b50a29c2c50cf9a6",
    "assets/media/apel-ort-007-brackets-linguales.webp": "6c9d85c5bb94c17e3664dabadb044c4d8bb2612e",
    "assets/media/apel-ort-008-hero-alineadores-transparentes-movil.webp": "3fe82895e4912903c7c0d61ba226551e77f5caa8",
    "assets/media/apel-ort-008-hero-alineadores-transparentes.webp": "fb8711970f962eb8e655d600851bc0e44ddb6832",
    "assets/media/apel-ort-008-alineadores-transparentes.webp": "18875a247ec623b0a71a8534fa10c6619573655c",
    "assets/media/apel-ort-004-hero-brackets-convencionales-metalicos-movil.webp": "3bfb6b88812053f01b12417110592ae4830cde1f",
    "assets/media/apel-ort-004-hero-brackets-convencionales-metalicos.webp": "b80ed7ac1b193de5b1765b1478f66dc376914702",
    "assets/media/apel-ort-004-brackets-convencionales-metalicos.webp": "6ed4637280e340a34ccd8343176e79c048ad1cad",
    "assets/media/apel-ort-005-hero-brackets-autoligables-movil.webp": "9f7420f442498c08fe05693bcd9f1f86b3b4371d",
    "assets/media/apel-ort-005-hero-brackets-autoligables.webp": "bc4ad2aaf1da540da033fc2f115ed1a3151f4e6d",
    "assets/media/apel-ort-005-brackets-autoligables-metalicos.webp": "e5b890445f0ebdbd782278aaa911545141d9d370",
    "assets/media/apel-ort-003-hero-aparatos-rompehabitos-movil.webp": "53a32167f066921ac5544f9d333ac019aea21b9c",
    "assets/media/apel-ort-003-hero-aparatos-rompehabitos.webp": "794c49ac65b1035637ad61be26d6ca0d6c31da06",
    "assets/media/apel-ort-003-aparatos-rompehabitos.webp": "aa8f7db810e7d8e6d18f93ab32c6b2aa753b5dcb",
    "assets/media/apel-ort-002-hero-aparatologia-funcional-movil.webp": "f315eb917b87e093d640d94e573ab38b717d1b45",
    "assets/media/apel-ort-002-aparatologia-funcional-hero.webp": "33b0ae5d6b9fe3de2919bbe943aab08e8e0c9234",
    "assets/media/apel-ort-002-aparatologia-funcional.webp": "c8f64b4de6727b2e47a002c0c78f7e491bb59101",
    "assets/media/apel-ort-001-hero-aparatologia-removible-movil-bases.webp": "a9dfa893f7cc1c8027fd6c716819cb056cfc4ce5",
    "assets/media/apel-hero-tipos-aparatos-desktop.webp": "009f70dbb174eb332c45ef4cc4701eb17d40a329",
    "assets/media/apel-hero-tipos-aparatos-movil.webp": "420e70c4f29fd2a81f500d2c4204dcb48458ee16",
    "assets/media/apel-ort-001-hero-aparatologia-removible.webp": "f7045fa9bc8763c567908cc9dc7c3c4eb8ed5490",
    "assets/media/apel-ort-001-aparatologia-removible.webp": "4e507dfb4ff69875c9e9ffdfe6846ba38ac0fba2",
    "assets/media/apel-hero-dr-apel-consulta-ortodoncia.webp": "8666b122f61fa3e690bc0d4381381f8616eacd18",
    "assets/media/tratamiento-ortodoncia-apel-hero.webp": "b249b0eb592202c86a63da6d6484dad6495b1dae",
    "assets/media/apel-010-ortodoncia-planificacion-digital-mordida.webp": "e82d6921632919ee78daf869da61ebc3249915bb",
}
for directory in ("assets/library/page-transitions", "assets/media"):
    diff = subprocess.check_output(["git","diff","--name-status",BASE,"--",directory],text=True).strip()
    for line in diff.splitlines():
        status, _, name = line.partition("\t")
        if status!="A" or name not in approved_images:
            errors.append(f"Original assets changed: {line}")
for name, sha in approved_images.items():
    if not (ROOT/name).is_file() or subprocess.check_output(["git","hash-object",name],text=True).strip()!=sha:
        errors.append(f"Approved photo missing or changed: {name}")

class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = urllib.parse.urlsplit(path).path
        if p.startswith(PREFIX):
            path = "/" + p[len(PREFIX):]
        return super().translate_path(path)
    def log_message(self, *args): pass

server = http.server.ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
ORIGIN = f"http://127.0.0.1:{server.server_port}"
URL = ORIGIN + PREFIX
samples = {"index.html","dental/index.html","ortodoncia/index.html","en/dental/index.html",
           "de/kieferorthopaedie/index.html","dental/tratamientos/index.html",
           "dental/tratamientos/implantes/index.html","dental/especialistas/index.html",
           "dental/especialistas/veronica-de-apel/index.html","dental/citas/index.html",
           "ortodoncia/pacientes/preguntas-frecuentes/index.html","ortodoncia/pacientes/sos/index.html",
           "ortodoncia/pacientes/ligas-de-colores/index.html","ortodoncia/clinica/galeria/index.html",
           "ortodoncia/contacto/index.html"}

async def run():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        for width,height in [(1440,900),(390,844)]:
            context = await browser.new_context(viewport={"width":width,"height":height},reduced_motion="reduce")
            await context.route("**/*",lambda route: route.continue_() if route.request.url.startswith(ORIGIN) else route.abort())
            page = await context.new_page()
            hero_heights = []
            browser_errors = []
            page.on("pageerror",lambda exc: browser_errors.append(str(exc)))
            for path in pages:
                try:
                    browser_errors.clear()
                    response = await page.goto(URL+path.removesuffix("index.html"),wait_until="load",timeout=20000)
                    if not response or response.status != 200: errors.append(f"{width} HTTP {path}")
                    await page.evaluate("document.fonts.ready")
                    await page.locator("main").wait_for(state="visible")
                    result = await page.evaluate("""() => ({
                      width: document.documentElement.scrollWidth,
                      viewport: innerWidth,
                      imageErrors: [...document.images].filter(i => i.hasAttribute('src') && i.getAttribute('src') && i.complete && !i.naturalWidth).map(i => i.src),
                      font: getComputedStyle(document.body).fontFamily,
                      heroHeight: document.querySelector(".atz-clinic-hero")?.getBoundingClientRect().height || 0,
                      heroImageFit: document.querySelector(".atz-hero--home .atz-hero-visual img") ? (()=>{const h=document.querySelector(".atz-hero--home"),v=h.querySelector(".atz-hero-visual"),i=v.querySelector("img");return {height:h.getBoundingClientRect().height,visual:v.getBoundingClientRect().height,image:i.getBoundingClientRect().height,fit:getComputedStyle(i).objectFit}})() : null,
                      headerQA: (()=>{const h=document.querySelector(".unit-header");if(!h)return null;const logo=h.querySelector(".header-logo"),nav=h.querySelector(".primary-navigation"),cta=h.querySelector(".header-book-cta"),contact=nav.querySelector(".header-contact-link");return {homeLinks:[...nav.querySelectorAll(":scope > ul > li > a")].filter(a=>a.pathname===logo.pathname).length,home:logo.pathname,cta:cta?.pathname,ctaLabel:cta?.querySelector('.atz-cta-label')?.textContent,contact:contact?.pathname,contactLabel:contact?.textContent,ctaOutside:!!cta&&!nav.contains(cta),ctaVisible:!!cta&&cta.getBoundingClientRect().width>0,ctaWeight:cta?Number(getComputedStyle(cta).fontWeight):0,contactBg:contact?getComputedStyle(contact).backgroundColor:null,contactCurrent:contact?.getAttribute("aria-current")||null}})(),
                      contextQA: [...document.querySelectorAll("main .toc")].map(n=>({enhanced:n.classList.contains("atz-context-index"),links:[...n.querySelectorAll("a[href^='#']")].map(a=>({target:!!document.getElementById(decodeURIComponent(a.hash.slice(1))),underline:getComputedStyle(a).textDecorationLine,listStyle:getComputedStyle(a.closest("li")).listStyleType})),active:n.querySelectorAll("[aria-current='location']").length,hidden:n.querySelector("ul").hidden,expanded:n.querySelector("button")?.getAttribute("aria-expanded")})),
                      atzHeroes: document.querySelectorAll("main .atz-clinic-hero").length,
                      atzPortal: document.querySelectorAll(".atz-portal-panel").length,
                      heroImages: [...document.querySelectorAll(".atz-hero-visual img,.atz-portal-panel .portal-photo img")].map(i=>[i.complete,i.naturalWidth]),
                      heroTitles: [...document.querySelectorAll(".atz-clinic-hero h1")].map(e=>[getComputedStyle(e).color,Number(getComputedStyle(e).fontWeight)]),
                      heroGradient: [...document.querySelectorAll(".atz-clinic-hero,.atz-portal-panel")].every(e=>getComputedStyle(e,"::after").backgroundImage.includes("linear-gradient")),
                      genericHero: document.querySelectorAll("main > .cw-page-hero,main > .treatment-cover,main > .profile-cover,main > .patient-hero").length,
                      heavyType: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6,strong,b,.button,.primary-navigation a,.primary-navigation summary,.cw-info-text small,.cw-service-link .cw-more")].filter(e => Number(getComputedStyle(e).fontWeight)>600).map(e => e.tagName+":"+e.className+":"+getComputedStyle(e).fontWeight),
                      heroWeights: [...document.querySelectorAll(".cw-home-hero h1,.cw-info-text strong,.cw-service-link strong")].map(e=>[e.matches("h1")?500:600,Number(getComputedStyle(e).fontWeight)]),
                      missingSplit: [...document.querySelectorAll('a[href]')].filter(a => a.origin === location.origin && a.pathname.startsWith('/apel-ortodoncia/') && a.pathname.endsWith('/') && a.pathname !== location.pathname && !a.hasAttribute('data-atz-link')).length,
                      links: [...document.querySelectorAll('a[href]')].filter(a=>a.origin===location.origin && a.pathname.startsWith('/apel-ortodoncia/') && a.pathname.endsWith('/')).map(a=>a.pathname),
                      transitionColor: getComputedStyle(document.documentElement).getPropertyValue('--atz-transition-color').trim(),
                      blogLinks: document.querySelectorAll('a[href*="apelortodoncia.blogspot.com"]').length,
                      enabledFields: [...document.querySelectorAll('.carewell-form-preview input,.carewell-form-preview textarea,.carewell-form-preview button')].filter(x=>!x.matches(':disabled')).length
                    })""")
                    if result["width"] > result["viewport"] + 2: errors.append(f"{width} horizontal overflow {path}: {result['width']}")
                    if result["imageErrors"]: errors.append(f"{width} broken images {path}: {result['imageErrors']}")
                    if "Raleway" not in result["font"]: errors.append(f"{width} incorrect font {path}")
                    if path in ("index.html","en/index.html","de/index.html"):
                        if result["atzPortal"] != 2 or result["atzHeroes"]: errors.append(f"{width} incorrect portal composition {path}")
                    else:
                        if result["atzHeroes"] != 1 or result["genericHero"]: errors.append(f"{width} missing ATREZZO hero or legacy cover {path}")
                        if result["heroTitles"] != [[("rgb(51, 51, 51)" if width<=680 else "rgb(255, 255, 255)"),500]]: errors.append(f"{width} hero title styling {path}: {result['heroTitles']}")
                    if not result["heroGradient"]: errors.append(f"{width} missing hero gradient {path}")
                    if width<=680:
                        mobile_hero=page.locator(".atz-clinic-hero,.atz-portal-panel")
                        for hero in await mobile_hero.all():
                            if not await hero.evaluate("""(e)=>{const v=e.querySelector(".atz-hero-visual,.portal-photo"),c=e.querySelector(".atz-hero-copy,.portal-identity");if(!v||!c)return false;const r=v.getBoundingClientRect(),t=c.getBoundingClientRect(),h=e.getBoundingClientRect(),style=getComputedStyle(e);const title=c.querySelector("h1,.portal-title");return style.backgroundColor==="rgb(255, 255, 255)" && style.minHeight==="0px" && getComputedStyle(e,"::after").backgroundImage.includes("rgb(255, 255, 255)") && (e.matches(".atz-portal-panel")||Math.abs(t.top-r.bottom)<=60) && t.bottom<=h.bottom+2 && title&&getComputedStyle(title).color!=="rgb(255, 255, 255)"}"""):
                                errors.append(f"{width} mobile white hero composition {path}")
                    if not result["heroImages"] or any(not complete or not natural for complete,natural in result["heroImages"]):
                        try:
                            for photo in await page.locator(".atz-hero-visual img,.atz-portal-panel .portal-photo img").all(): await photo.evaluate("(i)=>i.decode()")
                        except Exception: errors.append(f"{width} hero photo failed {path}")
                    if result["heroHeight"]: hero_heights.append((path, result["heroHeight"]))
                    if result["heroImageFit"]:
                        fit=result["heroImageFit"]
                        if fit["fit"]!="cover" or abs(fit["visual"]-fit["image"])>2 or (width>680 and abs(fit["height"]-fit["visual"])>2): errors.append(f"{width} home image does not fill hero {path}: {fit}")
                    if result["headerQA"]:
                        h=result["headerQA"]
                        lang="en" if path.startswith("en/") else "de" if path.startswith("de/") else "es"
                        dental=path.startswith(("dental/","en/dental/","de/dental/"))
                        locale="" if lang=="es" else lang+"/"
                        home=PREFIX+locale+("dental/" if dental else {"es":"ortodoncia/","en":"orthodontics/","de":"kieferorthopaedie/"}[lang])
                        contact=home+{"es":"contacto/","en":"contact/","de":"kontakt/"}[lang]
                        booking=home+{"es":"citas/","en":"appointments/","de":"termine/"}[lang] if dental else contact
                        if h["homeLinks"] or h["home"]!=home or h["cta"]!=booking or h["contact"]!=contact or not h["ctaOutside"] or not h["ctaVisible"] or h["ctaWeight"]!=500:
                            errors.append(f"{width} header structure {path}: {h}")
                        if h["ctaLabel"]!={"es":"Reserva tu cita","en":"Book an appointment","de":"Termin vereinbaren"}[lang] or h["contactLabel"]!={"es":"Contacto","en":"Contact","de":"Kontakt"}[lang]:
                            errors.append(f"{width} header labels {path}: {h}")
                        if width>680 and not h["contactCurrent"] and h["contactBg"]!="rgba(0, 0, 0, 0)":
                            errors.append(f"{width} contact retains CTA background {path}: {h}")
                    for index in result["contextQA"]:
                        if not index["enhanced"] or index["active"]!=1 or index["hidden"]!=(width<=760) or index["expanded"]!=("false" if width<=760 else "true") or any(not l["target"] or l["underline"]!="none" or l["listStyle"]!="none" for l in index["links"]):
                            errors.append(f"{width} contextual index {path}: {index}")
                    if path in archive_trace:
                        editorial_page=page.locator(".atz-editorial-treatment")
                        if await editorial_page.count()!=1 or await editorial_page.locator("[data-editorial-section]").count()!=6 or await editorial_page.locator(".atz-treatment-question").count()!=2:
                            errors.append(f"{width} editorial content incomplete {path}")
                        if await page.locator(".atz-historical-source,.atz-clinical-reference,.atz-treatment-figure figcaption").count():
                            errors.append(f"{width} internal documentation exposed {path}")
                        if await editorial_page.get_attribute("data-editorial-status")!="pending-clinical-review":
                            errors.append(f"{width} missing clinical review status {path}")
                        if await page.locator('meta[name=robots]').get_attribute("content")!="noindex,nofollow":
                            errors.append(f"{width} review noindex missing {path}")
                    if await page.locator(".carewell-breadcrumb").count():
                        errors.append(f"{width} breadcrumb still present {path}")
                    if path in ["ortodoncia/tratamientos/aparatos/index.html","en/orthodontics/treatments/appliances/index.html","de/kieferorthopaedie/behandlungen/apparaturen/index.html"] or path in ["ortodoncia/tratamientos/aparatos/aparatologia-removible/index.html","en/orthodontics/treatments/appliances/removable-appliances/index.html","de/kieferorthopaedie/behandlungen/apparaturen/herausnehmbare-apparaturen/index.html"]:
                        is_catalog=path in ["ortodoncia/tratamientos/aparatos/index.html","en/orthodontics/treatments/appliances/index.html","de/kieferorthopaedie/behandlungen/apparaturen/index.html"]
                        visual=page.locator(".atz-appliance-catalog-visual" if is_catalog else ".atz-removable-visual")
                        if await visual.count()!=1 or await visual.locator("picture source").count()!=1:
                            errors.append(f"{width} missing responsive appliance hero {path}")
                        else:
                            photo=visual.locator("img")
                            await photo.evaluate("(i)=>i.decode()")
                            expected=("apel-hero-tipos-aparatos-movil.webp" if width<=680 else "apel-hero-tipos-aparatos-desktop.webp") if is_catalog else ("apel-ort-001-hero-aparatologia-removible-movil-bases.webp" if width<=680 else "apel-ort-001-hero-aparatologia-removible.webp")
                            if not (await photo.evaluate("(i)=>i.currentSrc")).endswith(expected):
                                errors.append(f"{width} wrong responsive appliance image {path}")
                        if not is_catalog and await page.locator(".atz-treatment-figure img[src$='apel-ort-001-aparatologia-removible.webp']").count()!=1:
                            errors.append(f"{width} missing removable detail image {path}")
                    if path in ["ortodoncia/tratamientos/aparatos/aparatologia-funcional/index.html","en/orthodontics/treatments/appliances/functional-appliances/index.html","de/kieferorthopaedie/behandlungen/apparaturen/funktionsapparaturen/index.html"]:
                        visual=page.locator(".atz-functional-visual")
                        if await visual.count()!=1 or await visual.locator("picture source").count()!=1:
                            errors.append(f"{width} missing functional responsive hero {path}")
                        else:
                            photo=visual.locator("img")
                            await photo.evaluate("(i)=>i.decode()")
                            expected="apel-ort-002-hero-aparatologia-funcional-movil.webp" if width<=680 else "apel-ort-002-aparatologia-funcional-hero.webp"
                            if not (await photo.evaluate("(i)=>i.currentSrc")).endswith(expected):
                                errors.append(f"{width} wrong functional responsive photo {path}")
                        if await page.locator(".atz-treatment-figure img[src$='apel-ort-002-aparatologia-funcional.webp']").count()!=1:
                            errors.append(f"{width} missing functional detail photo {path}")
                    if path in ["ortodoncia/tratamientos/aparatos/aparatos-rompehabitos/index.html","en/orthodontics/treatments/appliances/habit-breaking-appliances/index.html","de/kieferorthopaedie/behandlungen/apparaturen/gewohnheitsentwoehnung/index.html"]:
                        visual=page.locator(".atz-habit-visual")
                        if await visual.count()!=1 or await visual.locator("picture source").count()!=1:
                            errors.append(f"{width} missing habit responsive hero {path}")
                        else:
                            photo=visual.locator("img")
                            await photo.evaluate("(i)=>i.decode()")
                            expected="apel-ort-003-hero-aparatos-rompehabitos-movil.webp" if width<=680 else "apel-ort-003-hero-aparatos-rompehabitos.webp"
                            if not (await photo.evaluate("(i)=>i.currentSrc")).endswith(expected):
                                errors.append(f"{width} wrong habit responsive photo {path}")
                        if await page.locator(".atz-treatment-figure img[src$='apel-ort-003-aparatos-rompehabitos.webp']").count()!=1:
                            errors.append(f"{width} missing habit detail photo {path}")
                    if path in ["ortodoncia/tratamientos/aparatos/brackets-convencionales/index.html","en/orthodontics/treatments/appliances/conventional-braces/index.html","de/kieferorthopaedie/behandlungen/apparaturen/konventionelle-brackets/index.html"] or path in ["ortodoncia/tratamientos/aparatos/brackets-autoligables/index.html","en/orthodontics/treatments/appliances/self-ligating-braces/index.html","de/kieferorthopaedie/behandlungen/apparaturen/selbstligierende-brackets/index.html"]:
                        conventional=path in ["ortodoncia/tratamientos/aparatos/brackets-convencionales/index.html","en/orthodontics/treatments/appliances/conventional-braces/index.html","de/kieferorthopaedie/behandlungen/apparaturen/konventionelle-brackets/index.html"]
                        visual=page.locator(".atz-conventional-visual" if conventional else ".atz-self-ligating-visual")
                        stem="apel-ort-004-hero-brackets-convencionales-metalicos" if conventional else "apel-ort-005-hero-brackets-autoligables"
                        detail="apel-ort-004-brackets-convencionales-metalicos.webp" if conventional else "apel-ort-005-brackets-autoligables-metalicos.webp"
                        if await visual.count()!=1 or await visual.locator("picture source").count()!=1:
                            errors.append(f"{width} missing metal braces responsive hero {path}")
                        else:
                            photo=visual.locator("img")
                            await photo.evaluate("(i)=>i.decode()")
                            expected=stem+("-movil.webp" if width<=680 else ".webp")
                            if not (await photo.evaluate("(i)=>i.currentSrc")).endswith(expected):
                                errors.append(f"{width} wrong metal braces responsive photo {path}")
                        if await page.locator(".atz-treatment-figure img[src$='"+detail+"']").count()!=1:
                            errors.append(f"{width} missing metal braces detail photo {path}")
                    remaining_media={"ortodoncia/tratamientos/aparatos/brackets-esteticos/index.html":["atz-aesthetic-visual","apel-ort-006-hero-brackets-esteticos-ceramicos.webp","apel-ort-006-hero-brackets-esteticos-ceramicos-movil-centrado.webp","apel-ort-006-brackets-esteticos-ceramicos.webp"],"en/orthodontics/treatments/appliances/aesthetic-braces/index.html":["atz-aesthetic-visual","apel-ort-006-hero-brackets-esteticos-ceramicos.webp","apel-ort-006-hero-brackets-esteticos-ceramicos-movil-centrado.webp","apel-ort-006-brackets-esteticos-ceramicos.webp"],"de/kieferorthopaedie/behandlungen/apparaturen/aesthetische-brackets/index.html":["atz-aesthetic-visual","apel-ort-006-hero-brackets-esteticos-ceramicos.webp","apel-ort-006-hero-brackets-esteticos-ceramicos-movil-centrado.webp","apel-ort-006-brackets-esteticos-ceramicos.webp"],"ortodoncia/tratamientos/aparatos/brackets-linguales/index.html":["atz-lingual-visual","apel-ort-007-hero-brackets-linguales.webp","apel-ort-007-hero-brackets-linguales-movil.webp","apel-ort-007-brackets-linguales.webp"],"en/orthodontics/treatments/appliances/lingual-braces/index.html":["atz-lingual-visual","apel-ort-007-hero-brackets-linguales.webp","apel-ort-007-hero-brackets-linguales-movil.webp","apel-ort-007-brackets-linguales.webp"],"de/kieferorthopaedie/behandlungen/apparaturen/linguale-brackets/index.html":["atz-lingual-visual","apel-ort-007-hero-brackets-linguales.webp","apel-ort-007-hero-brackets-linguales-movil.webp","apel-ort-007-brackets-linguales.webp"],"ortodoncia/tratamientos/alineadores/index.html":["atz-aligner-visual","apel-ort-008-hero-alineadores-transparentes.webp","apel-ort-008-hero-alineadores-transparentes-movil.webp","apel-ort-008-alineadores-transparentes.webp"],"en/orthodontics/treatments/aligners/index.html":["atz-aligner-visual","apel-ort-008-hero-alineadores-transparentes.webp","apel-ort-008-hero-alineadores-transparentes-movil.webp","apel-ort-008-alineadores-transparentes.webp"],"de/kieferorthopaedie/behandlungen/aligner/index.html":["atz-aligner-visual","apel-ort-008-hero-alineadores-transparentes.webp","apel-ort-008-hero-alineadores-transparentes-movil.webp","apel-ort-008-alineadores-transparentes.webp"]}
                    if path in remaining_media:
                        cls,desktop,mobile,detail=remaining_media[path]
                        visual=page.locator("."+cls)
                        if await visual.count()!=1 or await visual.locator("picture source").count()!=1:
                            errors.append(f"{width} missing remaining treatment hero {path}")
                        else:
                            photo=visual.locator("img")
                            await photo.evaluate("(i)=>i.decode()")
                            if not (await photo.evaluate("(i)=>i.currentSrc")).endswith(mobile if width<=680 else desktop):
                                errors.append(f"{width} wrong remaining treatment responsive image {path}")
                        if await page.locator(".atz-treatment-figure img[src$='"+detail+"']").count()!=1:
                            errors.append(f"{width} missing remaining treatment detail {path}")
                    if path in six_trace:
                        six_body=page.locator(".atz-six")
                        if await six_body.count()!=1 or await six_body.locator(".atz-six-intro").count()!=1 or await six_body.locator(".atz-six-cta .button").count()!=1:
                            errors.append(f"{width} missing six-page editorial layout {path}")
                        else:
                            key=await six_body.get_attribute("data-six-page")
                            expected={"interdisciplinary":4,"doctors":3,"sos":7,"features":6,"philosophy":5,"facilities":8}[key]
                            if await six_body.locator(".atz-six-item").count()!=expected:
                                errors.append(f"{width} incomplete editorial content {path}")
                            if key=="interdisciplinary":
                                if await six_body.locator(".atz-inter-family").count()!=3 or await six_body.locator(".atz-inter-family li").count()!=8 or await six_body.locator(".atz-inter-special li").count()!=5:
                                    errors.append(f"{width} incomplete interdisciplinary editorial grouping {path}")
                                if await six_body.locator(".atz-six-related").count()!=0 or await six_body.locator(".atz-inter-team .atz-six-access").count()!=1:
                                    errors.append(f"{width} redundant interdisciplinary navigation {path}")
                            if await six_body.locator(".atz-six-urgent").count()!=(1 if key=="sos" else 0):
                                errors.append(f"{width} SOS urgency information {path}")
                            if key=="sos":
                                selectors=six_body.locator(".atz-sos-select")
                                panels=six_body.locator(".atz-sos-panel")
                                if await selectors.count()!=6 or await panels.count()!=6 or await six_body.locator(".atz-six-jumps,.atz-six-related").count()!=0:
                                    errors.append(f"{width} SOS selector inventory {path}")
                                else:
                                    for j in range(6):
                                        await selectors.nth(j).click()
                                        if await panels.nth(j).is_visible() is False or await six_body.locator(".atz-sos-panel:visible").count()!=1 or await selectors.nth(j).get_attribute("aria-expanded")!="true":
                                            errors.append(f"{width} SOS active panel {j} {path}")
                                        b=await selectors.nth(j).bounding_box()
                                        p=await panels.nth(j).bounding_box()
                                        if b is None or p is None or (width<=900 and (p["y"]<b["y"]+b["height"]-1 or p["y"]-b["y"]-b["height"]>24)) or (width>900 and p["x"]<b["x"]+b["width"]-1):
                                            errors.append(f"{width} SOS responsive panel placement {j} {path}")
                                    await selectors.first.click()
                                if not await six_body.locator(".atz-six-urgent").is_visible():
                                    errors.append(f"{width} urgent warning hidden {path}")
                            if key=="doctors" and await six_body.locator(".atz-six-group-0 .atz-six-access").count()!=2:
                                errors.append(f"{width} doctor profile links {path}")
                            hero_img=page.locator(".atz-clinic-hero .atz-hero-visual img")
                            await hero_img.evaluate("(i)=>i.decode()")
                            expected_photo=await six_body.get_attribute("data-six-mobile") if width<=680 else None
                            expected_photo=expected_photo or await six_body.get_attribute("data-six-hero")
                            if not (await hero_img.evaluate("(i)=>i.currentSrc")).endswith(expected_photo):
                                errors.append(f"{width} wrong six-page hero image {path}")
                            expected_photos={"interdisciplinary":1,"doctors":2,"sos":4,"features":2,"philosophy":2,"facilities":3}[key]
                            if await six_body.locator(".atz-six-photo img").count()!=expected_photos:
                                errors.append(f"{width} incorrect editorial photo count {path}")
                            if await six_body.locator(".atz-six-accent").evaluate("(e)=>getComputedStyle(e).color")!="rgb(192, 215, 43)":
                                errors.append(f"{width} incorrect APEL accent {path}")
                            if key=="philosophy":
                                if await six_body.locator(".atz-phil-values .atz-phil-photo").count()!=2 or await six_body.locator(".atz-phil-pair .atz-phil-value").count()!=2 or await six_body.locator(".atz-phil-passion").count()!=1 or await six_body.locator(".atz-phil-related a").count()!=2 or await six_body.locator(".atz-six-related").count()!=0:
                                    errors.append(f"{width} incorrect philosophy editorial grouping {path}")
                                for selector in (".atz-phil-ambient",".atz-phil-trust"):
                                    article=six_body.locator(selector)
                                    photo_box=await article.locator(".atz-six-photo").bounding_box()
                                    copy_box=await article.locator(".atz-six-copy").bounding_box()
                                    if photo_box is None or copy_box is None:
                                        errors.append(f"{width} missing philosophy photo or copy {path}")
                                    elif abs(photo_box["width"]/photo_box["height"]-4/3)>.035 or (width<=680 and copy_box["y"]<photo_box["y"]+photo_box["height"]-1):
                                        errors.append(f"{width} philosophy photo layout {path}")
                                    elif width>680 and ((selector==".atz-phil-ambient" and copy_box["x"]<photo_box["x"]+photo_box["width"]-1) or (selector==".atz-phil-trust" and photo_box["x"]<copy_box["x"]+copy_box["width"]-1)):
                                        errors.append(f"{width} philosophy desktop alignment {path}")
                            if key=="features":
                                if await six_body.locator(".atz-feature-photos .atz-feature-photo-card").count()!=2 or await six_body.locator(".atz-feature-care-grid .atz-feature-detail").count()!=4 or await six_body.locator(".atz-feature-related a").count()!=2 or await six_body.locator(".atz-six-related").count()!=0:
                                    errors.append(f"{width} incorrect features editorial grouping {path}")
                                feature_boxes=[await p.bounding_box() for p in await six_body.locator(".atz-feature-photos .atz-six-photo").all()]
                                if len(feature_boxes)!=2 or any(b is None for b in feature_boxes):
                                    errors.append(f"{width} missing features photo boxes {path}")
                                elif any(abs(b["width"]/b["height"]-1.6)>.035 for b in feature_boxes) or abs(feature_boxes[0]["width"]-feature_boxes[1]["width"])>2:
                                    errors.append(f"{width} nonuniform features photo proportions {path}")
                            if key=="facilities":
                                if await six_body.locator(".atz-fac-clinical .atz-fac-resource").count()!=3 or await six_body.locator(".atz-fac-comfort-grid .atz-fac-resource").count()!=2 or await six_body.locator(".atz-fac-related a").count()!=2 or await six_body.locator(".atz-six-related").count()!=0:
                                    errors.append(f"{width} incorrect facilities resource grouping {path}")
                                photos=six_body.locator(".atz-six-group-0 .atz-six-photo")
                                boxes=[await photo.bounding_box() for photo in await photos.all()]
                                if len(boxes)!=3 or any(b is None for b in boxes):
                                    errors.append(f"{width} missing facilities photo boxes {path}")
                                else:
                                    if max(b["x"] for b in boxes)-min(b["x"] for b in boxes)>2 or max(b["width"] for b in boxes)-min(b["width"] for b in boxes)>2 or any(abs(b["width"]/b["height"]-1.6)>.035 for b in boxes):
                                        errors.append(f"{width} nonuniform facilities gallery {path}")
                                    if any(boxes[j]["y"]+boxes[j]["height"]>boxes[j+1]["y"] for j in range(len(boxes)-1)):
                                        errors.append(f"{width} overlapping facilities rows {path}")
                                    copy_boxes=[await c.bounding_box() for c in await six_body.locator(".atz-six-group-0 .atz-six-copy").all()]
                                    if any(c is None for c in copy_boxes) or (width>680 and any(c["x"]<b["x"]+b["width"] for b,c in zip(boxes,copy_boxes))) or (width<=680 and any(c["y"]<b["y"]+b["height"] for b,c in zip(boxes,copy_boxes))):
                                        errors.append(f"{width} facilities copy alignment {path}")
                            for photo in await six_body.locator(".atz-six-photo img").all():
                                await photo.evaluate("(i)=>i.decode()")
                        if await page.locator("meta[name=robots]").get_attribute("content")!="noindex,nofollow":
                            errors.append(f"{width} six-page preview protection missing {path}")
                    if path in complementary_trace:
                        comp=page.locator(".atz-complementary")
                        if await comp.locator(".atz-complementary-group").count()!=3 or await comp.locator(".atz-complementary-card").count()!=5 or await comp.locator(".atz-complementary-access").count()!=5:
                            errors.append(f"{width} incomplete complementary page {path}")
                        if await comp.locator(".care-columns,.catalog-source").count():
                            errors.append(f"{width} redundant complementary directory {path}")
                        comp_photos=comp.locator(".atz-complementary-photo img")
                        if await comp_photos.count()!=3:
                            errors.append(f"{width} missing complementary treatment photographs {path}")
                        else:
                            for photo in await comp_photos.all():
                                await photo.scroll_into_view_if_needed()
                                await photo.evaluate("(i)=>i.decode()")
                                if not await photo.evaluate("""(i)=>{const s=i.parentElement.querySelector("source");return i.naturalWidth>0 && getComputedStyle(i).objectFit==="cover" && !!s && i.currentSrc.endsWith(innerWidth>=901?s.getAttribute("srcset"):i.getAttribute("src"))}"""):
                                    errors.append(f"{width} wrong complementary card image {path}")
                        comp_hero=page.locator(".atz-complementary-visual img")
                        if await comp_hero.count()!=1:
                            errors.append(f"{width} missing complementary responsive hero {path}")
                        else:
                            await comp_hero.evaluate("(i)=>i.decode()")
                            expected="apel-com-001-hero-blanqueamiento-dental"+("-movil.webp" if width<=680 else ".webp")
                            if not (await comp_hero.evaluate("(i)=>i.currentSrc")).endswith(expected):
                                errors.append(f"{width} wrong complementary hero image {path}")
                        for disclosure in await comp.locator(".atz-complementary-more").all():
                            await disclosure.locator("summary").click()
                            if not await disclosure.locator("p").is_visible(): errors.append(f"{width} complementary disclosure failed {path}")
                            await disclosure.locator("summary").click()
                        if await page.locator("meta[name=robots]").get_attribute("content")!="noindex,nofollow":
                            errors.append(f"{width} complementary preview protection missing {path}")
                    if path in concept_trace:
                        c=page.locator(".atz-concept-article")
                        if await c.count()!=1 or await c.locator("[data-concept-section]").count()!=6 or await c.locator(".atz-treatment-question").count()!=3:
                            errors.append(f"{width} concept content missing {path}")
                        hero=page.locator(".atz-concept-visual img")
                        interior=c.locator("[data-image-slot] img")
                        if await hero.count()!=1 or await interior.count()!=1:
                            errors.append(f"{width} concept photos missing {path}")
                        else:
                            await hero.evaluate("(i)=>i.decode()")
                            await interior.evaluate("(i)=>i.decode()")
                            if await hero.evaluate("(i)=>[i.naturalWidth,i.naturalHeight]")!=[1672,941] or await interior.evaluate("(i)=>[i.naturalWidth,i.naturalHeight]")!=[1254,1254]:
                                errors.append(f"{width} concept image dimensions {path}")
                        accent=page.locator(".atz-concept-title-accent")
                        if await accent.count()!=1 or await accent.evaluate("(e)=>getComputedStyle(e).color")!="rgb(192, 215, 43)":
                            errors.append(f"{width} missing green title accent {path}")
                        if width==1440:
                            lines=await page.locator(".atz-clinic-hero h1").evaluate("(e)=>[...e.querySelectorAll('.atz-concept-title-line')].reduce((n,s)=>n+s.getBoundingClientRect().height/parseFloat(getComputedStyle(s).lineHeight),0)")
                            if lines>2.05: errors.append(f"Concept hero exceeds two lines {path}: {lines}")
                        if "Apel Ortodoncia" not in await page.title():
                            errors.append(f"Concept SEO brand missing {path}")
                        concept_side=page.locator(".atz-concept-reading > .atz-service-sidebar")
                        if await concept_side.count()!=1 or await concept_side.locator(".cw-sidebar-card").count()!=1 or await concept_side.locator(".cw-help-card .button").count()!=2:
                            errors.append(f"{width} missing concept sidebar or help buttons {path}")
                        else:
                            await concept_side.evaluate("(e)=>document.fonts.ready")
                            await page.wait_for_function("document.querySelector('.atz-concept-reading > .atz-service-sidebar').hasAttribute('data-sticky-fit')")
                            if await concept_side.evaluate("(e)=>getComputedStyle(e).overflowY!=='visible' || getComputedStyle(e).maxHeight!=='none'"):
                                errors.append(f"{width} concept sidebar clipped or internally scrollable {path}")
                            if await concept_side.evaluate("(e)=> (getComputedStyle(e).position==='sticky') !== (innerWidth>900 && Math.ceil(e.getBoundingClientRect().height+document.querySelector('.unit-header').getBoundingClientRect().height+36)<=document.documentElement.clientHeight)"):
                                errors.append(f"{width} concept sidebar sticky fit mismatch {path}")
                            if width>=1200 and height>=850 and await concept_side.evaluate("(e)=>getComputedStyle(e).position!=='sticky'"):
                                errors.append(f"{width} concept sidebar must fit standard desktop viewport {path}")
                            if await concept_side.evaluate("(e)=>getComputedStyle(e).position==='sticky'"):
                                result_sticky=await concept_side.evaluate("""async e=>{
                                  const saved=window.scrollY,top=parseFloat(getComputedStyle(e).top),parent=e.parentElement;
                                  const y=parent.getBoundingClientRect().top+saved-top;
                                  const room=parent.getBoundingClientRect().height-e.getBoundingClientRect().height;
                                  if(room<180)return true;
                                  const settle=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                                  try{
                                    window.scrollTo({top:y+60,behavior:'instant'});await settle();
                                    const a=e.getBoundingClientRect();
                                    window.scrollTo({top:y+150,behavior:'instant'});await settle();
                                    const b=e.getBoundingClientRect(),header=document.querySelector('.unit-header').getBoundingClientRect();
                                    return Math.abs(a.top-b.top)<2 && b.top>=header.bottom-1 && b.bottom<=document.documentElement.clientHeight+1;
                                  }finally{window.scrollTo({top:saved,behavior:'instant'});await settle();}
                                }""")
                                if not result_sticky: errors.append(f"{width} concept sidebar does not remain fixed during reading {path}")
                        if await c.locator("[data-image-slot]").count()!=1:
                            errors.append(f"{width} concept photo slot missing {path}")
                        if await page.locator("meta[name=robots]").get_attribute("content")!="noindex,nofollow":
                            errors.append(f"{width} concept preview protection missing {path}")
                    for side in await page.locator(".atz-service-sidebar").all():
                        links=await side.locator(".cw-sidebar-links a").evaluate_all("(a)=>a.map(x=>x.href)")
                        if len(links)!=len(set(links)) or await side.locator(":scope > ul.link-list").count():
                            errors.append(f"{width} duplicated service navigation {path}")
                    actions=page.locator("a.button[href]:not([data-gallery] a):not(.cw-gallery-controls a),a.header-book-cta[href]")
                    if await actions.count():
                        if await actions.evaluate_all("(a)=>a.some(e=>!e.matches('.mi-cta[data-atz-cta]')||e.querySelectorAll('.mi-arrow').length!==0||!e.querySelector('.atz-cta-label'))"):
                            errors.append(f"{width} missing arrowless CTA fill {path}")
                    if path in start_trace:
                        if await page.locator(".atz-start-related").count()!=0 or await page.locator(".atz-start-step").count()!=5 or await page.locator(".atz-start-prep li").count()!=3 or await page.locator(".atz-start-article .atz-treatment-question").count()!=4:
                            errors.append(f"{width} starting treatment content incomplete {path}")
                        sidebar=page.locator(".atz-start-sidebar")
                        if await sidebar.count()!=1:
                            errors.append(f"{width} missing preparation card {path}")
                        else:
                            await sidebar.evaluate("(e)=>document.fonts.ready")
                            if width>900 and await sidebar.evaluate("(e)=>e.getBoundingClientRect().height+document.querySelector('.unit-header').getBoundingClientRect().height+36<=document.documentElement.clientHeight"):
                                await page.wait_for_function("getComputedStyle(document.querySelector('.atz-start-sidebar')).position==='sticky'")
                            if await sidebar.evaluate("(e)=>getComputedStyle(e).overflowY!=='visible' || (innerWidth<=900 && getComputedStyle(e).position==='sticky')"):
                                errors.append(f"{width} incorrect preparation sidebar overflow or mobile behavior {path}")
                        hero=page.locator(".atz-start-visual img")
                        if await hero.count()!=1:
                            errors.append(f"{width} starting treatment photo missing {path}")
                        else:
                            await hero.evaluate("(i)=>i.decode()")
                            if await hero.evaluate("(i)=>[i.naturalWidth,i.naturalHeight]")!=[1664,936]:
                                errors.append(f"{width} starting treatment image dimensions {path}")
                        if "Apel Ortodoncia" not in await page.title() or await page.locator("meta[name=robots]").get_attribute("content")!="noindex,nofollow":
                            errors.append(f"{width} starting treatment metadata {path}")
                    if result["heavyType"]: errors.append(f"{width} overly heavy typography {path}: {result['heavyType']}")
                    if any(expected!=actual for expected,actual in result["heroWeights"]): errors.append(f"{width} typography hierarchy {path}: {result['heroWeights']}")
                    if result["missingSplit"]: errors.append(f"{width} missing Split links {path}")
                    for link in set(result["links"]):
                        if not (ROOT / (urllib.parse.unquote(link[len(PREFIX):])+"index.html")).is_file():
                            errors.append(f"{width} dynamic link missing {path}: {link}")
                    if path in ("dental/index.html","en/dental/index.html","de/dental/index.html"):
                        for component in (".cw-home-hero",".cw-hero-highlights",".cw-info",".cw-services-home",".cw-why",".cw-cta"):
                            if await page.locator(component).count() != 1: errors.append(f"{width} missing or duplicate component {path}: {component}")
                    if path in ("ortodoncia/index.html","en/orthodontics/index.html","de/kieferorthopaedie/index.html"):
                        for component in (".atz-home-hero",".atz-home-treatments",".atz-home-doctors",".atz-home-process",".atz-home-patient",".atz-home-clinic",".atz-home-close"):
                            if await page.locator(component).count()!=1: errors.append(f"{width} missing or duplicate editorial Home component {path}: {component}")
                        if await page.locator(".cw-hero-highlights,.cw-info,.cw-services-home,.ss03,.cw-cta").count():
                            errors.append(f"{width} duplicate legacy Home layout {path}")
                        if await page.locator(".atz-home-patient-grid a h3").count()!=4 or await page.locator(".atz-home-patient-grid a .atz-home-patient-access").count()!=4 or await page.locator(".atz-home-second-opinion a.button").count()!=1:
                            errors.append(f"{width} incorrect patient resource layout {path}")
                        if await page.locator(".atz-home-treatment-card").count()!=3 or await page.locator(".atz-home-steps li").count()!=3 or await page.locator(".atz-home-patient-grid a").count()!=4:
                            errors.append(f"{width} incorrect editorial Home inventory {path}")
                    if path in ("ortodoncia/doctores/andre-apel/index.html","en/orthodontics/doctors/andre-apel/index.html","de/kieferorthopaedie/aerzte/andre-apel/index.html"):
                        if await page.locator(".atz-andre-group").count()!=6 or await page.locator(".atz-andre-hero").count()!=1:
                            errors.append(f"{width} incorrect Andre profile layout {path}")
                        courses=page.locator(".atz-andre-courses")
                        if await courses.count()!=1 or await courses.locator(".atz-andre-entries p").count()!=15:
                            errors.append(f"{width} incorrect Andre course inventory {path}")
                        else:
                            await courses.locator("summary").click()
                            if not await courses.locator(".atz-andre-entries p").first.is_visible():
                                errors.append(f"{width} Andre course expansion failed {path}")
                            await courses.locator("summary").click()
                    if path in staff_trace:
                        if await page.locator(".atz-team-area").count()!=3 or await page.locator(".atz-team-doctors").count()!=1:
                            errors.append(f"{width} incorrect team support directory {path}")
                        for name in ("Maria Flores","Catherine Beltrán","Abigail Valladares"):
                            if await page.locator(".atz-team-person h3").get_by_text(name,exact=True).count()!=1:
                                errors.append(f"{width} missing staff profile {name}: {path}")
                        if await page.locator("main").get_by_text("Lynn Lambert",exact=True).count():
                            errors.append(f"{width} legacy template profile still exposed {path}")
                    if result["blogLinks"]: errors.append(f"{width} blog still linked {path}")
                    if result["enabledFields"]: errors.append(f"{width} enabled preview form {path}")
                    if browser_errors: errors.append(f"{width} JS {path}: {browser_errors}")
                    if path in ("ortodoncia/contacto/index.html","en/orthodontics/contact/index.html","de/kieferorthopaedie/kontakt/index.html"):
                        request=page.locator(".atz-contact-request")
                        if await request.count()!=1 or not await request.is_visible() or await request.locator("input:disabled,textarea:disabled").count()!=4 or await request.locator("button:disabled").count()!=1 or await request.locator('a[href="tel:+50322439979"]').count()!=1:
                            errors.append(f"{width} appointment request layout or form safety {path}")
                        if await page.locator(".cw-contact-cards,.contact-layout").count():
                            errors.append(f"{width} duplicate legacy contact layout {path}")
                        contact_map=page.locator(".atz-contact-map iframe")
                        if await contact_map.count()!=1 or "mid=1TqW2blKYsZxTPWCrVBunQ0Uk4zs" not in (await contact_map.get_attribute("src") or ""):
                            errors.append(f"{width} missing original orthodontics map {path}")
                        else:
                            box=await contact_map.bounding_box()
                            if box is None or box["width"]>width or box["height"]<300:
                                errors.append(f"{width} invalid contact map geometry {path}")
                    if await page.locator(".atz-gallery").count():
                        photos=page.locator(".atz-gallery [data-gallery-photo]")
                        hrefs=await photos.evaluate_all("(a)=>a.map(e=>e.getAttribute('href'))")
                        if len(hrefs)!=8 or len(set(hrefs))!=8 or await page.locator(".atz-gallery .ag-zoom").count()!=8:
                            errors.append(f"{width} incorrect orthodontic gallery inventory {path}")
                        if await page.locator(".atz-gallery .ag-welcome figure").count()!=4 or await page.locator(".atz-gallery .ag-clinical figure").count()!=3:
                            errors.append(f"{width} incorrect gallery groups {path}")
                    if await page.locator("[data-gallery-photo]").count():
                        trigger = page.locator("[data-gallery-photo]").first
                        await trigger.click()
                        await page.locator("dialog[open] img").wait_for(state="visible")
                        await page.locator("dialog[open] img").evaluate("(i)=>i.decode()")
                        old_src=await page.locator("dialog[open] img").get_attribute("src")
                        if await page.locator("[data-gallery-photo]").count()>1:
                            await page.keyboard.press("ArrowRight")
                            await page.locator("dialog[open] img").evaluate("(i)=>i.decode()")
                            if await page.locator("dialog[open] img").get_attribute("src")==old_src: errors.append(f"{width} gallery next {path}")
                        if await page.locator(".atz-gallery").count():
                            if await page.locator(".ag-view-caption").inner_text()!=await page.locator("dialog[open] img").get_attribute("alt"):
                                errors.append(f"{width} gallery caption mismatch {path}")
                        await page.keyboard.press("Escape")
                        if await page.locator("dialog[open]").count(): errors.append(f"{width} gallery close {path}")
                    if path in ("index.html","dental/index.html","ortodoncia/index.html","dental/especialistas/andre-apel/index.html","ortodoncia/tratamientos/concepto/index.html","dental/especialistas/veronica-de-apel/index.html","ortodoncia/clinica/instalaciones/index.html","ortodoncia/contacto/index.html"):
                        data=await page.screenshot(type="png",animations="disabled")
                        im=Image.open(io.BytesIO(data)).convert("RGB")
                        im.thumbnail((720,650))
                        stream=io.BytesIO()
                        im.save(stream,format="JPEG",quality=42,optimize=True)
                        print("APEL_VISUAL "+str(width)+"-"+path.replace("/","_")+" "+base64.b64encode(stream.getvalue()).decode(),flush=True)
                    if path in samples or path in six_trace and path.startswith("ortodoncia/") or path in start_trace and path.startswith("ortodoncia/") or path in restructured and path.startswith("ortodoncia/"):
                        await page.screenshot(path=str(OUT / (str(width)+"-"+path.replace("/","_")+".png")),full_page=True,animations="disabled",timeout=20000)
                except Exception as exc:
                    errors.append(f"{width} {path}: {exc}")
            if width>680 and hero_heights:
                minimum=min(h for _,h in hero_heights)
                for path,h in hero_heights:
                    if abs(h-minimum)>2: errors.append(f"{width} inconsistent hero height {path}: {h} vs {minimum}")
            for catalog, aligner in catalog_groups:
                await page.goto(URL+catalog)
                cards=page.locator(".atz-treatment-card > a")
                if await cards.count()!=8: errors.append(f"{width} incorrect catalog size {catalog}")
                if await page.locator(".atz-catalog-group").count()!=3 or await page.locator(".atz-catalog-text-card").count()!=0 or await page.locator(".atz-treatment-card-visual img").count()!=8 or await page.locator(".atz-catalog-feature").count()!=2 or await page.locator(".atz-catalog-habit .atz-treatment-card-visual img").count()!=1 or await page.locator(".atz-treatment-card-mark").count()!=0 or await page.locator(".atz-catalog-faq details").count()!=3:
                    errors.append(f"{width} editorial catalog layout incomplete {catalog}")
                portraits=page.locator(".atz-catalog-portrait")
                if await portraits.count()!=4:
                    errors.append(f"{width} metal braces catalogue portraits missing {catalog}")
                else:
                    for portrait in await portraits.all():
                        await portrait.scroll_into_view_if_needed()
                        img=portrait.locator("img")
                        await img.evaluate("(i)=>i.decode()")
                        if not await img.evaluate("""(i)=>{const box=i.closest(".atz-catalog-portrait").getBoundingClientRect(),r=i.getBoundingClientRect(),source=i.parentElement.querySelector("source");return i.naturalWidth>0 && source && (innerWidth>=1200 ? i.currentSrc.endsWith(source.getAttribute("srcset")) && getComputedStyle(i).objectFit==="cover" && Math.abs(r.width-box.width)<2 && Math.abs(r.height-box.height)<2 : i.currentSrc.endsWith(i.getAttribute("src"))) }"""):
                            errors.append(f"{width} incorrect metal braces catalogue image fit {catalog}")
                fixed_cards=page.locator("#atz-catalog-group-2 .atz-treatment-card")
                if await fixed_cards.count()!=4 or not await fixed_cards.evaluate_all("(cards)=>cards.every(c=>c.querySelectorAll('.atz-treatment-card-copy > p').length===2)"):
                    errors.append(f"{width} uneven fixed braces editorial copy {catalog}")
                if width>=1200 and not await fixed_cards.evaluate_all("(cards)=>{const hs=cards.map(c=>c.getBoundingClientRect().height);return Math.max(...hs)-Math.min(...hs)<2}"):
                    errors.append(f"{width} uneven fixed braces card heights {catalog}")
                actions=page.locator(".atz-catalog-v2 .atz-treatment-card-action")
                if await actions.count()!=8 or not await actions.evaluate_all("""(items)=>items.every(e=>{const s=getComputedStyle(e),p=getComputedStyle(e,"::after");return s.borderRadius==="0px" && s.backgroundColor==="rgba(0, 0, 0, 0)" && s.borderBottomWidth==="1px" && s.textTransform==="uppercase" && p.width==="13px" && p.height==="13px" && !!e.closest("a[href]")})"""):
                    errors.append(f"{width} delicate editorial treatment access {catalog}")
                if not await page.locator(".atz-catalog-v2 .atz-treatment-card").evaluate_all("(items)=>items.every(e=>getComputedStyle(e).borderTopWidth==='0px')"):
                    errors.append(f"{width} unwanted outer catalogue card border {catalog}")
                if width>=1200 and not await page.locator("#atz-catalog-group-2 .atz-treatment-card:not(.atz-catalog-text-card) > a").evaluate_all("(items)=>items.every(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length===2)"):
                    errors.append(f"{width} fixed braces landscape layout {catalog}")
                if width<=760 and not await page.locator(".atz-catalog-v2 .atz-treatment-grid").evaluate_all("(items)=>items.every(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length===1)"):
                    errors.append(f"{width} catalogue mobile grid {catalog}")
                if "Apel Ortodoncia" not in await page.title(): errors.append(f"{width} catalog SEO title missing {catalog}")
                if width<=680:
                    for paragraph in await page.locator(".atz-catalog-intro-copy > p,.atz-catalog-group-head p,.atz-treatment-card-copy p,.atz-catalog-faq details p").all():
                        if not await paragraph.evaluate("(e)=>getComputedStyle(e).textAlign==='justify' && getComputedStyle(e).textAlignLast==='start' && getComputedStyle(e).hyphens==='auto'"):
                            errors.append(f"{width} mobile paragraph justification {catalog}")
                    if not await page.locator(".atz-catalog-group-head p").first.evaluate("(e)=>Math.abs(e.getBoundingClientRect().width-e.closest('.atz-catalog-group-head').getBoundingClientRect().width)<2"):
                        errors.append(f"{width} mobile group description does not use full width {catalog}")
                intro=page.locator(".atz-catalog-intro-split")
                if await intro.count()!=1 or await intro.locator(".atz-catalog-title-accent").count()!=1 or await intro.locator(".atz-catalog-intro-copy > p").count()!=2 or await intro.locator(":scope > .atz-catalog-jumps a").count()!=3 or await intro.locator(".atz-catalog-intro-copy .atz-catalog-jumps").count()!=0:
                    errors.append(f"{width} split catalog introduction incomplete {catalog}")
                elif await intro.evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.split(' ').length!==(innerWidth>900?2:1)"):
                    errors.append(f"{width} split catalog intro responsive columns {catalog}")
                if await intro.locator(".atz-catalog-title-accent").evaluate("(e)=>getComputedStyle(e).color!=='rgb(192, 215, 43)' || Number(getComputedStyle(e).fontWeight)!==800 || parseFloat(getComputedStyle(e).fontSize)<=parseFloat(getComputedStyle(e.previousElementSibling).fontSize)"):
                    errors.append(f"{width} catalog headline accent mismatch {catalog}")
                destinations=await cards.evaluate_all("(a)=>a.map(x=>x.href)")
                if len(set(destinations))!=8 or any("#" in x for x in destinations): errors.append(f"{width} catalog links not independent {catalog}")
                if catalog.startswith("ortodoncia/"):
                    await cards.first.scroll_into_view_if_needed()
                    data=await page.screenshot(type="png",animations="disabled")
                    im=Image.open(io.BytesIO(data)).convert("RGB")
                    im.thumbnail((1000,800))
                    stream=io.BytesIO()
                    im.save(stream,format="JPEG",quality=65,optimize=True)
                    print("APEL_CATALOG_VISUAL "+str(width)+" "+base64.b64encode(stream.getvalue()).decode(),flush=True)
                await cards.first.click()
                await page.wait_for_url(destinations[0])
                if await page.locator(".atz-treatment-detail").count()!=1: errors.append(f"{width} detail missing {catalog}")
                if await page.locator(".atz-related-treatment .link-list a").count()!=7: errors.append(f"{width} related treatments missing {catalog}")
                if await page.locator(".atz-historical-source").count(): errors.append(f"{width} archive exposed {catalog}")
                question=page.locator(".atz-treatment-question").first
                await question.locator("summary").click()
                if not await question.locator("p").is_visible(): errors.append(f"{width} FAQ did not open {catalog}")
                await question.locator("summary").click()
                if await question.locator("p").is_visible(): errors.append(f"{width} FAQ did not close {catalog}")
                if catalog.startswith("ortodoncia/"):
                    await page.locator(".atz-editorial-section").first.scroll_into_view_if_needed()
                    data=await page.screenshot(type="png",animations="disabled")
                    im=Image.open(io.BytesIO(data)).convert("RGB")
                    im.thumbnail((1000,800))
                    stream=io.BytesIO()
                    im.save(stream,format="JPEG",quality=65,optimize=True)
                    print("APEL_EDITORIAL_VISUAL "+str(width)+" "+base64.b64encode(stream.getvalue()).decode(),flush=True)
                related=page.locator(".atz-related-treatment .link-list a").first
                dest=await related.get_attribute("href")
                await related.click()
                await page.wait_for_url(ORIGIN+dest)
                await page.locator(".atz-related-treatment > .button").click()
                await page.wait_for_url(URL+catalog)
            await page.emulate_media(reduced_motion="no-preference")
            await page.goto(URL+"ortodoncia/tratamientos/concepto/")
            action=page.locator(".atz-clinic-hero a.mi-cta").first
            if await action.evaluate("(e)=>getComputedStyle(e).backgroundColor")!=("rgb(192, 215, 43)" if width<=680 else "rgb(255, 255, 255)"):
                errors.append(f"{width} hero CTA base color")
            await page.wait_for_function("document.body.dataset.miReady==='true'")
            if width==1440:
                await action.hover()
                await page.wait_for_function("getComputedStyle(document.querySelector('.atz-clinic-hero a.mi-cta'),'::before').transform==='matrix(1, 0, 0, 1, 0, 0)'")
                if await action.evaluate("(e)=>getComputedStyle(e,'::before').backgroundColor")!="rgb(192, 215, 43)":
                    errors.append("CTA hover fill is not corporate green")
                if await action.evaluate("(e)=>getComputedStyle(e,'::before').transitionDuration")!="0.38s":
                    errors.append("CTA timing differs from library")
            await page.mouse.move(0,0)
            await action.focus()
            await page.keyboard.press("Tab")
            await page.keyboard.press("Shift+Tab")
            await page.wait_for_function("getComputedStyle(document.querySelector('.atz-clinic-hero a.mi-cta'),'::before').transform==='matrix(1, 0, 0, 1, 0, 0)'")
            href=await action.get_attribute("href")
            await action.click()
            await page.wait_for_url(ORIGIN+href)
            await page.emulate_media(reduced_motion="reduce")
            await page.goto(URL+"dental/")
            if width == 390:
                toggle=page.locator(".carewell-menu-toggle")
                await toggle.click()
                if await toggle.get_attribute("aria-expanded") != "true": errors.append("Mobile nav did not open")
                await page.locator(".header-disclosure summary").first.click()
                if not await page.locator(".header-disclosure").first.evaluate("(e)=>e.open"): errors.append("Mobile submenu did not open")
            else:
                summary=page.locator(".header-disclosure summary").first
                await summary.hover()
                if not await page.locator(".header-disclosure").first.evaluate("(e)=>e.open"): errors.append("Desktop hover did not open submenu")
                await summary.focus()
                await page.keyboard.press("Escape")
                if await page.locator(".header-disclosure").first.evaluate("(e)=>e.open"): errors.append("Keyboard Escape failed")
            await context.close()
        # Real document-to-document Split with normal motion, then reduced-motion bypass.
        for mode in ("no-preference","reduce"):
            context=await browser.new_context(viewport={"width":1440,"height":900},reduced_motion=mode)
            page=await context.new_page()
            await page.goto(URL+"ortodoncia/tratamientos/concepto/")
            await page.wait_for_function("document.body.dataset.miReady==='true'")
            cta=page.locator(".atz-clinic-hero a.mi-cta").first
            if mode=="reduce" and await cta.evaluate("(e)=>getComputedStyle(e,'::before').transitionDuration")!="0s":
                errors.append("CTA reduced motion not respected")
            await page.goto(URL)
            await page.locator(".portal-grid > a").first.click()
            await page.wait_for_url(URL+"dental/")
            await page.wait_for_timeout(800)
            if await page.locator(".atz-transition-layer--active").count(): errors.append(f"Split overlay stuck: {mode}")
            await page.locator(".locale a[hreflang=en]").click()
            await page.wait_for_url(URL+"en/dental/")
            await page.wait_for_timeout(800)
            if await page.locator(".atz-transition-layer--active").count(): errors.append(f"Language Split overlay stuck: {mode}")
            await context.close()
        await browser.close()

try:
    asyncio.run(run())
except Exception as exc:
    errors.append(f"Browser test interrupted: {exc}")
finally:
    server.shutdown()
    report = {"routes":dict(route_counts),"static_links_checked":link_count,"errors":errors,"warnings":warnings,
              "visual_review":"Screenshots require human visual inspection; this report is not a clinical/editorial approval."}
    (OUT/"report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
    print(json.dumps(report,indent=2,ensure_ascii=False))
if errors: raise SystemExit(1)
