import fs from 'node:fs';
import path from 'node:path';

function enrichStart(html,d){
 const e=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const prefix="/apel-ortodoncia/";
 const old=html.match(/<article class="reader">([\s\S]*?)<\/article>/);
 if(!old)throw Error("Starting treatment source missing");
 const trace=[...old[1].matchAll(/data-apel-block="([^"]+)"/g)].map(x=>x[1]);
 if(trace.length!==8)throw Error("Unexpected original trace count "+trace.length);
 const hero='<div class="patient-hero" data-hero-image="apel-hero-dr-apel-consulta-ortodoncia.webp"><div class="wrap interior-title"><h1>'+e(d.h1)+'</h1><a class="button" href="'+prefix+d.contact+'">'+e(d.cta)+'</a></div></div>';
 const list=d.steps.map(([h,t],i)=>'<li class="atz-start-step" data-start-step="'+(i+1)+'"><span class="atz-start-number" aria-hidden="true">'+String(i+1).padStart(2,"0")+'</span><div><h3>'+e(h)+'</h3><p>'+e(t)+'</p></div></li>').join("");
 const prep='<section class="atz-start-prep"><h2>'+e(d.prepTitle)+'</h2><p>'+e(d.prepIntro)+'</p><ul>'+d.prep.map(x=>'<li>'+e(x)+'</li>').join("")+'</ul></section>';
 const faq='<section class="atz-editorial-section atz-treatment-faq"><h2>'+e(d.faqTitle)+'</h2>'+d.faq.map(([q,t])=>'<details class="atz-treatment-question"><summary>'+e(q)+'</summary><p>'+e(t)+'</p></details>').join("")+'</section>';
 const cta='<section class="atz-editorial-cta"><h2>'+e(d.endTitle)+'</h2><p>'+e(d.endText)+'</p><div class="action-row"><a class="button" href="'+prefix+d.contact+'">'+e(d.cta)+'</a><a class="button secondary" href="tel:+50322439979">'+e(d.call)+'</a></div><p class="atz-education-note" id="review">'+e(d.note)+'</p></section>';
 const article='<article class="reader atz-editorial-treatment atz-start-article" data-editorial-status="pending-clinical-review"><span id="o-inicio-tratamiento-01" class="atz-legacy-detail-anchor" aria-hidden="true"></span><span id="o-inicio-tratamiento-02" class="atz-legacy-detail-anchor" aria-hidden="true"></span><section class="atz-start-intro"><h2>'+e(d.introTitle)+'</h2><p>'+e(d.intro)+'</p></section><section class="atz-start-process"><h2>'+e(d.stepsTitle)+'</h2><ol class="atz-start-steps">'+list+'</ol></section>'+faq+cta+'</article>';
 const related='<nav class="atz-start-related" aria-label="'+e(d.relatedTitle)+'"><h2>'+e(d.relatedTitle)+'</h2><ul class="link-list atz-context-links">'+d.related.map(([h,u])=>'<li><a href="'+prefix+u+'">'+e(h)+'<span class="atz-context-chevron" aria-hidden="true"></span></a></li>').join("")+'</ul></nav>';
 const main='<main id="content" tabindex="-1">'+hero+'<div class="wrap reading-section atz-start-layout">'+article+'<aside class="atz-start-sidebar">'+prep+related+'</aside></div></main>';
 const result=html.replace(/<main\b[\s\S]*?<\/main>/,main).replace(/<title>[\s\S]*?<\/title>/,'<title>'+e(d.title)+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+e(d.description)+'">');
 return {html:result,trace};
}

const root=process.argv[2];if(!root)throw Error('Pass generated site root');
const d=JSON.parse(fs.readFileSync(new URL('./starting-treatment-editorial.json',import.meta.url),'utf8'));
for(const [i,p] of Object.keys(d.archiveTrace).entries()){const f=path.join(root,p);fs.writeFileSync(f,enrichStart(fs.readFileSync(f,'utf8'),d.locales[i]).html);}
