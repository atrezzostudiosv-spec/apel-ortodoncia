"""Restore only original APEL images, verified byte-for-byte against the supplied ZIP.
No third-party imagery. If the original web server cannot supply the same file,
the independently prepared WebP pack must be uploaded instead.
"""
import json, hashlib, io, urllib.request, urllib.parse
from pathlib import Path
from PIL import Image, ImageOps
from bs4 import BeautifulSoup
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/"v2/dental-original-images.json").read_text())
dest=root/"assets/media"
def fetch(url, limit):
    if urllib.parse.urlsplit(url).hostname!="apeldental.apelortodoncia.net":
        raise ValueError("not original Dental host")
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (compatible; APEL authorized website migration)"})
    with urllib.request.urlopen(req,timeout=12) as res:
        if urllib.parse.urlsplit(res.geturl()).hostname!="apeldental.apelortodoncia.net":
            raise ValueError("unexpected redirect")
        data=res.read(limit+1)
        if len(data)>limit: raise ValueError("oversized")
        return data
fail=[]
for slug,m in manifest.items():
    try:
        html=fetch(m["page"],2_000_000)
        soup=BeautifulSoup(html,"html.parser")
        srcs=[urllib.parse.urljoin(m["page"],img.get("src","")) for img in soup.select("img[src]") if urllib.parse.unquote(urllib.parse.urlsplit(img.get("src","")).path).split("/")[-1]==m["file"]]
        if not srcs: raise ValueError("original image src missing")
        raw=fetch(srcs[0],5_000_000)
        if hashlib.sha256(raw).hexdigest()!=m["sha256"]: raise ValueError("ZIP checksum differs")
        im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
        if im.size!=(848,518): raise ValueError("source dimensions differ")
        im.save(dest/m["asset"],"WEBP",quality=90,method=6)
        print(slug, "ZIP-verified",flush=True)
    except Exception as exc:
        fail.append(slug)
        print(slug, type(exc).__name__,str(exc),flush=True)
print("missing:",fail,flush=True)
if fail: raise SystemExit(1)
