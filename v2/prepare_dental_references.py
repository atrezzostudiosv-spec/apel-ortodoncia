"""Acquire licensed temporary dental references and normalize for editorial use."""
import json, io, time, urllib.request
from pathlib import Path
from PIL import Image, ImageOps
root=Path(__file__).resolve().parents[1]
manifest=json.loads((root/"v2/dental-reference-images.json").read_text())
dest=root/"assets/media"
for k,m in manifest.items():
    req=urllib.request.Request(m["url"],headers={"User-Agent":"ATREZZO-APEL-preview/1.0 (licensed image preparation; github.com/atrezzostudiosv-spec/apel-ortodoncia)"})
    for i in range(3):
        try:
            with urllib.request.urlopen(req,timeout=35) as res:
                raw=res.read(20_000_001)
            if len(raw)>20_000_000: raise ValueError("image too large")
            im=ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
            break
        except Exception as exc:
            if i==2: raise
            print(k,exc,flush=True);time.sleep(3*(i+1))
    detail=im.copy();detail.thumbnail((1600,1200),Image.Resampling.LANCZOS)
    detail.save(dest/m["local"],"WEBP",quality=88,method=6)
    for name,size in [(m["hero"],(1920,960)),(m["mobile"],(900,1000))]:
        w,h=size
        canvas=Image.new("RGB",size,(235,236,231))
        if w>h:
            pane=(int(w*.68),h)
            photo=ImageOps.contain(im,pane,Image.Resampling.LANCZOS)
            pos=(w-photo.width-(pane[0]-photo.width)//2,(h-photo.height)//2)
        else:
            photo=ImageOps.contain(im,size,Image.Resampling.LANCZOS)
            pos=((w-photo.width)//2,(h-photo.height)//2)
        canvas.paste(photo,pos)
        canvas.save(dest/name,"WEBP",quality=86,method=6)
    print(k,im.size,flush=True)
