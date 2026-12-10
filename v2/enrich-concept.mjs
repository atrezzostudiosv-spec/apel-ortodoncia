// Apply approved concept editorial after a fresh private build.
import fs from 'node:fs';
import path from 'node:path';

function updateConcept(html,d){
 const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const prefix="/apel-ortodoncia/";
 const link=n=>'<a href="'+prefix+d.links[n][1]+'">'+esc(d.links[n][0])+'</a>';
 const archive=html.match(/<article class="reader">([\s\S]*?)<\/article>/);
 if(!archive)throw Error("concept source not found");
 const oldIds=[...archive[1].matchAll(/data-apel-block="([^"]+)"/g)].map(m=>m[1]);
 if(oldIds.length!==4)throw Error("unexpected original trace count");
 const sections=d.sections.map(([h,p],i)=>{
  let extras="";
  if(i===1) extras='<figure class="atz-concept-image-slot" data-image-slot="apel-010-ortodoncia-planificacion-digital-mordida.webp"><img src="'+prefix+'assets/media/apel-010-ortodoncia-planificacion-digital-mordida.webp" alt="'+esc(d.interiorAlt)+'" width="1254" height="1254" loading="lazy" decoding="async"></figure>';
  if(i===2) extras='<p class="atz-concept-related">'+link(2)+'</p>';
  if(i===3) extras='<p class="atz-concept-related">'+link(0)+' <span aria-hidden="true">·</span> '+link(1)+'</p>';
  if(i===4) extras='<p class="atz-concept-related">'+link(3)+'</p>';
  return '<section class="atz-editorial-section" data-concept-section="'+i+'"><h2>'+esc(h)+'</h2><p>'+esc(p)+'</p>'+extras+'</section>';
 }).join("");
 const faqs='<section class="atz-editorial-section atz-treatment-faq"><h2>'+esc(d.faqTitle)+'</h2>'+d.faq.map(([q,v])=>'<details class="atz-treatment-question"><summary>'+esc(q)+'</summary><p>'+esc(v)+'</p></details>').join("")+'</section>';
 const cta='<section class="atz-editorial-cta"><h2>'+esc(d.ctaTitle)+'</h2><p>'+esc(d.ctaText)+'</p><a class="button" href="'+prefix+d.contact+'">'+esc(d.cta)+'</a><p class="atz-education-note" id="review">'+esc(d.note)+'</p></section>';
 const article='<article class="reader atz-editorial-treatment atz-concept-article" data-editorial-status="pending-clinical-review"><span id="o-concepto-01" class="atz-legacy-detail-anchor" aria-hidden="true"></span><span id="o-concepto-02" class="atz-legacy-detail-anchor" aria-hidden="true"></span><p class="atz-concept-lead">'+esc(d.intro)+'</p>'+sections+faqs+cta+'</article>';
 let result=html.replace(/<title>[\s\S]*?<\/title>/,'<title>'+esc(d.title)+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(d.description)+'">').replace(/<h1>[\s\S]*?<\/h1>/,'<h1>'+esc(d.h1)+'</h1>').replace(archive[0],article).replace('article-layout treatment-reading"','article-layout treatment-reading atz-concept-reading"');
 result=result.replace(/(<div class="treatment-cover">[\s\S]*?<a href="[^"]+" class=button>)[^<]+<\/a>/,"$1"+esc(d.heroCta)+"</a>");
 return {html:result,trace:oldIds};
}

const root=process.argv[2];if(!root)throw Error('Pass generated site root');
const d=JSON.parse(fs.readFileSync(new URL('./concept-editorial.json',import.meta.url),'utf8'));
for(const [i,p] of Object.keys(d.archiveTrace).entries()){const f=path.join(root,p);fs.writeFileSync(f,updateConcept(fs.readFileSync(f,'utf8'),d.locales[i]).html);}
