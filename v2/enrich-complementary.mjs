import fs from 'node:fs';
import path from 'node:path';
function complementaryPhoto(p,lang){
 const e=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const prefix="/apel-ortodoncia/assets/media/";
 return '<figure class="atz-complementary-photo"><picture><source media="(min-width:901px)" type="image/webp" srcset="'+prefix+p.portrait+'"><img src="'+prefix+p.desktop+'" alt="'+e(p.alt[lang])+'" width="1600" height="800" loading="lazy" decoding="async"></picture></figure>';
}
function renderComplementary(html,d){
 const e=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const prefix="/apel-ortodoncia/";
 const old=html.match(/<main id="content" tabindex="-1">[\s\S]*?<\/main>/)?.[0];if(!old)throw Error("Missing main");
 const card=(x,i)=>{
  const [h,p,action,url,more]=x, id="o-tratamientos-0"+(i+3);
  const photo=d.photos?.[i]?complementaryPhoto(d.photos[i],d.lang):"";
  const access=url?'<a class="atz-complementary-access" href="'+prefix+url+'">'+e(action)+'</a>':'<details class="atz-complementary-more"><summary class="atz-complementary-access">'+e(action)+'</summary><p>'+e(more)+'</p></details>';
  return '<article class="atz-complementary-card'+(photo?' has-photo':'')+'" id="'+id+'" data-treatment="'+i+'">'+photo+'<div class="atz-complementary-copy"><h3>'+e(h)+'</h3><p>'+e(p)+'</p>'+access+'</div></article>';
 };
 const groups=d.groups.map(([h,p],i)=>'<section class="atz-complementary-group" aria-labelledby="atz-complementary-group-'+i+'"><div class="atz-complementary-group-head"><div class="atz-catalog-index" aria-hidden="true">0'+(i+1)+'</div><div><h2 id="atz-complementary-group-'+i+'">'+e(h)+'</h2><p>'+e(p)+'</p></div></div><div class="atz-complementary-grid'+(i===2?' is-wide':'')+'">'+d.cards.slice(i*2,i*2+2).map((x,j)=>card(x,i*2+j)).join("")+'</div></section>').join("");
 const main='<main id="content" tabindex="-1"><div class="soft"><div class="wrap interior-title"><h1 class="atz-complementary-title">'+e(d.hero[0])+' <span>'+e(d.hero[1])+'</span></h1></div></div><section class="wrap section atz-complementary" data-editorial-status="pending-clinical-review"><span id="o-tratamientos-01" class="atz-legacy-anchor" aria-hidden="true"></span><div class="atz-complementary-intro" id="o-tratamientos-02"><div><p class="atz-complementary-kicker">APEL ORTODONCIA</p><h2><span>'+e(d.intro[0])+'</span> <strong>'+e(d.intro[1])+'</strong></h2></div><p>'+e(d.intro[2])+'</p></div>'+groups+'<section class="atz-editorial-cta atz-complementary-cta"><div><h2>'+e(d.cta[0])+'</h2><p>'+e(d.cta[1])+'</p><p class="atz-education-note" id="review">'+e(d.note)+'</p></div><a class="button" href="'+prefix+d.cta[3]+'">'+e(d.cta[2])+'</a></section></section></main>';
 return html.replace(old,main).replace(/<title>[^<]*<\/title>/,'<title>'+e(d.title)+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+e(d.description)+'">');
}
const root=process.argv[2];if(!root)throw Error("Pass generated site root");
const d=JSON.parse(fs.readFileSync(new URL('./complementary-editorial.json',import.meta.url),'utf8'));
for(const [i,p] of Object.keys(d.archiveTrace).entries()){const f=path.join(root,p);fs.writeFileSync(f,renderComplementary(fs.readFileSync(f,'utf8'),d.locales[i]));}
