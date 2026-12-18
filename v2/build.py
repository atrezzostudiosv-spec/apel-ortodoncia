"""Build the APEL V2 private static preview from the verified handoff."""
import argparse
from hashlib import sha256
from html import escape, unescape
import json
from pathlib import Path
import shutil
import tempfile

from bs4 import BeautifulSoup
from PIL import Image, ImageOps

from composition import DENTAL_CHAPTERS, ORTHO_CHAPTERS, PORTRAITS
from labels import LANGUAGES, TITLES, UI, localize
from dental_profile import add_dental_andre
from navigation import DENTAL_DIRECT, DENTAL_ESTHETICS, DENTAL_PEOPLE, ORTHO_CLINIC, ORTHO_TREATMENTS

CODE = Path(__file__).resolve().parent
PILOT = ("portal", "o-home", "d-home")
PHONE = "+503 2243-9979"
PHONE_LINK = "tel:+50322439979"
SECTION_CSS = {"o-home": ["secciones/ats3.css"], "d-home": ["secciones/ats2.css"]}
ATZ_FILES = {
    "ATZ-PGT-002": "page-transitions",
    "ATZ-SEC-004": "secciones", "ATZ-SEC-007": "secciones",
}

def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

def digest(path):
    return sha256(path.read_bytes()).hexdigest()

def markup(value):
    return escape(str(value), quote=True)

def public_review_text(text):
    if "Brident" not in text:
        return text
    approved_cuts = (
        " Y una vez que el diente problemático haya sido extraído, Brident",
        " And once the problem tooth has been extracted, Brident",
        " Und sobald der Problemzahn extrahiert wurde, bietet Brident",
    )
    for cut in approved_cuts:
        if cut in text:
            return text.split(cut, 1)[0]
    raise ValueError("Unreviewed legacy reference to Brident")


