#!/usr/bin/env python3
"""APEL: scoped social metadata, descriptions and portal-specific favicons.
Only HTML <head> is modified. Idempotent. Does not alter robots, canonicals,
hreflang, titles, structured data or any visible page content.
"""
from pathlib import Path
import re
import html

ROOT=Path(__file__).resolve().parents[1]
BASE="https://atrezzostudiosv-spec.github.io/apel-ortodoncia/"
PORTALS={
 "dental": {
  "name":"APEL Dental",
  "image":"assets/media/apel-dental-social-share-1200x630.jpg",
  "favicon":"assets/favicon-apel.svg",
  "description":{
   "es":"APEL Dental en San Salvador: especialistas en odontología, estética dental, endodoncia, implantes y atención integral.",
   "en":"APEL Dental in San Salvador: dental specialists, cosmetic dentistry, endodontics, implants and comprehensive dental care.",
   "de":"APEL Dental in San Salvador: Zahnmedizin, ästhetische Zahnheilkunde, Endodontie, Implantate und umfassende Betreuung."
  }
 },
 "ortodoncia":{
  "name":"APEL Ortodoncia",
  "image":"assets/media/apel-007-hero-proporcion-corregida.webp",
  "favicon":"assets/favicon-apel.svg",
  "description":{
   "es":"APEL Ortodoncia en San Salvador: diagnóstico personalizado, brackets, alineadores y tratamientos de ortodoncia.",
   "en":"APEL Orthodontics in San Salvador: personalized assessments, braces, aligners and orthodontic treatment.",
   "de":"APEL Kieferorthopädie in San Salvador: individuelle Diagnostik, Zahnspangen, Aligner und kieferorthopädische Behandlungen."
  }
 }
}
META_DESC=re.compile(r'<meta\s+name=["\']description["\']\s+content=["\']([^"\']*)["\']\s*/?>',re.I)
TITLE=re.compile(r'<title>(.*?)</title>',re.I|re.S)
REMOVE=[
 re.compile(r'\s*<meta\b[^>]*\b(?:property|name)=["\'](?:og:[^"\']+|twitter:[^"\']+)["\'][^>]*>',re.I),
 re.compile(r'\s*<link\b[^>]*\brel=["\'](?:icon|shortcut icon|apple-touch-icon)["\'][^>]*>',re.I),
]
def portal_of(path):
 parts=path.relative_to(ROOT).parts
 if "dental" in parts: return "dental"
 if any(x in parts for x in ("ortodoncia","orthodontics","kieferorthopaedie")): return "ortodoncia"
 return None
def lang_of(path):
 parts=path.relative_to(ROOT).parts
 return "en" if "en" in parts else "de" if "de" in parts else "es"
def clean(value):
 return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',value))).strip()
def attr(value):
 return html.escape(value,quote=True)
def process(path):
 portal=portal_of(path)
 if not portal: return False
 raw=path.read_text(encoding="utf-8")
 match=re.search(r'<head\b[^>]*>(.*?)</head>',raw,re.I|re.S)
 if not match: raise ValueError(f"No <head>: {path}")
 head=match.group(1)
 info=PORTALS[portal]
 lang=lang_of(path)
 t=TITLE.search(head)
 title=clean(t.group(1)) if t else info["name"]
 d=META_DESC.search(head)
 description=clean(d.group(1)) if d else info["description"][lang]
 if not description: description=info["description"][lang]
 if not d:
  head += '\n<meta name="description" content="'+attr(description)+'">'
 # Canonical existing site URL is used for social sharing, preserving its URL scheme.
 rel=path.relative_to(ROOT).as_posix()
 page_url=BASE+rel.removesuffix("index.html")
 for pattern in REMOVE: head=pattern.sub("",head)
 asset=lambda p: BASE+p
 tags=[
  ('<link rel="icon" type="image/png" sizes="32x32" href="'+attr(asset("assets/favicon-apel-32.png")+"?v=3")+'">'),
  ('<link rel="icon" type="image/svg+xml" href="'+attr(asset(info["favicon"])+"?v=3")+'">'),
  ('<link rel="apple-touch-icon" href="'+attr(asset("assets/favicon-apel-32.png")+"?v=3")+'">'),
  ('<meta property="og:type" content="website">'),
  ('<meta property="og:site_name" content="'+attr(info["name"])+'">'),
  ('<meta property="og:locale" content="'+{"es":"es_SV","en":"en_US","de":"de_DE"}[lang]+'">'),
  ('<meta property="og:title" content="'+attr(title)+'">'),
  ('<meta property="og:description" content="'+attr(description)+'">'),
  ('<meta property="og:url" content="'+attr(page_url)+'">'),
  ('<meta property="og:image" content="'+attr(asset(info["image"]))+'">'),
  *([('<meta property="og:image:type" content="image/jpeg">'),
     ('<meta property="og:image:width" content="1200">'),
     ('<meta property="og:image:height" content="630">')]
    if portal=="dental" else []),
  ('<meta property="og:image:alt" content="'+attr(info["name"])+'">'),
  ('<meta name="twitter:card" content="summary_large_image">'),
  ('<meta name="twitter:title" content="'+attr(title)+'">'),
  ('<meta name="twitter:description" content="'+attr(description)+'">'),
  ('<meta name="twitter:image" content="'+attr(asset(info["image"]))+'">'),
 ]
 head=head.rstrip()+"\n"+"\n".join(tags)+"\n"
 updated=raw[:match.start(1)]+head+raw[match.end(1):]
 if updated==raw:return False
 path.write_text(updated,encoding="utf-8")
 return True
def main():
 changed=[]
 for path in sorted(ROOT.rglob("*.html")):
  if any(part.startswith(".") for part in path.relative_to(ROOT).parts):continue
  if portal_of(path) and process(path):changed.append(path.relative_to(ROOT).as_posix())
 for portal,info in PORTALS.items():
  for field in ("image","favicon"):
   assert (ROOT/info[field]).is_file(),f"Missing {portal} {field}"
 for path in changed:
  text=(ROOT/path).read_text(encoding="utf-8")
  assert text.count('property="og:image"')==1,path
  assert text.count('rel="icon"')==2,path  # PNG fallback plus SVG favicon
 print(f"APEL social metadata updated: {len(changed)} HTML pages")
 for portal in PORTALS:
  print(portal, sum(portal_of(ROOT/p)==portal for p in changed))
if __name__=="__main__":main()
