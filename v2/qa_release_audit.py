"""APEL delivery audit: all published HTML routes, references, metadata and staging gates.
Runs without network access or third-party packages. Production blockers are reported
rather than silently altered in the public GitHub Pages review.
"""
from __future__ import annotations

import json
import os
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
P = "/apel-ortodoncia/"
ORIGIN = "https://preview.apel.test"
PAGES = sorted(
    p for p in ROOT.rglob("index.html")
    if not any(x.startswith(".") or x in {"v2", "assets", "qa"} for x in p.relative_to(ROOT).parts[:-1])
)
ASSET_CSS = sorted((ROOT / "assets").rglob("*.css"))


class Doc(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.title = ""
        self._title = False
        self._ignore = 0
        self.text = []
        self.description = ""
        self.robots = ""
        self.og = []
        self.canonical = []
        self.alternates = []
        self.ids = []
        self.h1 = 0
        self.main = 0
        self.missing_alt = 0
        self.links = []
        self.forms = 0
        self.submit_buttons = 0
        self.disabled_buttons = 0
        self.footer_classes = []

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag in {"script", "style"}:
            self._ignore += 1
        if tag == "title":
            self._title = True
        if tag == "html":
            self.lang = d.get("lang", "")
        if d.get("id"):
            self.ids.append(d["id"])
        if tag == "h1":
            self.h1 += 1
        if tag == "main":
            self.main += 1
        if tag == "footer":
            self.footer_classes.append(d.get("class", ""))
        if tag == "meta":
            key = d.get("name", "").lower()
            if key == "description":
                self.description = d.get("content", "")
            if key == "robots":
                self.robots = d.get("content", "")
            if d.get("property", "").lower().startswith("og:"):
                self.og.append(d.get("property", ""))
        if tag == "link":
            rel = (d.get("rel") or "").lower()
            if "canonical" in rel:
                self.canonical.append(d.get("href", ""))
            if "alternate" in rel and "hreflang" in d:
                self.alternates.append((d["hreflang"], d.get("href", "")))
        if tag == "img" and "alt" not in d:
            self.missing_alt += 1
        if tag == "form":
            self.forms += 1
        if tag == "button" and d.get("type") == "submit":
            self.submit_buttons += 1
            if "disabled" in d:
                self.disabled_buttons += 1
        for key in ("href", "src", "poster", "data-src"):
            if key in d and tag in {"a", "img", "source", "iframe", "script", "link", "video"}:
                self.links.append((tag, key, d[key]))
        if tag in {"img", "source"} and "srcset" in d:
            for part in d["srcset"].split(","):
                value = part.strip().split()[0] if part.strip() else ""
                if value:
                    self.links.append((tag, "srcset", value))

    def handle_endtag(self, tag):
        if tag == "title":
            self._title = False
        if tag in {"script", "style"} and self._ignore:
            self._ignore -= 1

    def handle_data(self, data):
        if self._title:
            self.title += data
        if not self._ignore and data.strip():
            self.text.append(data.strip())


def group(path):
    if path == "index.html" or path in ("en/index.html", "de/index.html"):
        return "portal"
    if path.startswith(("dental/", "en/dental/", "de/dental/")):
        return "dental"
    if path.startswith(("ortodoncia/", "en/orthodontics/", "de/kieferorthopaedie/")):
        return "orthodontics"
    return "auxiliary"


def expected_lang(rel):
    return "en" if rel.startswith("en/") else "de" if rel.startswith("de/") else "es"


def local_file(from_page: str, raw: str):
    """Return file path or None for external/fragment-only references."""
    if not raw or raw.strip().startswith(("#", "data:", "mailto:", "tel:", "javascript:", "blob:")):
        return None
    url = urlsplit(urljoin(ORIGIN + P + from_page.removesuffix("index.html"), raw.strip()))
    if url.netloc != urlsplit(ORIGIN).netloc:
        return None
    if not url.path.startswith(P):
        return "OUT_OF_SCOPE:" + url.path
    rel = unquote(url.path.removeprefix(P))
    if rel.endswith("/") or not rel:
        rel += "index.html"
    return rel


def audit():
    errors = []
    counts = Counter()
    warnings = Counter()
    samples = {}
    paths = [p.relative_to(ROOT).as_posix() for p in PAGES]
    for rel in paths:
        doc = Doc()
        doc.feed((ROOT / rel).read_text(encoding="utf-8"))
        counts["pages"] += 1
        counts[group(rel)] += 1
        counts["images"] += sum(1 for tag, key, _ in doc.links if tag == "img" and key == "src")
        counts["forms"] += doc.forms
        counts["disabled_submit_buttons"] += doc.disabled_buttons
        expected = expected_lang(rel)
        if doc.lang != expected:
            errors.append(f"{rel}: lang={doc.lang!r}, expected {expected}")
        if not doc.title.strip():
            errors.append(f"{rel}: empty title")
        if not doc.description.strip():
            warnings["missing_description"] += 1
            samples.setdefault("missing_description", rel)
        if doc.h1 != 1 and group(rel) != "auxiliary":
            warnings["h1_not_one"] += 1
            samples.setdefault("h1_not_one", f"{rel} ({doc.h1})")
        if doc.main != 1 and group(rel) != "auxiliary":
            warnings["main_not_one"] += 1
            samples.setdefault("main_not_one", f"{rel} ({doc.main})")
        if "noindex" in doc.robots.lower():
            counts["noindex_pages"] += 1
        if not doc.og:
            warnings["no_open_graph"] += 1
        if not doc.canonical:
            warnings["missing_canonical"] += 1
            samples.setdefault("missing_canonical", rel)
        elif not all(href.startswith(("https://", "http://")) for href in doc.canonical):
            counts["relative_canonical"] += 1
        if not doc.alternates and group(rel) != "auxiliary":
            warnings["missing_hreflang"] += 1
            samples.setdefault("missing_hreflang", rel)
        if doc.missing_alt:
            counts["images_missing_alt"] += doc.missing_alt
            samples.setdefault("images_missing_alt", rel)
        doubles = [key for key, n in Counter(doc.ids).items() if n > 1]
        if doubles:
            warnings["duplicate_ids"] += 1
            samples.setdefault("duplicate_ids", f"{rel}: {doubles[:5]}")
        text = " ".join(doc.text).casefold()
        if group(rel) != "auxiliary":
            if re.search(r"\b(en revisión|under review|in prüfung|vista previa|preview:|review preview|pendiente de revisión)\b", text):
                warnings["review_language_in_source"] += 1
            if group(rel) == "dental" and re.search(r"teléfono publicado en la fuente histórica|phone listed in the archive|telefonnummer aus dem archiv", text):
                warnings["historic_phone_disclaimer"] += 1
                samples.setdefault("historic_phone_disclaimer", rel)
        if "privacidad/index.html" in rel or "privacy/index.html" in rel or "datenschutz/index.html" in rel:
            counts["privacy_pages"] += 1
            if re.search(r"pendiente|pending|ausstehend|in prüfung|noch geprüft|überprüfung", text):
                warnings["privacy_placeholder"] += 1
                samples.setdefault("privacy_placeholder", rel)
        for tag, key, raw in doc.links:
            path = local_file(rel, raw)
            if path is None:
                continue
            if path.startswith("OUT_OF_SCOPE:"):
                warnings["local_outside_prefix"] += 1
                samples.setdefault("local_outside_prefix", f"{rel}: {raw}")
                continue
            if not (ROOT / path).is_file():
                errors.append(f"{rel}: missing {tag} {key} {raw} -> {path}")
        for _, href in doc.alternates:
            path = local_file(rel, href)
            if path and not path.startswith("OUT_OF_SCOPE:") and not (ROOT / path).is_file():
                errors.append(f"{rel}: broken hreflang {href}")

    for css in ASSET_CSS:
        raw = css.read_text(encoding="utf-8")
        rel = css.relative_to(ROOT).as_posix()
        for result in re.findall(r"url\(\s*['\"]?([^'\"\)\s]+)", raw):
            if result.startswith(("data:", "https:", "http:", "#")):
                continue
            resource = (css.parent / result).resolve()
            if not resource.is_relative_to(ROOT.resolve()) or not resource.is_file():
                errors.append(f"{rel}: missing CSS url {result}")
    robots = (ROOT / "robots.txt").read_text(encoding="utf-8") if (ROOT / "robots.txt").exists() else ""
    launch_blockers = []
    if counts["noindex_pages"]:
        launch_blockers.append(f"{counts['noindex_pages']} public HTML pages have noindex")
    if re.search(r"(?m)^\s*Disallow:\s*/\s*$", robots):
        launch_blockers.append("robots.txt disallows all crawlers")
    if not (ROOT / "sitemap.xml").exists():
        launch_blockers.append("No production sitemap.xml (requires approved domain)")
    if counts["relative_canonical"]:
        launch_blockers.append(f"{counts['relative_canonical']} relative canonicals (set absolute production URL)")
    if warnings["privacy_placeholder"]:
        launch_blockers.append(f"{warnings['privacy_placeholder']} provisional privacy policy page(s)")
    if counts["forms"]:
        launch_blockers.append(f"{counts['forms']} form(s) require end-to-end testing before live patient submissions")
    if warnings["historic_phone_disclaimer"]:
        launch_blockers.append("Dental contact pages still disclose unconfirmed historic phone number")
    launch_blockers.append("Exact Dental location differs between historical sources (317 vs 318); client confirmation required")
    launch_blockers.append("Appointment/WhatsApp integration remains separate from the public review")
    launch_blockers.append("Clinical copy, physician credentials and ES/EN/DE translations need client approval")
    launch_blockers.append("Public auxiliary prototypes /connect/ and /prototipos/color-studio/ need explicit launch handling")
    report = {
        "scope": "GitHub Pages APEL review, not client production domain",
        "counts": dict(counts),
        "warnings": dict(warnings),
        "warning_examples": samples,
        "static_errors_total": len(errors),
        "static_errors": errors[:100],
        "release_ready": False,
        "production_blockers": launch_blockers,
    }
    output = ROOT / "apel-release-audit-report.json"
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2), flush=True)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as file:
            file.write("## APEL release audit\n\n")
            file.write(f"Scanned **{counts['pages']}** HTML pages; **{len(errors)}** broken structural references. Release is **not approved**.\n\n")
            file.write("### Production blockers\n\n")
            for item in launch_blockers:
                file.write(f"- {item}\n")
            file.write("\n### Counts\n\n")
            for key, value in counts.items():
                file.write(f"- {key}: {value}\n")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(audit())