class Site:
    def __init__(self, package, root, fonts, prefix, public_review=False):
        self.package = package
        self.root = root
        self.fonts = fonts
        self.prefix = prefix
        self.public_review = public_review
        self.editorial = package / "qa/v2-editorial"
        self.evidence = package / "qa/v2-preflight"
        self.pages = read_json(self.editorial / "master-es.json")
        self.plan = read_json(self.editorial / "visual-plan.json")
        add_dental_andre(self.pages, self.plan)
        self.translations = read_json(self.editorial / "translations-draft.json")["entries"]
        self.atz = {entry["id"]: entry for entry in read_json(self.evidence / "component-provenance.json")}
        self.restored = read_json(CODE / "content-restoration.json")["assets"]
        self.translation_overrides = read_json(CODE / "translation-overrides.json")

    def path(self, page_id, lang):
        return self.prefix + self.pages[page_id]["route"][lang]

    def asset(self, path):
        return self.prefix + "/assets/" + path

    def title(self, page_id, lang):
        return markup(localize(TITLES[page_id], lang))

    def text(self, label, lang):
        return markup(localize(UI[label], lang))

    def localized_block(self, es, lang):
        if lang == "es" or es in {"APEL", "APEL Dental", "APEL Ortodoncia", "Apel Ortodoncia"}:
            text = es
        else:
            if not self.translations.get(es, {}).get(lang):
                raise ValueError("Missing translation for a source block")
            text = self.translations[es][lang]
        return public_review_text(text) if self.public_review else text

    def localized_part(self, part, lang):
        key = " ".join(part["block_ids"])
        text = self.translation_overrides.get(key, {}).get(lang)
        if text is None:
            return self.localized_block(part["es"], lang)
        return public_review_text(text) if self.public_review else text

    def restored_figure(self, entry, lang, gallery=False):
        url = self.asset(f"media/recovered-{entry['name']}.webp")
        alt = markup(entry["alt"][lang])
        focus = ' style="--desktop-focus:50% 50%;--mobile-focus:50% 50%"' if gallery else ""
        image = f'<img src="{url}" alt="{alt}" width="{entry["width"]}" height="{entry["height"]}"{focus} loading="lazy">'
        if gallery:
            return f'<figure><a data-gallery-photo href="{url}">{image}</a><figcaption>{alt}</figcaption></figure>'
        return f'<figure class="source-illustration">{image}</figure>'

    def review_notice(self, lang):
        key = "review_public" if self.public_review else "review"
        return self.text(key, lang)

    def photo_url(self, name):
        extension = Path(self.plan["assets"][name]["file"]).suffix.lower()
        return self.asset(f"media/{name}{'.png' if extension == '.png' else '.webp'}")

    def img(self, name, lang, eager=False):
        entry = self.plan["assets"][name]
        load = 'fetchpriority="high"' if eager else 'loading="lazy"'
        focus = f"--desktop-focus:{entry['desktop_focus']};--mobile-focus:{entry['mobile_focus']}"
        return (f'<img src="{self.photo_url(name)}" alt="{markup(entry["alt"][lang])}" '
                f'width="{entry["width"]}" height="{entry["height"]}" style="{focus}" {load}>')

    def link(self, page_id, lang, label=None, attributes=""):
        if page_id == "o-andre" and getattr(self, "active_page", "").startswith("d-"):
            page_id = "d-andre"
        label = self.title(page_id, lang) if label is None else label
        return f'<a href="{self.path(page_id, lang)}" {attributes}>{label}</a>'

    def link_list(self, targets, lang):
        links = "".join(f"<li>{self.link(target, lang, self.title(target, lang) + '<span aria-hidden=true>↗</span>')}</li>" for target in targets)
        return f'<ul class="link-list">{links}</ul>'

    def locales(self, page_id, lang):
        options = "".join(self.link(page_id, candidate, candidate.upper(),
                            f'hreflang="{candidate}" lang="{candidate}"' + (' aria-current="page"' if candidate == lang else ""))
                          for candidate in LANGUAGES)
        return f'<nav class="locale" aria-label="{self.text("language", lang)}">{options}</nav>'

    def original(self, component):
        family = ATZ_FILES[component]
        fragment = self.evidence / "exports" / component / "atrezzo" / "components" / family / f"{component}.html"
        return BeautifulSoup(fragment.read_text(encoding="utf-8"), "html.parser")

    def prepare_assets(self):
        assets = self.root / "assets"
        assets.mkdir()
        shutil.copy2(CODE / "app.js", assets / "app.js")
        shutil.copy2(CODE / "style.css", assets / "style.css")
        shutil.copytree(self.fonts, assets / "fonts")
        for component in ATZ_FILES:
            record = self.atz[component]
            for path, hashes in record["files"].items():
                src = self.evidence / "exports" / component / "atrezzo" / path
                if digest(src) != hashes["sha256"]:
                    raise ValueError(f"Invalid ATREZZO byte hash: {path}")
                target = assets / "library" / Path(path).relative_to("components")
                if src.suffix in {".css", ".js"}:
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(src, target)
        media = assets / "media"
        media.mkdir()
        for name, item in self.plan["assets"].items():
            src = self.package / "source-private/APEL-material-redisenio" / item["file"]
            if digest(src) != item["sha256"]:
                raise ValueError(f"Invalid media hash: {name}")
            if src.suffix.lower() == ".png":
                shutil.copy2(src, media / f"{name}.png")
            else:
                with Image.open(src) as captured:
                    photo = ImageOps.exif_transpose(captured).convert("RGB")
                    photo.save(media / f"{name}.webp", quality=85, method=5)

        # Reuse the exact reviewed derivatives already recorded in GitHub.
        # Also validate the original captured source for each restored asset.
        for item in self.restored:
            original = self.package / "source-private/APEL-material-redisenio" / item["source_path"]
            name = f"recovered-{item['name']}.webp"
            derivative = CODE.parent / "assets/media" / name
            if digest(original) != item["source_sha256"] or digest(derivative) != item["sha256"]:
                raise ValueError(f"Invalid restored asset: {name}")
            shutil.copy2(derivative, media / name)

        # Exact reviewed profile photographs used by the shared editorial templates.
        for name in ("apel-doctor-andre-retrato.webp", "apel-doctora-veronica-retrato.webp",
                     "apel-hero-dr-apel-consulta-ortodoncia.webp"):
            shutil.copy2(CODE.parent / "assets" / "media" / name, media / name)

    def portal(self, lang):
        config = {"es":{"social":"Redes sociales","desc":["Odontología integral para toda la familia.","Ortodoncia y ortopedia maxilofacial."],"cta":["Conoce APEL Dental","Conoce APEL Ortodoncia"]},"en":{"social":"Social media","desc":["Comprehensive dental care for the whole family.","Orthodontics and maxillofacial orthopedics."],"cta":["Explore APEL Dental","Explore APEL Orthodontics"]},"de":{"social":"Soziale Medien","desc":["Ganzheitliche Zahnmedizin für die ganze Familie.","Kieferorthopädie und dentofaziale Orthopädie."],"cta":["APEL Dental entdecken","APEL Kieferorthopädie entdecken"]}}
        copy = config[lang]
        social = "<a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a>"
        items = []
        for i, (unit, photo) in enumerate((("d", "d-veronica"), ("o", "o-pair"))):
            kind = "dental" if i == 0 else "ortho"
            identity = (
                f'<span class="portal-identity"><span class="portal-brand">{self.img(unit + "-logo", lang, eager=True)}</span>'
                f'<span class="portal-description">{copy["desc"][i]}</span>'
                f'<span class="portal-action">{copy["cta"][i]}</span></span>'
            )
            picture = f'<span class="portal-photo">{self.img(photo, lang, eager=True)}</span>'
            items.append(self.link(unit + "-home", lang, picture + identity,
                                   f'data-atz-link data-atz-effect="split" class="portal-entry portal-entry-{kind}"'))
        return (
            '<div class="apel-brand-reveal" aria-hidden="true"><div class="apel-reveal-panel apel-reveal-panel-a"></div><div class="apel-reveal-panel apel-reveal-panel-b"></div><div class="apel-reveal-identity"><span class="apel-reveal-apple">'
            f'<img src="{self.asset("media/d-logo.png")}" alt="" width="316" height="77" fetchpriority="high"></span></div></div>'
            f'<header class="portal-top portal-editorial-top"><h1 class="apel-visually-hidden">{self.title("portal", lang)}</h1><nav class="portal-social" aria-label="{copy["social"]}">{social}</nav>'
            f'<span class="portal-location">San Salvador</span>{self.locales("portal", lang)}</header>'
            f'<main id="content" class="portal-grid portal-editorial" aria-label="{self.title("portal", lang)}">{"".join(items)}</main>'
        )

    def primary_navigation(self, page_id, lang, unit):
        def item(target, label=None):
            attributes = 'aria-current="page"' if target == page_id else ""
            return self.link(target, lang, label, attributes)

        def labeled(target, key):
            return item(target, self.text(key, lang))

        def menu_list(targets):
            return "".join(f"<li>{item(target)}</li>" for target in targets)

        def group(key, targets, extra="", wide=False):
            name = self.text(key, lang)
            section = (' aria-label="' + name + '"')
            panel_class = "header-submenu header-submenu-wide" if wide else "header-submenu"
            return (f'<details name="primary-sections" class="header-disclosure"><summary>{name}</summary>'
                    f'<ul class="{panel_class}"{section}>{menu_list(targets)}{extra}</ul></details>')

        if unit == "d":
            labels = {
                "es": ("Clínica", "Especialistas", "Tratamientos", "Estética dental", "Especialidades", "Contacto"),
                "en": ("Clinic", "Specialists", "Treatments", "Cosmetic dentistry", "Specialties", "Contact"),
                "de": ("Praxis", "Fachteam", "Behandlungen", "Zahnästhetik", "Fachbereiche", "Kontakt"),
            }[lang]
            def dental_group(name, targets):
                return (f'<details name="primary-sections" class="header-disclosure"><summary>{name}</summary>'
                        f'<ul class="header-submenu" aria-label="{name}">{menu_list(targets)}</ul></details>')
            entries = (
                ("clinic", item("d-clinica", labels[0])),
                ("team", dental_group(labels[1], ("d-especialistas", *DENTAL_PEOPLE))),
                ("treatments", item("d-tratamientos", labels[2])),
                ("esthetics", dental_group(labels[3], DENTAL_ESTHETICS)),
                ("specialties", dental_group(labels[4], ("d-ortodoncia", *DENTAL_DIRECT))),
                ("contact", item("d-contacto", labels[5])),
            )
            return (f'<nav class="primary-navigation" aria-label="{self.text("nav", lang)}"><ul>'
                    + "".join(f'<li data-dental-nav="{key}">{entry}</li>' for key, entry in entries) + "</ul></nav>")
        else:
            navigation = (
                labeled("o-home", "nav_home"),
                group("nav_treatments", ORTHO_TREATMENTS),
                group("nav_staff", ("o-doctores", "o-staff")),
                group("nav_clinic", ORTHO_CLINIC),
                item("o-ligas"),
                labeled("o-sos", "nav_sos"),
                labeled("o-faq", "nav_faq"),
                item("d-home"),
                labeled("o-contacto", "contact"),
            )
        return (f'<nav class="primary-navigation" aria-label="{self.text("nav", lang)}"><ul>'
                + "".join(f"<li>{entry}</li>" for entry in navigation) + "</ul></nav>")

    def unit_social(self, lang):
        labels = {"es":"Redes sociales","en":"Social media","de":"Soziale Medien"}
        links = "<a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a>"
        return f'<nav class="portal-social unit-social" aria-label="{labels[lang]}">{links}</nav>'

    def shell_header(self, page_id, lang, unit):
        review_link = "" if self.public_review and (unit == "o" or page_id == "d-home" or page_id in {"d-tratamientos", "d-resina", "d-protesis", "d-valplast", "d-carillas", "d-coronas", "d-limpieza", "d-blanqueamiento", "d-cirugia", "d-endo", "d-implantes", "d-infantil", "d-sedacion", "d-ortodoncia"}) else f'<a class="review-status" href="#review">{self.text("review_short", lang)}</a>'
        if unit == "d":
            home_label = {"es": "Inicio", "en": "Home", "de": "Startseite"}[lang]
            book_label = {"es": "Reserva tu cita", "en": "Book an appointment", "de": "Termin vereinbaren"}[lang]
            logo_attrs = f'class="header-logo" aria-label="APEL Dental — {home_label}"'
            if page_id == "d-home":
                logo_attrs += ' aria-current="page"'
            booking_attrs = 'class="header-book-cta"'
            if page_id == "d-citas":
                booking_attrs += ' aria-current="page"'
            return (
                '<header class="unit-header unit-header-d" data-atz-header=""><div class="site-utility">'
                f'{self.unit_social(lang)}'
                f'{review_link}{self.link("o-home", lang, attributes="class=cw-clinic-switch")}'
                f'{self.locales(page_id, lang)}</div>'
                f'<div class="header-row">{self.link("d-home", lang, self.img("d-logo", lang, eager=True), logo_attrs)}'
                f'{self.primary_navigation(page_id, lang, unit)}'
                f'{self.link("d-citas", lang, book_label, booking_attrs)}</div></header>'
            )
        return (
            f'<header class="unit-header unit-header-{unit}"><div class="site-utility">'
            f'{self.unit_social(lang)}'
            f'{review_link}'
            f'{self.locales(page_id, lang)}</div>'
            f'<div class="header-row">{self.link(unit + "-home", lang, self.img(unit + "-logo", lang, eager=True), "class=header-logo")}'
            f'{self.primary_navigation(page_id, lang, unit)}</div></header>'
        )

    def footer(self, lang, unit):
        if unit == "o":
            templates = read_json(CODE / "ortho-footer.json")
            return templates[lang].replace("/apel-ortodoncia/", self.prefix + "/")
        if unit == "d":
            templates = read_json(CODE / "dental-footer.json")
            return templates[lang].replace("/apel-ortodoncia/", self.prefix + "/")
        destinations = (("d-tratamientos", "d-especialistas", "d-clinica") if unit == "d"
                        else ("o-tratamientos", "o-doctores", "o-instalaciones"))
        legal = unit + "-privacidad"
        other = "d-home" if unit == "o" else "o-home"
        extra = ["o-pacientes", "o-galeria"] if unit == "o" else ["d-citas", "d-galeria"]
        links = "".join(self.link(target, lang) for target in destinations + tuple(extra))
        return (
            f'<footer class="foot"><div class="wrap foot-grid"><div>'
            f'{self.link(unit + "-home", lang, self.img(unit + "-logo", lang))}'
            f'<a href="{PHONE_LINK}">{PHONE}</a></div><div>{links}</div>'
            f'<div>{self.link(legal, lang)}{self.link(other, lang)}'
            f'{self.link("portal", lang, self.text("portal", lang))}</div></div></footer>'
        )

    def narrative(self, lang, unit):
        ortho = unit == "o"
        root = self.original("ATZ-SEC-007" if ortho else "ATZ-SEC-004").select_one("[data-atz-id]")
        root["aria-label"] = localize(TITLES[f"{unit}-home"], lang)
        selector = ".ss03__chapter" if ortho else ".ats2-handoff-pane"
        scenes = ORTHO_CHAPTERS if ortho else DENTAL_CHAPTERS
        for frame, (photo, destination, titles, description) in zip(root.select(selector), scenes, strict=True):
            asset = self.plan["assets"][photo]
            frame.img["src"], frame.img["alt"] = self.photo_url(photo), asset["alt"][lang]
            frame.img["width"], frame.img["height"] = asset["width"], asset["height"]
            title = [markup(line) for line in localize(titles, lang)]
            if ortho:
                title[1] = f"<em>{title[1]}</em>"
                frame["style"] = frame["style"].split("--focus:")[0] + "--focus:" + asset["desktop_focus"]
                frame.select_one(".ss03__text").string = localize(description, lang)
                frame.select_one(".ss03__kicker").string = localize(TITLES[destination], lang)
                frame.select_one(".ss03__indicator").string = localize(UI["scroll"], lang)
                frame.a["href"] = self.path(destination, lang)
                frame.a.string = localize(UI["open"], lang)
            else:
                frame.img["style"] = "object-position:" + asset["desktop_focus"]
                frame.select_one(".ats2-scene-kicker").string = localize(TITLES[destination], lang)
                frame.p.string = localize(description, lang)
            frame.h2.clear()
            frame.h2.append(BeautifulSoup("<br>".join(title), "html.parser"))
        return str(root)

    def blocks(self, page_id, lang, sections=None):
        content = []
        for section in self.pages[page_id]["sections"] if sections is None else sections:
            blocks = []
            for part in section["blocks"]:
                tag = part["tag"]
                label = markup(self.localized_part(part, lang))
                if part["target_id"] and part["target_id"] != page_id:
                    label = self.link(part["target_id"], lang, label)
                trace = markup(" ".join(part["block_ids"]))
                date_label = tag.startswith("h") and all(character.isdigit() or character in " -–—" for character in part["es"])
                if date_label:
                    tag = "p"
                elif tag.startswith("h"):
                    tag = "h2" if tag in {"h1", "h2", "h3", "h4"} else "h3"
                elif tag not in {"p", "address"}:
                    tag = "p"
                kind = "source-block source-date" if date_label else "source-block"
                hidden = ' hidden' if part['es'].strip().casefold() == 'blog' else ''
                blocks.append(f'<{tag} class="{kind}" data-apel-block="{trace}"{hidden}>{label}</{tag}>')
                slug = {"o-aparatos": "tipos-de-aparatos", "o-sos": "sos"}.get(page_id)
                if slug:
                    for item in self.restored:
                        if item["slug"] == slug and any(f"ortodoncia/{slug}#{number}" in part["block_ids"] for number in item["ids"]):
                            blocks.append(self.restored_figure(item, lang))
            identity = f'id="{section["id"]}" data-apel-section="{section["id"]}"'
            if page_id == "o-faq" and len(blocks) > 1 and section["blocks"][0]["tag"].startswith("h"):
                question = section["blocks"][0]
                label = markup(self.localized_part(question, lang))
                trace = markup(" ".join(question["block_ids"]))
                content.append(f'<details class="faq" {identity}><summary data-apel-block="{trace}">{label}</summary>{"".join(blocks[1:])}</details>')
            else:
                content.append(f'<div {identity}>{"".join(blocks)}</div>')
        return "".join(content)

    def care_links(self, lang, unit):
        choices = (
            (("o-concepto", "o-aparatos", "o-alineadores"), ("o-interdisciplinarios", "o-tratamientos"))
            if unit == "o" else (DENTAL_ESTHETICS, ("d-ortodoncia", *DENTAL_DIRECT))
        )
        heads = (
            (self.text("nav_treatments", lang), self.title("o-tratamientos", lang))
            if unit == "o" else (self.text("nav_esthetics", lang), self.text("integrated_care", lang))
        )
        return "".join(f"<div><h3>{heading}</h3>{self.link_list(links, lang)}</div>"
                       for heading, links in zip(heads, choices, strict=True))

    def source_notice(self, lang):
        return f'<p class="notice" id="review">{self.review_notice(lang)}</p>'

    def call(self, lang):
        return f'<a class="button" href="{PHONE_LINK}">{self.text("call", lang)} · {PHONE}</a>'

    def portrait_directory(self, page_id, lang, sections):
        cards = []
        for section in sections:
            target = next((item["target_id"] for item in section["blocks"] if item["target_id"] in PORTRAITS), None)
            source = self.blocks(page_id, lang, [section])
            if not target:
                cards.append(f'<div class="team-context reader">{source}</div>')
                continue
            photo = self.link(target, lang, self.img(PORTRAITS[target], lang))
            cards.append(f'<article class="team-member"><figure>{photo}</figure><div>{source}</div></article>')
        return "".join(cards)

    def ortho_home(self, lang):
        if self.public_review:
            return read_json(CODE / "ortho-home-editorial.json")[lang].replace("/apel-ortodoncia/", self.prefix)
        page = "o-home"
        sections = self.pages[page]["sections"]
        outline = 'class="button secondary"'
        return (
            f'<section class="ortho-entry carewell-hero" data-scene="O1"><div class="carewell-hero-inner">'
            f'<div class="carewell-hero-copy"><h1>{self.title(page, lang)}</h1>'
            f'<p class="motto">{self.text("motto", lang)}</p><div class="action-row">'
            f'{self.link("o-contacto", lang, attributes="class=button")}'
            f'{self.link("o-tratamientos", lang, attributes=outline)}</div></div>'
            f'<figure class="carewell-hero-media">{self.img("o-room", lang, eager=True)}</figure></div></section>'
            f'<section class="wrap section ortho-method" data-scene="O2"><div class="reader">'
            f'{self.source_notice(lang)}{self.blocks(page, lang, sections[:4])}</div>'
            f'<div class="method-links">{self.care_links(lang, "o")}</div></section>'
            f'<div data-scene="O3">{self.narrative(lang, "o")}</div>'
            f'<section class="patient-band section" data-scene="O4"><div class="wrap patient-grid">'
            f'<div><h2>{self.title("o-pacientes", lang)}</h2>{self.guide(lang, "o")}</div>'
            f'{self.link_list(("o-inicio-tratamiento", "o-faq", "o-sos", "o-ligas", "o-pacientes"), lang)}'
            f'</div></section>'
            f'<section class="wrap section editorial-close" data-scene="O5"><div>'
            f'<h2>{self.title("o-contacto", lang)}</h2>{self.call(lang)}<p>{self.text("phone_review", lang)}</p></div>'
            f'<div class="reader">{self.blocks(page, lang, sections[4:])}</div></section>'
        )

    def dental_home(self, lang):
        if self.public_review:
            return read_json(CODE / "dental-home-editorial.json")["main"][lang].replace("/apel-ortodoncia/", self.prefix)
        page = "d-home"
        team_note = {"es": "Especialidades según los perfiles profesionales originales; vigencia pendiente de confirmación.",
                     "en": "Specialties are shown according to the original professional profiles; current status is pending confirmation.",
                     "de": "Die Fachgebiete entsprechen den ursprünglichen Berufsprofilen; ihre aktuelle Gültigkeit ist noch zu bestätigen."}[lang]
        sections = self.pages[page]["sections"]
        context = [sections[0], {**sections[1], "blocks": sections[1]["blocks"][2:]}, sections[2]]
        care, appointment, team_intro = sections[3:6], sections[6:7], sections[7:8]
        hero_content = sections[1]["blocks"][:2]
        hero_heading, hero_intro = hero_content
        headline = markup(self.localized_part(hero_heading, lang))
        introduction = markup(self.localized_part(hero_intro, lang))
        title_trace = markup(" ".join(hero_heading["block_ids"]))
        intro_trace = markup(" ".join(hero_intro["block_ids"]))
        return (
            f'<section class="dental-entry carewell-hero" data-scene="D1"><div class="carewell-hero-inner">'
            f'<div class="carewell-hero-copy"><p class="elabel">{self.title(page, lang)}</p>'
            f'<h1 data-apel-block="{title_trace}">{headline}</h1>'
            f'<p class="dental-lead" data-apel-block="{intro_trace}">{introduction}</p>'
            f'<div class="action-row">{self.link("d-citas", lang, attributes="class=button")}'
            f'<a class="button secondary" href="#dental-team">{self.title("d-especialistas", lang)}</a></div></div>'
            f'<figure class="carewell-hero-media">{self.img("d-veronica", lang, eager=True)}</figure></div></section>'
            f'<div data-scene="D2">{self.narrative(lang, "d")}</div>'
            f'<section class="wrap section dental-care" data-scene="D3"><div class="dental-care-intro">'
            f'<div><h2>{self.title("d-tratamientos", lang)}</h2>{self.link("d-tratamientos", lang)}</div>'
            f'<div class="reader">{self.source_notice(lang)}{self.blocks(page, lang, context)}</div></div>'
            f'<div class="care-columns">{self.care_links(lang, "d")}</div></section>'
            f'<section class="soft section" id="dental-team" data-scene="D4"><div class="wrap"><div class="team-intro reader">'
            f'<p class="notice">{markup(team_note)}</p>{self.blocks(page, lang, team_intro)}</div><div class="team-list">'
            f'{self.portrait_directory(page, lang, sections[8:])}</div>'
            f'<div class="action-row team-links">{self.link("d-especialistas", lang)}'
            f'{self.link("d-clinica", lang)}{self.link("d-galeria", lang)}</div></div></section>'
            f'<section class="wrap section editorial-close" data-scene="D5"><div class="reader">'
            f'{self.blocks(page, lang, appointment)}{self.link("d-citas", lang, attributes="class=button")}'
            f'{self.guide(lang, "d")}</div><div class="reader">{self.blocks(page, lang, care)}</div></section>'
        )

    def guide(self, lang, unit):
        guide_routes = (
            ("o-tratamientos", "o-doctores", "o-inicio-tratamiento", "o-faq", "o-sos", "o-ligas", "o-contacto", "d-home")
            if unit == "o" else
            ("d-tratamientos", "d-especialistas", "d-citas", "d-clinica", "d-contacto", "o-home")
        )
        return (f'<details class="guide"><summary>{self.text("guide", lang)}</summary>'
                f'{self.link_list(guide_routes, lang)}</details>')

    def gallery(self, photos, lang, page_id=None):
        shots = "".join(
            f'<figure><a data-gallery-photo href="{self.photo_url(photo)}">{self.img(photo, lang)}</a>'
            f'<figcaption>{markup(self.plan["assets"][photo]["alt"][lang])}</figcaption></figure>'
            for photo in photos
        )
        if page_id == "o-galeria":
            shots += "".join(self.restored_figure(item, lang, gallery=True)
                             for item in self.restored if item["slug"] == "galeria")
        return (f'<div data-gallery class="picture-list">{shots}<dialog class="gallery-dialog">'
                f'<form method="dialog"><button>{self.text("close", lang)}</button></form>'
                '<img alt=""></dialog></div>')

    def studio(self, lang):
        colors = (("neutral", "#696969"), ("purple", "#8f4d9f"), ("green", "#5b834d"), ("blue", "#416b9a"))
        palette = "".join(f'<option value="{value}">{self.text(color, lang)}</option>' for color, value in colors)
        positions = []
        regions = []
        for index in range(12):
            x, y = 25 + (index % 6) * 42, 25 + (index // 6) * 78
            regions.append(f'<rect x="{x}" y="{y}" width="32" height="52" rx="12" fill="#f7f7f7" stroke="#696969"/>'
                           f'<circle data-piece cx="{x + 16}" cy="{y + 27}" r="7" fill="{colors[0][1]}"/>')
            positions.append(f'<option value="{index}">{index + 1}</option>')
        return (f'<fieldset class="studio-fieldset" data-studio><legend>{self.text("braces_demo", lang)}</legend>'
                f'<svg class="studio-diagram" viewBox="0 0 300 175" xmlns="http://www.w3.org/2000/svg"'
                f' role="img" aria-label="{self.text("braces_demo", lang)}">{"".join(regions)}</svg>'
                f'<div class="studio-controls"><label>{self.text("region", lang)}<select data-piece-select>{"".join(positions)}</select></label>'
                f'<label>{self.text("colour", lang)}<select data-colour-select>{palette}</select></label></div>'
                f'<div class="studio-controls"><button type="button" data-apply-all>{self.text("apply_all", lang)}</button>'
                f'<button type="button" data-reset>{self.text("reset", lang)}</button>'
                f'<button type="button" data-export>{self.text("export", lang)}</button></div></fieldset>')

    def contents(self, page_id, lang):
        items = []
        for section in self.pages[page_id]["sections"]:
            first = section["blocks"][0]
            if not first["tag"].startswith("h"):
                continue
            title = markup(self.localized_part(first, lang))
            items.append(f'<li><a href="#{section["id"]}">{title}</a></li>')
        if len(items) < 2:
            return ""
        label = self.text("topics", lang)
        return f'<nav class="toc" aria-label="{label}"><h2>{label}</h2><ul>{"".join(items)}</ul></nav>'

    def contact_form_preview(self, lang):
        # Presentation only: no form action, names, enabled fields or submission.
        labels = {"es":["Formulario de contacto","Nombre completo","Correo electrónico","Teléfono","Mensaje","Enviar","Vista previa: no introduzcas datos personales. El envío está desactivado."],"en":["Contact form","Full name","Email address","Phone","Message","Send","Preview: do not enter personal information. Submission is disabled."],"de":["Kontaktformular","Vollständiger Name","E-Mail-Adresse","Telefon","Nachricht","Senden","Vorschau: Bitte keine personenbezogenen Daten eingeben. Der Versand ist deaktiviert."]}
        title, name, email, phone, message, send, note = labels[lang]
        return (
            f'<div class="carewell-form-preview"><h2>{title}</h2><p class="form-review-note">{note}</p>'
            f'<fieldset disabled aria-label="{title}"><label>{name}<input type="text" autocomplete="off"></label>'
            f'<label>{email}<input type="email" autocomplete="off"></label>'
            f'<label>{phone}<input type="tel" autocomplete="off"></label>'
            f'<label>{message}<textarea rows="4"></textarea></label>'
            f'<button class="button" type="button" disabled>{send}</button></fieldset></div>'
        )

    def ortho_contact_map(self, lang):
        labels = {"es":["PLANIFICA TU VISITA","Cómo llegar a APEL Ortodoncia","Mapa original de APEL Ortodoncia en Google Maps","Abrir mapa en Google"],"en":["PLAN YOUR VISIT","How to get to APEL Ortodoncia","Original APEL Ortodoncia map in Google Maps","Open map in Google"],"de":["PLANEN SIE IHREN BESUCH","So finden Sie APEL Ortodoncia","Originale Karte von APEL Ortodoncia in Google Maps","Karte in Google öffnen"]}[lang]
        kicker, heading, title, action = map(markup, labels)
        src = "https://www.google.com/maps/d/embed?hl=es&amp;mid=1TqW2blKYsZxTPWCrVBunQ0Uk4zs"
        return (f'<section class="wrap atz-contact-map" aria-labelledby="apel-contact-map-title"><div class="atz-contact-map-heading"><div><p class="atz-six-kicker">{kicker}</p><h2 id="apel-contact-map-title">{heading}</h2></div><a class="button" href="{src}" target="_blank" rel="noopener noreferrer">{action}</a></div><iframe title="{title}" src="{src}" loading="lazy" referrerpolicy="no-referrer" allowfullscreen></iframe></section>')

    def interior(self, page_id, lang, unit):
        if self.public_review and page_id in {"d-tratamientos", "d-resina", "d-protesis", "d-valplast", "d-carillas", "d-coronas", "d-limpieza", "d-blanqueamiento", "d-cirugia", "d-endo", "d-implantes", "d-infantil", "d-sedacion", "d-ortodoncia"}:
            entry = read_json(CODE / f"dental-treatment-{lang}.json")["entries"][page_id]
            return entry["main"].replace("/apel-ortodoncia/", self.prefix.rstrip("/") + "/")
        doctor_profiles = read_json(CODE / "doctor-profiles-editorial.json")
        if page_id in doctor_profiles:
            return doctor_profiles[page_id]["templates"][lang].replace("/apel-ortodoncia/", self.prefix + "/")
        if page_id == "o-andre":
            return read_json(CODE / "andre-editorial.json")["templates"][lang].replace("/apel-ortodoncia/", self.prefix + "/")
        if page_id == "d-clinica":
            return read_json(CODE / "dental-clinic-editorial.json")[lang].replace("__APEL_BASE__", self.prefix)
        if page_id == "o-staff":
            return read_json(CODE / "staff-editorial.json")["templates"][lang].replace("/apel-ortodoncia/", self.prefix)
        if page_id in {"o-faq", "o-pacientes"} and self.public_review:
            return read_json(CODE / "patient-editorial.json")["templates"][page_id][lang].replace("__APEL_BASE__", self.prefix)
        family = self.pages[page_id]["family"]
        photos = self.plan["pages"][page_id]["scenes"][0]["photos"]
        title = self.title(page_id, lang)
        contact = "d-citas" if unit == "d" else "o-contacto"
        call = self.call(lang)
        contact_link = self.link(contact, lang, attributes="class=button")
        heading = f'<div class="wrap interior-title"><h1>{title}</h1></div>'
        notice = self.source_notice(lang)
        blocks = self.blocks(page_id, lang)

        if family == "legal":
            return heading + f'<div class="wrap reading-section"><p class="notice" id="review">{self.text("legal", lang)}</p></div>'
        if family == "profile":
            portrait = PORTRAITS.get(page_id) or photos[0]
            header = (f'<div class="profile-cover soft"><div class="wrap profile-cover-inner">'
                      f'<figure>{self.img(portrait, lang, eager=True)}</figure><div><h1>{title}</h1>'
                      f'<div class="action-row">{contact_link}</div></div></div></div>')
            contents = self.contents(page_id, lang)
            return (header + f'<div class="wrap reading-section article-layout profile-history">{contents}'
                    f'<article class="reader">{notice}{blocks}</article></div>')
        if family == "people":
            sections = self.pages[page_id]["sections"]
            entries = self.portrait_directory(page_id, lang, sections)
            if unit == "o":
                entries += self.link_list(tuple(page for page in ("o-doctores", "o-staff", "o-andre", "d-veronica") if page != page_id), lang)
            return (f'<div class="soft">{heading}</div><section class="wrap section">'
                    f'<div class="reader">{notice}</div><div class="team-list">{entries}</div></section>')
        if family == "clinic":
            locations = ("o-filosofia", "o-caracteristicas", "o-instalaciones", "o-galeria") if unit == "o" else ("d-clinica", "d-galeria")
            picture = f'<figure class="clinic-cover">{self.img(photos[0], lang, eager=True)}</figure>' if photos else ""
            details = self.gallery(photos[1:], lang) if len(photos) > 1 else ""
            related = self.link_list(tuple(target for target in locations if target != page_id), lang)
            return (heading + picture + f'<div class="wrap section clinic-reading"><article class="reader">'
                    f'{notice}{blocks}</article><aside>{related}{contact_link}</aside></div>'
                    f'<div class="wrap clinic-extra">{details}</div>')
        if family == "gallery":
            if page_id == "o-galeria" and self.public_review:
                return read_json(CODE / "gallery-editorial.json")[lang].replace("__APEL_BASE__", self.prefix)
            return heading + f'<section class="wrap reading-section">{notice}{self.gallery(photos, lang, page_id=page_id)}<div class="reader">{blocks}</div></section>'
        if family == "catalog":
            return (f'<div class="soft">{heading}</div><section class="wrap section">'
                    f'<div class="care-columns">{self.care_links(lang, unit)}</div>'
                    f'<article class="reader catalog-source">{notice}{blocks}</article></section>')
        if family == "treatment":
            overview = self.contents(page_id, lang)
            related = (("o-tratamientos", "o-inicio-tratamiento") if unit == "o" else ("d-tratamientos", "d-citas"))
            return (
                f'<div class="treatment-cover"><div class="wrap treatment-cover-inner">'
                f'<div>{self.link(f"{unit}-tratamientos", lang)}<h1>{title}</h1></div>{contact_link}</div></div>'
                f'<div class="wrap reading-section article-layout treatment-reading">'
                f'<aside>{overview}{self.link_list(related, lang)}</aside><article class="reader">{notice}{blocks}</article></div>'
            )
        if family == "contact":
            if page_id == "o-contacto" and self.public_review:
                return read_json(CODE / "contact-editorial.json")[lang]
            if page_id == "o-contacto":
                soup = BeautifulSoup(blocks, "html.parser")
                address = soup.find(attrs={"data-apel-block": "ortodoncia/contact#0042"})
                if address:
                    address.string = "Av. La Capilla N. 317, Col. San Benito, San Salvador, El Salvador."
                blocks = str(soup)
            return (
                f'<div class="soft">{heading}</div><section class="wrap reading-section contact-layout"><div>'
                f'{call}<p class="call-note">{self.text("phone_review", lang)}</p>{self.contact_form_preview(lang)}</div>'
                f'<article class="reader">{notice}{blocks}</article></section>'
                + (self.ortho_contact_map(lang) if page_id == "o-contacto" else "")
            )

        tools = self.studio(lang) if family == "studio" else (
            self.guide(lang, unit) if page_id == "o-pacientes" else ""
        )
        immediate = call if page_id in {"o-sos", "o-inicio-tratamiento"} else self.link("o-sos", lang)
        return (
            f'<div class="patient-hero">{heading}</div><section class="wrap reading-section patient-detail">'
            f'<div class="action-row">{immediate}</div>{tools}<article class="reader">{notice}{blocks}</article></section>'
        )

    def render(self, page_id, lang):
        self.active_page = page_id
        doctor_metadata = read_json(CODE / "doctor-profiles-editorial.json")
        doctor_metadata["o-andre"] = read_json(CODE / "andre-editorial.json")
        patient_editorial = read_json(CODE / "patient-editorial.json")
        patient_meta = page_id in patient_editorial["metadata"] and self.public_review
        page_title = markup(patient_editorial["titles"][page_id][lang]) if patient_meta else self.title(page_id, lang)
        page_description = markup(patient_editorial["metadata"][page_id][lang]) if patient_meta else (markup(doctor_metadata[page_id]["metadata"][lang]) if page_id in doctor_metadata else self.title(page_id, lang))
        if self.public_review and page_id == "o-doctores":
            page_description = markup({"es":"Conoce al Dr. André Apel y a la Dra. María Verónica Girón de Apel, su formación, trayectoria profesional y enfoque de atención en APEL Ortodoncia.","en":"Meet Dr André Apel and Dr María Verónica Girón de Apel and learn about their training, professional backgrounds and approach to care at APEL Ortodoncia.","de":"Lernen Sie Dr. André Apel und Dr. María Verónica Girón de Apel, ihre Ausbildung, berufliche Laufbahn und Arbeitsweise bei APEL Ortodoncia kennen."}[lang])
        if self.public_review and page_id.startswith("o-"):
            seo_path = self.path(page_id, lang).removeprefix(self.prefix).lstrip("/") + "index.html"
            seo = read_json(CODE / "ortho-seo-overrides.json").get(seo_path, {})
            page_title = markup(seo["title"]) if "title" in seo else page_title
            page_description = markup(seo["description"]) if "description" in seo else page_description
        if self.public_review and page_id == "d-home":
            home_meta = read_json(CODE / "dental-home-editorial.json")["metadata"][lang]
            page_title, page_description = markup(home_meta["title"]), markup(home_meta["description"])
        if self.public_review and page_id in {"d-tratamientos", "d-resina", "d-protesis", "d-valplast", "d-carillas", "d-coronas", "d-limpieza", "d-blanqueamiento", "d-cirugia", "d-endo", "d-implantes", "d-infantil", "d-sedacion", "d-ortodoncia"}:
            dental_meta = read_json(CODE / f"dental-treatment-{lang}.json")["entries"][page_id]
            page_title, page_description = markup(dental_meta["title"]), markup(dental_meta["description"])
        portal = page_id == "portal"
        unit = page_id[0]
        styles = ["page-transitions/atrezzo-transitions.css"]
        styles.extend(SECTION_CSS.get(page_id, []))
        css = "".join(f'<link rel="stylesheet" href="{self.asset("library/" + name)}">' for name in styles)
        hreflang = "".join(f'<link rel="alternate" hreflang="{other}" href="{self.path(page_id, other)}">'
                           for other in LANGUAGES)
        body = self.portal(lang)
        if not portal:
            main = self.ortho_home(lang) if page_id == "o-home" else (
                self.dental_home(lang) if page_id == "d-home" else self.interior(page_id, lang, unit)
            )
            body = (f'<a class="skip" href="#content">{self.text("skip", lang)}</a>'
                    f'{self.shell_header(page_id, lang, unit)}<main id="content" tabindex="-1">{main}</main>{self.footer(lang, unit)}')
        welcome_boot = "<script>\n(function(){\n  var root=document.documentElement,key='apel.portal.welcome.v2';\n  try {\n    if(matchMedia('(prefers-reduced-motion: reduce)').matches ||\n       root.classList.contains('atz-arrival-pending') ||\n       sessionStorage.getItem(key)) return;\n    sessionStorage.setItem(key,'1');\n    root.classList.add('apel-welcome');\n    var done=function(){root.classList.remove('apel-welcome');};\n    document.addEventListener('DOMContentLoaded',function(){\n      var intro=document.querySelector('.apel-brand-reveal');\n      if(!intro){done();return;}\n      intro.addEventListener('animationend',function(e){if(e.target===intro)done();});\n      setTimeout(done,2900);\n    },{once:true});\n    document.addEventListener('focusin',done,{once:true});\n    document.addEventListener('pointerdown',done,{once:true});\n    document.addEventListener('keydown',function(e){if(e.key==='Escape')done();});\n    addEventListener('pageshow',function(e){if(e.persisted)done();});\n  }catch(e){root.classList.remove('apel-welcome');}\n})();\n</script>" if portal else ""
        return f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>{page_title}</title>
<meta name="description" content="{page_description}">
<link rel="canonical" href="{self.path(page_id, lang)}">
{hreflang}
{css}
<link rel="stylesheet" href="{self.asset("style.css")}">
<script src="{self.asset("library/page-transitions/preflight.js")}"></script>
{welcome_boot}
</head>
<body>
{body}
<script src="{self.asset("library/page-transitions/runtime.js")}"></script>
<script type="module" src="{self.asset("app.js")}"></script>
</body></html>
'''

    def render_shared_dental_treatment(self, entry, lang):
        # Keep the canonical source for duplicate clinical information, while
        # rendering a Dental shell and localized Dental navigation.
        doc = BeautifulSoup(self.render("d-tratamientos", lang), "html.parser")
        def scoped(value):
            return value.replace("/apel-ortodoncia/", self.prefix.rstrip("/") + "/")
        doc.title.string = unescape(entry["title"])
        doc.select_one('meta[name="description"]')["content"] = unescape(entry["description"])
        doc.select_one('link[rel="canonical"]')["href"] = scoped(entry["canonical"])
        for node in doc.select("link[hreflang]"):
            node["href"] = scoped(next(a["href"] for a in entry["alternates"] if a["lang"] == node["hreflang"]))
        for node in doc.select(".locale a[hreflang]"):
            node["href"] = scoped(next(a["href"] for a in entry["locale"] if a["lang"] == node["hreflang"]))
        for node in doc.select(".primary-navigation [aria-current]"):
            del node["aria-current"]
        doc.main.clear()
        fragment = BeautifulSoup(scoped(entry["main"]), "html.parser")
        for child in list(fragment.contents):
            doc.main.append(child)
        return str(doc)

    def build(self, pilot):
        self.prepare_assets()
        for page_id in PILOT if pilot else self.pages:
            for lang in LANGUAGES:
                relative_url = self.pages[page_id]["route"][lang].strip("/")
                output = self.root / relative_url / "index.html"
                output.parent.mkdir(parents=True, exist_ok=True)
                output.write_text(self.render(page_id, lang), encoding="utf-8")
        if self.public_review and not pilot:
            for lang in LANGUAGES:
                shared = read_json(CODE / f"dental-shared-treatment-{lang}.json")["entries"]
                for entry in shared.values():
                    output = self.root / entry["path"]
                    output.parent.mkdir(parents=True, exist_ok=True)
                    output.write_text(self.render_shared_dental_treatment(entry, lang), encoding="utf-8")
                    fragment = BeautifulSoup(entry["main"], "html.parser")
                    for node in fragment.select("img[src],source[srcset]"):
                        ref = node.get("src", node.get("srcset"))
                        if ref.startswith("/apel-ortodoncia/assets/media/"):
                            name = ref.rsplit("/", 1)[-1]
                            src = CODE.parent / "assets/media" / name
                            shutil.copy2(src, self.root / "assets/media" / name)
        for lang in LANGUAGES:
            parent = self.root if lang == "es" else self.root / lang
            parent.mkdir(exist_ok=True)
            title = self.text("not_found", lang)
            (parent / "404.html").write_text(
                f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><meta name="robots" content="noindex">'
                f'<title>{title}</title><h1>{title}</h1>{self.link("portal", lang, self.text("portal", lang))}</html>',
                encoding="utf-8",
            )

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--fonts", required=True, type=Path)
    parser.add_argument("--prefix", default="")
    parser.add_argument("--pilot", action="store_true")
    parser.add_argument("--public-review", action="store_true", help="Use the authorized public-review notices and corrections.")
    args = parser.parse_args()
    package = args.package.resolve()
    output = args.output.resolve()
    forbidden = (package / "source-private", package / "content-master", CODE.parent)
    if any(place == output or place in output.parents or output in place.parents for place in forbidden):
        parser.error("Place output outside source trees and Git.")
    if args.prefix and (not args.prefix.startswith("/") or args.prefix.endswith("/") or ".." in args.prefix.split("/")):
        parser.error("Prefix must start with / and cannot end with /.")
    if output.exists():
        parser.error("Choose a new output directory.")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent, prefix="apel-v2-build-") as staging:
        site = Site(package, Path(staging), args.fonts, args.prefix, args.public_review)
        site.build(args.pilot)
        Path(staging).rename(output)
    print(f"{sum(1 for _ in output.rglob('index.html'))} routes built at {output}")

if __name__ == "__main__":
    main()
