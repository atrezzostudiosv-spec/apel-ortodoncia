"""Apply reviewed metadata after all public-preview enrichment steps.
Usage: python v2/apply_ortho_seo.py PATH_TO_PUBLIC_BUILD
Does not change Dental, noindex, robots, canonical, hreflang or clinical content.
Removes obsolete hidden review links with no matching anchor.
"""
import argparse
from html import escape
import json
from pathlib import Path
import re

CODE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
args = parser.parse_args()
output = args.output.resolve()
mapping = json.loads((CODE / "ortho-seo-overrides.json").read_text(encoding="utf-8"))
for relative, meta in mapping.items():
    if not relative.startswith(("ortodoncia/", "en/orthodontics/", "de/kieferorthopaedie/")):
        raise ValueError(f"Non-orthodontic path: {relative}")
    page = output / relative
    if output not in page.resolve().parents:
        raise ValueError(relative)
    original = page.read_text(encoding="utf-8")
    text = original
    if "title" in meta:
        text, count = re.subn(r"<title>.*?</title>", lambda _: "<title>" + escape(meta["title"]) + "</title>", text, count=1, flags=re.S)
        assert count == 1, relative
    if "description" in meta:
        text, count = re.subn(r'<meta name="description" content="[^"]*">', lambda _: '<meta name="description" content="' + escape(meta["description"], quote=True) + '">', text, count=1)
        assert count == 1, relative
    if not re.search(r'\bid="review"', text):
        text = re.sub(r'<a class="review-status" href="#review">[^<]*</a>', '', text)
    if text != original:
        page.write_text(text, encoding="utf-8")
removed = 0
for family in ("ortodoncia", "en/orthodontics", "de/kieferorthopaedie"):
    for page in (output / family).rglob("index.html"):
        original = page.read_text(encoding="utf-8")
        if not re.search(r'\bid="review"', original):
            text, count = re.subn(r'<a class="review-status" href="#review">[^<]*</a>', '', original)
            if count:
                page.write_text(text, encoding="utf-8")
                removed += count
print(f"Applied {len(mapping)} orthodontic metadata overrides; removed {removed} obsolete review links.")
