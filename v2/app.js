/* APEL Design in Motion v6 — viewport-triggered editorial cascade, stable first screen.
   Discover after layout enhancement and refresh after fonts/images settle.
   Only below-screen content is prepared; never move reading anchors. */
function initApelMotion(){
 const root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const main=document.querySelector('main');
 if(!main||!('IntersectionObserver' in window)||reduced.matches)return;
 const portal=main.classList.contains('portal-grid');
 const protectedArea='[hidden],[aria-hidden="true"],aside,form,dialog,details,iframe,.ats2,.ss03,[data-atz-id="ATZ-SEC-004"],[data-atz-id="ATZ-SEC-007"],.atz-andre-nav,.atz-context-index,.atz-context-links,.studio-controls,.brace-studio,.atz-transition-layer,.apel-brand-reveal,.notice,.review-status,.aof-bottom';
 const cardSelector='.atz-dental-person,.atz-dental-family,.atz-home-treatment-card,.atz-home-patient-grid>a,.atz-home-steps>li,.atz-treatment-card,.atz-team-person,.team-member,.cw-doctor-card,.atz-patient-grid>a,.atz-complementary-card,.atz-six-card,.atz-home-clinic-photos>figure,.picture-list>figure,.ag-welcome>figure,.ag-clinical>figure,.carewell-services-grid>li';
 const textSelector='h2,h3,h4,p,figure,blockquote,.action-row,.atz-editorial-section>ul,.atz-editorial-section>ol,.atz-andre-entries>ul,.atz-andre-entries>ol,.reader>ul,.reader>ol';
 const heroSelector='.atz-clinic-hero,.carewell-hero,.cw-page-hero,.interior-title,.treatment-cover,.profile-cover,.patient-hero';
 const items=new Map(),pending=new Set(),active=new Map(),finished=new WeakSet();
 const introUntil=new WeakMap();
 let observer,gate,stopped=false,started=false,frame=0;
 const height=()=>Math.min(window.innerHeight||Infinity,root.clientHeight||Infinity,window.visualViewport?.height||Infinity);
 // Require meaningful exposure, not just a sliver at the bottom of the screen.
 // Cap the requirement by viewport height for tall editorial cards/photos.
 function inRevealZone(r,kind){
  const viewport=height();
  const header=document.querySelector('.unit-header');
  const top=Math.max(0,Math.min(viewport*.25,header?.getBoundingClientRect().bottom||0));
  const visible=Math.max(0,Math.min(r.bottom,viewport)-Math.max(r.top,top));
  const tall=kind==='card'||kind==='photo';
  const required=Math.min(r.height*(tall?.36:.68),viewport*(tall?.27:.16));
  return r.top<=viewport*(tall?.83:.79)&&visible>=required;
 }
 function firstHero(){
  const title=main.querySelector('h1');
  return title?.closest(heroSelector)||null;
 }
 function discover(){
  const hero=firstHero();
  const found=new Map();
  function add(el,kind){
   if(!el||!el.isConnected||found.has(el)||el.closest(protectedArea)||hero?.contains(el)||el.matches('h1'))return;
   if(el.closest('nav')&&!el.closest('.atz-home-patient-grid'))return;
   if(el.querySelector('form,iframe,dialog,canvas'))return;
   if(!el.getClientRects().length)return;
   const style=getComputedStyle(el);
   if(style.position==='sticky'||style.position==='fixed'||style.visibility==='hidden')return;
   found.set(el,{kind});
  }
  if(portal){
   for(const node of main.querySelectorAll('.portal-entry .portal-photo,.portal-entry .portal-brand,.portal-entry .portal-description,.portal-entry .portal-action'))add(node,node.matches('.portal-photo')?'photo':'text');
  }else{
   for(const node of main.querySelectorAll(cardSelector)){
    if(node.parentElement?.closest(cardSelector))continue;
    add(node,'card');
   }
   for(const node of main.querySelectorAll(textSelector)){
    if(node.closest(cardSelector)||node.parentElement?.closest('figure,blockquote,.action-row'))continue;
    if(node.matches('p')&&(!node.textContent.trim()||node.closest('li,dd,dt')))continue;
    // Recognize a section eyebrow, title and first descriptive paragraph.
    const group=node.parentElement;
    const title=group?.querySelector(':scope > h2');
    const intro=title&&node.closest('section')&&
     (node===title||node===title.previousElementSibling&&node.matches('p')||node===title.nextElementSibling&&node.matches('p'));
    add(node,node.matches('figure')?'photo':intro?'intro':'text');
   }
   document.querySelectorAll('footer .apel-ortho-footer-grid>*,footer .foot-grid>*').forEach(node=>add(node,'card'));
  }
  // Profile continuity and treatment anchors use the unmodified layout
  // rectangles. Fade in there, without any translate on the reading body.
  const reading=!!main.querySelector('.atz-andre-editorial,.atz-context-layout,.atz-treatment-detail');
  let count=0,mainCount=0;
  const viewport=height();
  for(const [el,item] of found){
   if(items.has(el)||finished.has(el))continue;
   if([...found.keys()].some(parent=>parent!==el&&parent.contains(el)))continue;
   const r=el.getBoundingClientRect();
   if(r.height<=0)continue;
   items.set(el,{...item,kind:reading&&main.contains(el)?'reading':item.kind});
   // Do not fade already visible nodes, even on a deep-linked entry.
   if(r.top<viewport+12||r.bottom<=0){finished.add(el);continue;}
   pending.add(el);el.dataset.apelMotionPending=items.get(el).kind;
   observer.observe(el);
   count++;if(main.contains(el))mainCount++;
  }
  root.dataset.apelMotionEligible=String(pending.size+active.size);
  root.dataset.apelMotionCandidates=String(items.size);
  root.dataset.apelMotionMainCandidates=String([...items.keys()].filter(e=>main.contains(e)).length);
  root.dataset.apelMotionArmed=String(Number(root.dataset.apelMotionArmed||0)+count);
  root.dataset.apelMotionMainArmed=String(Number(root.dataset.apelMotionMainArmed||0)+mainCount);
 }
 function clear(el){
  const task=active.get(el);
  if(task){clearTimeout(task.timer);el.removeEventListener('animationend',task.finish);el.removeEventListener('animationcancel',task.finish);active.delete(el);}
  pending.delete(el);observer?.unobserve(el);
  delete el.dataset.apelMotionPending;delete el.dataset.apelMotion;
  el.style.removeProperty('--apel-motion-delay');
 }
 function show(el,delay=0){
  if(stopped||finished.has(el)||!pending.has(el))return;
  const r=el.getBoundingClientRect(),item=items.get(el);
  if(!item||!inRevealZone(r,item.kind))return;
  finished.add(el);
  const wasPrepared=Number(getComputedStyle(el).opacity)<.95;
  clear(el);
  if(!wasPrepared||!item||reduced.matches||el.contains(document.activeElement)||r.bottom<=0)return;
  el.style.setProperty('--apel-motion-delay',delay+'ms');
  const finish=e=>{if(e.target===el&&e.animationName.startsWith('apelMotion'))clear(el);};
  el.addEventListener('animationend',finish);el.addEventListener('animationcancel',finish);
  active.set(el,{finish,timer:setTimeout(()=>clear(el),delay+1400)});
  el.dataset.apelMotion=item.kind;
 }
 function checkVisible(){
  frame=0;if(stopped)return;
  // Batch all eligible elements in one frame; observer callback order must
  // not decide which card comes first. Use actual responsive row geometry.
  const ready=[];
  for(const el of pending){
   if(!el.isConnected){clear(el);continue;}
   const r=el.getBoundingClientRect(),kind=items.get(el)?.kind;
   if(r.bottom<=0){finished.add(el);clear(el);}
   else if(kind&&inRevealZone(r,kind))ready.push({el,r,kind});
  }
  for(const el of active.keys()){
   if(!el.isConnected||el.getBoundingClientRect().bottom<=0)clear(el);
  }
  const now=performance.now(),narrow=innerWidth<=680;
  const introGroups=new Map(),cardGroups=new Map();
  for(const entry of ready){
   const {el,kind}=entry;
   const groups=kind==='intro'?introGroups:kind==='card'?cardGroups:null;
   if(!groups){show(el);continue;}
   const group=el.parentElement;
   if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push(entry);
  }
  for(const group of introGroups.values()){
   group.sort((a,b)=>a.r.top-b.r.top);
   group.forEach(({el},i)=>{
    const delay=Math.min(i*95,190);
    show(el,delay);
    const section=el.closest('section');
    if(section)introUntil.set(section,now+delay+180);
   });
  }
  for(const group of cardGroups.values()){
   const rows=[];
   group.sort((a,b)=>a.r.top-b.r.top||a.r.left-b.r.left);
   for(const entry of group){
    const row=rows.find(row=>Math.abs(row[0].r.top-entry.r.top)<=24);
    if(row)row.push(entry);else rows.push([entry]);
   }
   for(const row of rows){
    row.sort((a,b)=>a.r.left-b.r.left);
    row.forEach(({el},i)=>{
     const section=el.closest('section');
     // A short handoff from a just-entered heading, never a long queue.
     const lead=Math.min(narrow?90:180,Math.max(0,(introUntil.get(section)||0)-now));
     const delay=Math.round(lead+Math.min(i*(narrow?100:145),narrow?100:435));
     show(el,delay);
    });
   }
  }
 }
 function onScroll(){if(!frame)frame=requestAnimationFrame(checkVisible);}
 function refresh(){if(!stopped&&started){discover();onScroll();}}
 function start(){
  if(stopped||started||reduced.matches)return;
  started=true;gate?.disconnect();
  observer=new IntersectionObserver(onScroll,{threshold:[0,.15,.25,.36,.5,.68,.85,1],rootMargin:'0px'});
  discover();
  root.dataset.apelMotionReady='true';root.dataset.apelMotionVersion='6';
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',refresh,{passive:true});
  window.visualViewport?.addEventListener('resize',onScroll,{passive:true});
  if(document.readyState!=='complete')addEventListener('load',refresh,{once:true});
  document.fonts?.ready.then(refresh).catch(()=>{});
 }
 function stop(){
  stopped=true;observer?.disconnect();gate?.disconnect();
  if(frame)cancelAnimationFrame(frame);
  removeEventListener('scroll',onScroll);removeEventListener('resize',refresh);
  window.visualViewport?.removeEventListener('resize',onScroll);
  delete root.dataset.apelMotionReady;
  for(const el of items.keys())clear(el);
 }
 function showTarget(target){
  if(!target||target===document.body||target===root)return;
  for(const el of items.keys())if(el===target||el.contains(target)||target.contains(el)){
   finished.add(el);clear(el);
  }
 }
 document.addEventListener('focusin',e=>showTarget(e.target));
 function hashTarget(){try{if(location.hash)showTarget(document.getElementById(decodeURIComponent(location.hash.slice(1))));}catch(_){}}
 addEventListener('hashchange',hashTarget);
 const onReduced=e=>{if(e.matches)stop();};
 if(reduced.addEventListener)reduced.addEventListener('change',onReduced);else reduced.addListener?.(onReduced);
 addEventListener('pageshow',e=>{if(e.persisted)stop();});
 const begin=()=>{start();hashTarget();};
 if(portal&&root.classList.contains('apel-welcome')){
  gate=new MutationObserver(()=>{if(!root.classList.contains('apel-welcome'))begin();});
  gate.observe(root,{attributes:true,attributeFilter:['class']});
  setTimeout(begin,3200);
 }else begin();
}
// Initialize after all synchronous DOM transformations, with layout available.
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(initApelMotion),{once:true});
else requestAnimationFrame(initApelMotion);

// Shared unit utility bar: use the same social links as the entry portal.
for (const utility of document.querySelectorAll('.unit-header .site-utility')) {
  const legacy=utility.querySelector(':scope > .portal-back');
  if (!legacy || utility.querySelector(':scope > .unit-social')) continue;
  const social=document.createElement('nav');
  social.className='portal-social unit-social';
  social.setAttribute('aria-label',({es:'Redes sociales',en:'Social media',de:'Soziale Medien'})[document.documentElement.lang]||'Redes sociales');
  social.innerHTML="<a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a>";
  legacy.replaceWith(social);
}

const modules = {
  'ATZ-SEC-004': './library/secciones/ATZ-SEC-004.js',
  'ATZ-SEC-007': './library/secciones/ATZ-SEC-007.js',
};

for (const [id, file] of Object.entries(modules)) {
  const element = document.querySelector(`[data-atz-id="${id}"]`);
  if (!element) continue;
  import(file).then(({ mount }) => {
    if (id !== 'ATZ-SEC-004') return mount(element);
    const narrow = matchMedia('(max-width: 760px)');
    const scene = mount(element, { reduced: narrow.matches });
    narrow.addEventListener('change', event => scene.setReduced(event.matches));
    return scene;
  }).catch(error => {
    console.error(`APEL: ${id}`, error);
  });
}

// Mark only navigable HTML routes within this deployment. The original engine
// retains its own same-document, modifier-key, download and reduced-motion guards.
const siteRoot = new URL('../', import.meta.url);

// Orthodontics only — shared footer for the published legacy pages.
// New source builds already emit the same markup, so no replacement is needed.
if (document.querySelector('.unit-header-o')) {
  const footer = document.querySelector('footer.foot:not(.apel-ortho-footer)');
  if (footer) {
    const templates = {"es":"<footer class=\"foot apel-ortho-footer\"><div class=\"wrap apel-ortho-footer-grid\"><div class=\"aof-brand\"><a class=\"aof-logo\" href=\"/apel-ortodoncia/ortodoncia/\" aria-label=\"APEL Ortodoncia\"><img src=\"/apel-ortodoncia/assets/media/o-logo.png\" alt=\"APEL Ortodoncia\" width=\"231\" height=\"52\" loading=\"lazy\" decoding=\"async\"></a><p>Ortodoncia y ortopedia maxilofacial en San Salvador.</p><nav class=\"portal-social aof-social\" aria-label=\"Redes sociales\"><a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a></nav></div><section class=\"aof-explore\"><h2>Explora APEL</h2><nav aria-label=\"Explora APEL\"><ul><li><a href=\"/apel-ortodoncia/ortodoncia/tratamientos/concepto/\">Concepto de tratamiento</a></li><li><a href=\"/apel-ortodoncia/ortodoncia/tratamientos/aparatos/\">Tipos de aparatos</a></li><li><a href=\"/apel-ortodoncia/ortodoncia/tratamientos/alineadores/\">Alineadores</a></li><li><a href=\"/apel-ortodoncia/ortodoncia/doctores-apel/\">Los doctores Apel</a></li><li><a href=\"/apel-ortodoncia/ortodoncia/pacientes/preguntas-frecuentes/\">Preguntas frecuentes</a></li><li><a href=\"/apel-ortodoncia/ortodoncia/pacientes/sos/\">SOS</a></li></ul></nav></section><section class=\"aof-contact\"><h2>Contacto</h2><dl><div><dt>Teléfono</dt><dd><a href=\"tel:+50322439979\">2243-9979</a></dd></div><div><dt>Celular</dt><dd><a href=\"tel:+50360061230\">6006-1230</a></dd></div><div><dt>Correo electrónico</dt><dd><a class=\"aof-email\" href=\"mailto:apelortodoncia@doctor.com\">apelortodoncia@doctor.com</a></dd></div></dl><a class=\"aof-book\" href=\"/apel-ortodoncia/ortodoncia/contacto/\">Reserva tu cita</a></section><section class=\"aof-visit\"><h2>Visítanos</h2><address>Av. La Capilla N.º 317, Col. San Benito, San Salvador, El Salvador.</address><a class=\"aof-map\" href=\"https://www.google.com/maps/d/viewer?mid=1TqW2blKYsZxTPWCrVBunQ0Uk4zs\" target=\"_blank\" rel=\"noopener noreferrer\">Cómo llegar</a><h3>Horario de atención</h3><dl class=\"aof-hours\"><div><dt>Lunes a viernes</dt><dd>8:00 a. m. – 12:00 m.<br>2:00 p. m. – 6:00 p. m.</dd></div><div><dt>Sábados</dt><dd>8:00 a. m. – 12:00 m.</dd></div></dl></section></div><div class=\"aof-bottom\"><div class=\"wrap aof-bottom-inner\"><span>© APEL Ortodoncia</span><nav aria-label=\"Política de privacidad\"><a href=\"/apel-ortodoncia/ortodoncia/privacidad/\">Política de privacidad</a><a href=\"/apel-ortodoncia/dental/\">APEL Dental</a><a href=\"/apel-ortodoncia/\">Volver al portal</a></nav></div></div></footer>","en":"<footer class=\"foot apel-ortho-footer\"><div class=\"wrap apel-ortho-footer-grid\"><div class=\"aof-brand\"><a class=\"aof-logo\" href=\"/apel-ortodoncia/en/orthodontics/\" aria-label=\"APEL Ortodoncia\"><img src=\"/apel-ortodoncia/assets/media/o-logo.png\" alt=\"APEL Ortodoncia\" width=\"231\" height=\"52\" loading=\"lazy\" decoding=\"async\"></a><p>Orthodontics and maxillofacial orthopedics in San Salvador.</p><nav class=\"portal-social aof-social\" aria-label=\"Social media\"><a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a></nav></div><section class=\"aof-explore\"><h2>Explore APEL</h2><nav aria-label=\"Explore APEL\"><ul><li><a href=\"/apel-ortodoncia/en/orthodontics/treatments/concept/\">Treatment concept</a></li><li><a href=\"/apel-ortodoncia/en/orthodontics/treatments/appliances/\">Types of appliances</a></li><li><a href=\"/apel-ortodoncia/en/orthodontics/treatments/aligners/\">Aligners</a></li><li><a href=\"/apel-ortodoncia/en/orthodontics/apel-doctors/\">The Apel doctors</a></li><li><a href=\"/apel-ortodoncia/en/orthodontics/patients/faq/\">Frequently asked questions</a></li><li><a href=\"/apel-ortodoncia/en/orthodontics/patients/sos/\">SOS</a></li></ul></nav></section><section class=\"aof-contact\"><h2>Contact</h2><dl><div><dt>Phone</dt><dd><a href=\"tel:+50322439979\">2243-9979</a></dd></div><div><dt>Mobile</dt><dd><a href=\"tel:+50360061230\">6006-1230</a></dd></div><div><dt>Email</dt><dd><a class=\"aof-email\" href=\"mailto:apelortodoncia@doctor.com\">apelortodoncia@doctor.com</a></dd></div></dl><a class=\"aof-book\" href=\"/apel-ortodoncia/en/orthodontics/contact/\">Request an appointment</a></section><section class=\"aof-visit\"><h2>Visit us</h2><address>Av. La Capilla N.º 317, Col. San Benito, San Salvador, El Salvador.</address><a class=\"aof-map\" href=\"https://www.google.com/maps/d/viewer?mid=1TqW2blKYsZxTPWCrVBunQ0Uk4zs\" target=\"_blank\" rel=\"noopener noreferrer\">Get directions</a><h3>Opening hours</h3><dl class=\"aof-hours\"><div><dt>Monday to Friday</dt><dd>8:00 am – 12:00 noon<br>2:00 pm – 6:00 pm</dd></div><div><dt>Saturday</dt><dd>8:00 am – 12:00 noon</dd></div></dl></section></div><div class=\"aof-bottom\"><div class=\"wrap aof-bottom-inner\"><span>© APEL Ortodoncia</span><nav aria-label=\"Privacy policy\"><a href=\"/apel-ortodoncia/en/orthodontics/privacy/\">Privacy policy</a><a href=\"/apel-ortodoncia/en/dental/\">APEL Dental</a><a href=\"/apel-ortodoncia/en/\">Return to portal</a></nav></div></div></footer>","de":"<footer class=\"foot apel-ortho-footer\"><div class=\"wrap apel-ortho-footer-grid\"><div class=\"aof-brand\"><a class=\"aof-logo\" href=\"/apel-ortodoncia/de/kieferorthopaedie/\" aria-label=\"APEL Ortodoncia\"><img src=\"/apel-ortodoncia/assets/media/o-logo.png\" alt=\"APEL Ortodoncia\" width=\"231\" height=\"52\" loading=\"lazy\" decoding=\"async\"></a><p>Kieferorthopädie und dentofaziale Orthopädie in San Salvador.</p><nav class=\"portal-social aof-social\" aria-label=\"Soziale Medien\"><a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a></nav></div><section class=\"aof-explore\"><h2>APEL entdecken</h2><nav aria-label=\"APEL entdecken\"><ul><li><a href=\"/apel-ortodoncia/de/kieferorthopaedie/behandlungen/konzept/\">Behandlungskonzept</a></li><li><a href=\"/apel-ortodoncia/de/kieferorthopaedie/behandlungen/apparaturen/\">Arten von Apparaturen</a></li><li><a href=\"/apel-ortodoncia/de/kieferorthopaedie/behandlungen/aligner/\">Aligner</a></li><li><a href=\"/apel-ortodoncia/de/kieferorthopaedie/apel-aerzte/\">Die Ärzte Apel</a></li><li><a href=\"/apel-ortodoncia/de/kieferorthopaedie/patienten/faq/\">Häufig gestellte Fragen</a></li><li><a href=\"/apel-ortodoncia/de/kieferorthopaedie/patienten/sos/\">SOS</a></li></ul></nav></section><section class=\"aof-contact\"><h2>Kontakt</h2><dl><div><dt>Telefon</dt><dd><a href=\"tel:+50322439979\">2243-9979</a></dd></div><div><dt>Mobiltelefon</dt><dd><a href=\"tel:+50360061230\">6006-1230</a></dd></div><div><dt>E-Mail</dt><dd><a class=\"aof-email\" href=\"mailto:apelortodoncia@doctor.com\">apelortodoncia@doctor.com</a></dd></div></dl><a class=\"aof-book\" href=\"/apel-ortodoncia/de/kieferorthopaedie/kontakt/\">Termin anfragen</a></section><section class=\"aof-visit\"><h2>Besuchen Sie uns</h2><address>Av. La Capilla N.º 317, Col. San Benito, San Salvador, El Salvador.</address><a class=\"aof-map\" href=\"https://www.google.com/maps/d/viewer?mid=1TqW2blKYsZxTPWCrVBunQ0Uk4zs\" target=\"_blank\" rel=\"noopener noreferrer\">Anfahrt</a><h3>Sprechzeiten</h3><dl class=\"aof-hours\"><div><dt>Montag bis Freitag</dt><dd>8:00 – 12:00 Uhr<br>14:00 – 18:00 Uhr</dd></div><div><dt>Samstag</dt><dd>8:00 – 12:00 Uhr</dd></div></dl></section></div><div class=\"aof-bottom\"><div class=\"wrap aof-bottom-inner\"><span>© APEL Ortodoncia</span><nav aria-label=\"Datenschutz\"><a href=\"/apel-ortodoncia/de/kieferorthopaedie/datenschutz/\">Datenschutz</a><a href=\"/apel-ortodoncia/de/dental/\">APEL Dental</a><a href=\"/apel-ortodoncia/de/\">Zurück zum Portal</a></nav></div></div></footer>"};
    const html = templates[document.documentElement.lang] || templates.es;
    const template = document.createElement('template');
    template.innerHTML = html.replaceAll('/apel-ortodoncia/', siteRoot.pathname);
    footer.replaceWith(template.content.firstElementChild);
  }
}
// Dental institutional footer — native fallback in source build.
if (document.querySelector('.unit-header-d')) {
  const footer = document.querySelector('footer.foot:not(.apel-dental-footer)');
  if (footer) {
    const templates = {"es":"<footer id=\"footer\" class=\"foot apel-ortho-footer apel-dental-footer\"><div class=\"wrap apel-ortho-footer-grid\"><div class=\"aof-brand\"><a class=\"aof-logo\" href=\"/apel-ortodoncia/dental/\" aria-label=\"APEL Dental\"><img src=\"/apel-ortodoncia/assets/media/d-logo.png\" alt=\"APEL Dental\" width=\"316\" height=\"77\" loading=\"lazy\" decoding=\"async\"></a><p>Odontología integral para toda la familia en San Salvador.</p><nav class=\"portal-social aof-social\" aria-label=\"Redes sociales\"><a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a></nav></div><section class=\"aof-explore\"><h2>Tratamientos dentales</h2><nav aria-label=\"Tratamientos dentales\"><ul><li><a href=\"/apel-ortodoncia/dental/tratamientos/\">Tratamientos dentales</a></li><li><a href=\"/apel-ortodoncia/dental/tratamientos/limpieza-dental/\">Limpieza dental</a></li><li><a href=\"/apel-ortodoncia/dental/tratamientos/blanqueamiento/\">Blanqueamiento dental</a></li><li><a href=\"/apel-ortodoncia/dental/tratamientos/implantes/\">Implantes dentales</a></li><li><a href=\"/apel-ortodoncia/dental/tratamientos/odontologia-infantil/\">Odontología infantil</a></li></ul></nav></section><section class=\"aof-explore aof-care\"><h2>La clínica</h2><nav aria-label=\"La clínica\"><ul><li><a href=\"/apel-ortodoncia/dental/clinica/\">Conoce APEL Dental</a></li><li><a href=\"/apel-ortodoncia/dental/especialistas/\">Nuestros especialistas</a></li><li><a href=\"/apel-ortodoncia/dental/clinica/galeria/\">Galería</a></li><li><a href=\"/apel-ortodoncia/dental/contacto/\">Contacto</a></li></ul></nav></section><section class=\"aof-contact\"><h2>Contacto y citas</h2><dl><div><dt>Teléfono</dt><dd><a href=\"tel:+50322439979\">2243-9979</a></dd></div><div><dt>Celular</dt><dd><a href=\"tel:+50360061230\">6006-1230</a></dd></div><div><dt>Ubicación</dt><dd>San Salvador, El Salvador</dd></div></dl><a class=\"aof-book\" href=\"/apel-ortodoncia/dental/citas/\">Información para citas</a></section></div><div class=\"aof-bottom\"><div class=\"wrap aof-bottom-inner\"><span>© APEL Dental</span><nav aria-label=\"Política de privacidad\"><a href=\"/apel-ortodoncia/dental/privacidad/\">Política de privacidad</a><a href=\"/apel-ortodoncia/ortodoncia/\">APEL Ortodoncia</a><a href=\"/apel-ortodoncia/\">Volver al portal</a></nav></div></div></footer>","en":"<footer id=\"footer\" class=\"foot apel-ortho-footer apel-dental-footer\"><div class=\"wrap apel-ortho-footer-grid\"><div class=\"aof-brand\"><a class=\"aof-logo\" href=\"/apel-ortodoncia/en/dental/\" aria-label=\"APEL Dental\"><img src=\"/apel-ortodoncia/assets/media/d-logo.png\" alt=\"APEL Dental\" width=\"316\" height=\"77\" loading=\"lazy\" decoding=\"async\"></a><p>Comprehensive family dental care in San Salvador.</p><nav class=\"portal-social aof-social\" aria-label=\"Social media\"><a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a></nav></div><section class=\"aof-explore\"><h2>Dental treatments</h2><nav aria-label=\"Dental treatments\"><ul><li><a href=\"/apel-ortodoncia/en/dental/treatments/\">Dental treatments</a></li><li><a href=\"/apel-ortodoncia/en/dental/treatments/dental-cleaning/\">Dental cleaning</a></li><li><a href=\"/apel-ortodoncia/en/dental/treatments/whitening/\">Teeth whitening</a></li><li><a href=\"/apel-ortodoncia/en/dental/treatments/implants/\">Dental implants</a></li><li><a href=\"/apel-ortodoncia/en/dental/treatments/pediatric-dentistry/\">Children's dentistry</a></li></ul></nav></section><section class=\"aof-explore aof-care\"><h2>The clinic</h2><nav aria-label=\"The clinic\"><ul><li><a href=\"/apel-ortodoncia/en/dental/clinic/\">Explore APEL Dental</a></li><li><a href=\"/apel-ortodoncia/en/dental/specialists/\">Our specialists</a></li><li><a href=\"/apel-ortodoncia/en/dental/clinic/gallery/\">Gallery</a></li><li><a href=\"/apel-ortodoncia/en/dental/contact/\">Contact</a></li></ul></nav></section><section class=\"aof-contact\"><h2>Contact and appointments</h2><dl><div><dt>Phone</dt><dd><a href=\"tel:+50322439979\">2243-9979</a></dd></div><div><dt>Mobile</dt><dd><a href=\"tel:+50360061230\">6006-1230</a></dd></div><div><dt>Location</dt><dd>San Salvador, El Salvador</dd></div></dl><a class=\"aof-book\" href=\"/apel-ortodoncia/en/dental/appointments/\">Appointment information</a></section></div><div class=\"aof-bottom\"><div class=\"wrap aof-bottom-inner\"><span>© APEL Dental</span><nav aria-label=\"Privacy policy\"><a href=\"/apel-ortodoncia/en/dental/privacy/\">Privacy policy</a><a href=\"/apel-ortodoncia/en/orthodontics/\">APEL Orthodontics</a><a href=\"/apel-ortodoncia/\">Return to portal</a></nav></div></div></footer>","de":"<footer id=\"footer\" class=\"foot apel-ortho-footer apel-dental-footer\"><div class=\"wrap apel-ortho-footer-grid\"><div class=\"aof-brand\"><a class=\"aof-logo\" href=\"/apel-ortodoncia/de/dental/\" aria-label=\"APEL Dental\"><img src=\"/apel-ortodoncia/assets/media/d-logo.png\" alt=\"APEL Dental\" width=\"316\" height=\"77\" loading=\"lazy\" decoding=\"async\"></a><p>Zahnmedizinische Versorgung für die ganze Familie in San Salvador.</p><nav class=\"portal-social aof-social\" aria-label=\"Soziale Medien\"><a href=\"https://www.facebook.com/ApelOrtodoncia\" aria-label=\"Facebook\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.6 1.6-1.6H17V3.8c-.7-.1-1.4-.2-2.1-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.7v8z\"/></svg></a><a href=\"https://www.instagram.com/apelortodoncia\" aria-label=\"Instagram\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"12\" cy=\"12\" r=\"4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"/><circle cx=\"17.2\" cy=\"6.9\" r=\"1\" fill=\"currentColor\"/></svg></a><a href=\"https://twitter.com/apelortodoncia\" aria-label=\"X (Twitter)\" target=\"_blank\" rel=\"noopener noreferrer\"><svg viewBox=\"0 0 24 24\" width=\"21\" height=\"21\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" d=\"M5 4h4.5l4 5.3L18 4h2l-5.6 6.7L21 20h-4.5l-4.4-5.9L7 20H5l6.2-7.3zm2.8 1.5 9.5 13h1.9l-9.5-13z\"/></svg></a></nav></div><section class=\"aof-explore\"><h2>Zahnärztliche Behandlungen</h2><nav aria-label=\"Zahnärztliche Behandlungen\"><ul><li><a href=\"/apel-ortodoncia/de/dental/behandlungen/\">Zahnärztliche Behandlungen</a></li><li><a href=\"/apel-ortodoncia/de/dental/behandlungen/zahnreinigung/\">Zahnreinigung</a></li><li><a href=\"/apel-ortodoncia/de/dental/behandlungen/bleaching/\">Zahnaufhellung</a></li><li><a href=\"/apel-ortodoncia/de/dental/behandlungen/implantate/\">Zahnimplantate</a></li><li><a href=\"/apel-ortodoncia/de/dental/behandlungen/kinderzahnheilkunde/\">Kinderzahnheilkunde</a></li></ul></nav></section><section class=\"aof-explore aof-care\"><h2>Die Praxis</h2><nav aria-label=\"Die Praxis\"><ul><li><a href=\"/apel-ortodoncia/de/dental/praxis/\">APEL Dental kennenlernen</a></li><li><a href=\"/apel-ortodoncia/de/dental/spezialisten/\">Unser Fachteam</a></li><li><a href=\"/apel-ortodoncia/de/dental/praxis/galerie/\">Galerie</a></li><li><a href=\"/apel-ortodoncia/de/dental/kontakt/\">Kontakt</a></li></ul></nav></section><section class=\"aof-contact\"><h2>Kontakt und Termine</h2><dl><div><dt>Telefon</dt><dd><a href=\"tel:+50322439979\">2243-9979</a></dd></div><div><dt>Mobil</dt><dd><a href=\"tel:+50360061230\">6006-1230</a></dd></div><div><dt>Standort</dt><dd>San Salvador, El Salvador</dd></div></dl><a class=\"aof-book\" href=\"/apel-ortodoncia/de/dental/termine/\">Informationen zu Terminen</a></section></div><div class=\"aof-bottom\"><div class=\"wrap aof-bottom-inner\"><span>© APEL Dental</span><nav aria-label=\"Datenschutz\"><a href=\"/apel-ortodoncia/de/dental/datenschutz/\">Datenschutz</a><a href=\"/apel-ortodoncia/de/kieferorthopaedie/\">APEL Kieferorthopädie</a><a href=\"/apel-ortodoncia/\">Zurück zum Portal</a></nav></div></div></footer>"};
    const fragment = document.createElement('template');
    fragment.innerHTML = (templates[document.documentElement.lang] || templates.es).replaceAll('/apel-ortodoncia/', siteRoot.pathname);
    footer.replaceWith(fragment.content.firstElementChild);
  }
}

for (const link of document.querySelectorAll('a[href]')) {
  let url;
  try { url = new URL(link.href, location.href); } catch { continue; }

 // Clarify the legacy service directory label without changing any URL.
 const complementaryLabels={es:"Tratamientos complementarios",en:"Complementary treatments",de:"Ergänzende Behandlungen"};
 const complementaryRoutes=new Set(["ortodoncia/tratamientos/","en/orthodontics/treatments/","de/kieferorthopaedie/behandlungen/"]);
 const legacyLabels=new Set(["Tratamientos de Ortodoncia","Orthodontic treatments","Kieferorthopädische Behandlungen"]);
 if(complementaryRoutes.has(url.pathname.slice(siteRoot.pathname.length).replace(/index\.html$/,""))){
   for(const node of link.childNodes){if(node.nodeType===3&&legacyLabels.has(node.textContent.trim()))node.textContent=complementaryLabels[document.documentElement.lang]||node.textContent;}
 }
  if (url.origin === siteRoot.origin &&
      url.pathname.startsWith(siteRoot.pathname) &&
      !url.pathname.startsWith(siteRoot.pathname + 'assets/') &&
      (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html'))) {
    link.dataset.atzLink = '';
    link.dataset.atzEffect = 'split';
  }
}

if (window.AtrezzoTransitions) {
  new window.AtrezzoTransitions({
    defaultEffect: 'split',
    coverColor: '#c0d72b',
    coverMs: 480,
    revealMs: 560,
    showLabel: false,
  });
}

// CareWell Gallery lightbox: original APEL images, native dialog and
// keyboard navigation; no external gallery/demo photos.
const gallery = document.querySelector('[data-gallery]');
if (gallery) {
  const dialog = gallery.querySelector('dialog');
  const photo = dialog.querySelector('img');
  const items = [...gallery.querySelectorAll('[data-gallery-photo]')];
  let trigger = null, active = 0;
  const labels = ({es:['Anterior','Siguiente'],en:['Previous','Next'],de:['Zurück','Weiter']})[document.documentElement.lang];
  function display(index) {
    active=(index+items.length)%items.length;
    const link=items[active];photo.src=link.href;photo.alt=link.querySelector('img').alt;
    counter.textContent=(active+1)+' / '+items.length;
    const caption=dialog.querySelector('.ag-view-caption');if(caption)caption.textContent=photo.alt;
  }
  const controls=document.createElement('div');controls.className='cw-gallery-controls';
  const prev=document.createElement('button');prev.type='button';prev.className='button secondary';prev.textContent=labels[0];prev.setAttribute('aria-label',labels[0]);
  const next=document.createElement('button');next.type='button';next.className='button secondary';next.textContent=labels[1];next.setAttribute('aria-label',labels[1]);
  const counter=document.createElement('span');counter.setAttribute('aria-live','polite');
  controls.append(prev,counter,next);dialog.append(controls);
  prev.addEventListener('click',()=>display(active-1));next.addEventListener('click',()=>display(active+1));
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();display(active+(event.key==='ArrowRight'?1:-1));}
  });
  gallery.addEventListener('click', event => {
    const anchor = event.target.closest('[data-gallery-photo]');
    if (!anchor || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trigger = anchor;display(items.indexOf(anchor));dialog.showModal();
  });
  dialog.addEventListener('close', () => trigger?.focus());
}

const studio = document.querySelector('[data-studio]');
if (studio) {
  const pieces = Array.from(studio.querySelectorAll('[data-piece]'));
  const choose = studio.querySelector('[data-piece-select]');
  const palette = studio.querySelector('[data-colour-select]');
  const diagram = studio.querySelector('svg');

  function setColour(piece) {
    piece.setAttribute('fill', palette.value);
  }

  choose.addEventListener('change', () => {
    palette.value = pieces[Number(choose.value)].getAttribute('fill');
  });
  palette.addEventListener('change', () => setColour(pieces[Number(choose.value)]));
  studio.querySelector('[data-apply-all]').addEventListener('click', () => pieces.forEach(setColour));
  studio.querySelector('[data-reset]').addEventListener('click', () => {
    palette.selectedIndex = 0;
    choose.selectedIndex = 0;
    pieces.forEach(setColour);
  });
  studio.querySelector('[data-export]').addEventListener('click', () => {
    const blob = new Blob([new XMLSerializer().serializeToString(diagram)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apel-ligas.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
}

// CareWell Navbar adaptation: compact sticky header, responsive disclosure,
// native submenu keyboard/touch controls, and fine-pointer desktop hover.
const nav = document.querySelector('.primary-navigation');
if (nav) {
  const header = nav.closest('.unit-header');
  const row = nav.closest('.header-row');
  const desktop = matchMedia('(min-width: 1280px)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const groups = [...nav.querySelectorAll('.header-disclosure')];
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'carewell-menu-toggle';
  toggle.setAttribute('aria-label', nav.getAttribute('aria-label'));
  toggle.setAttribute('aria-controls', 'apel-primary-navigation');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  nav.id = 'apel-primary-navigation';
  row.insertBefore(toggle, nav);
  header.dataset.carewellNav = '';
  const closeGroups = () => groups.forEach(group => { group.open = false; });
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    header.dataset.menuOpen = String(open);
    if (!open) closeGroups();
  };
  setMenu(false);
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  toggle.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setMenu(false);
    }
  });
  desktop.addEventListener('change', () => setMenu(false));
  for (const group of groups) {
    group.addEventListener('pointerenter', event => {
      if (!fine.matches || !desktop.matches || event.pointerType !== 'mouse') return;
      groups.forEach(other => { if (other !== group) other.open = false; });
      group.open = true;
    });
    group.addEventListener('pointerleave', event => {
      if (!fine.matches || !desktop.matches || event.pointerType !== 'mouse') return;
      if (!group.contains(document.activeElement)) group.open = false;
    });
    group.addEventListener('focusout', event => {
      if (!group.contains(event.relatedTarget) && !group.matches(':hover')) group.open = false;
    });
  }
  nav.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = event.target.closest('.header-disclosure[open]');
    if (open) {
      event.preventDefault();
      open.open = false;
      open.querySelector('summary').focus();
    } else if (!desktop.matches && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  const onScroll = () => header.classList.toggle('carewell-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, {passive:true});
}

// Shared page layout — no visible breadcrumb trails.
const main = document.querySelector('main');
if (main && nav) {
  // CareWell ServiceDetail: article first, related navigation card second.
  // Existing content, anchors and accessibility remain intact.
  for (const section of main.querySelectorAll('.treatment-reading, .profile-history')) {
    const article = section.querySelector(':scope > article');
    if (article) section.prepend(article);
  }
  // CareWell ServiceCard: preserve the original list/anchors and turn each
  // service item into a navigable card, no fabricated descriptions or icons.
  for (const list of main.querySelectorAll('.care-columns .link-list, .method-links .link-list')) {
    list.classList.add('carewell-services-grid');
  }
}

// ATZ-WEB-010: restore CareWell Home components from the original library
// hierarchy. Reuse APEL's actual links, approved public images and text nodes.
if (main && nav) {
  const header = nav.closest('.unit-header');
  const dental = header.classList.contains('unit-header-d');
  const lang = document.documentElement.lang;
  const labels = ({
    es:{quick:'Accesos rápidos',clinic:'Clínica',services:'Tratamientos',team:'Especialistas',booking:'Citas',more:'Ver más',care:'Conoce nuestra clínica',help:'Pacientes',contact:'Contacto',profile:'Ver perfil'},
    en:{quick:'Quick links',clinic:'Clinic',services:'Treatments',team:'Specialists',booking:'Appointments',more:'Learn more',care:'Meet our clinic',help:'Patients',contact:'Contact',profile:'View profile'},
    de:{quick:'Schnellzugriff',clinic:'Praxis',services:'Behandlungen',team:'Spezialisten',booking:'Termine',more:'Mehr erfahren',care:'Unsere Praxis kennenlernen',help:'Patienten',contact:'Kontakt',profile:'Profil ansehen'}
  })[lang] || {};
  const root = siteRoot.pathname;
  const locale = lang === 'en' ? 'en/' : lang === 'de' ? 'de/' : '';
  const own = root + locale + (dental?'dental/':lang==='en'?'orthodontics/':lang==='de'?'kieferorthopaedie/':'ortodoncia/');
  const other = root + locale + (!dental?'dental/':lang==='en'?'orthodontics/':lang==='de'?'kieferorthopaedie/':'ortodoncia/');
  const iconPaths = {
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m5 5 2 2 4-4"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    clinic:'<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-5h6v5M9 9h6m-3-3v6"/>',
    arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
    check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-7.9-2.8 18 18 0 0 1-5.5-5.5 18 18 0 0 1-2.8-8A2 2 0 0 1 5.6 3.5h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 2l-1.3 1.3a14 14 0 0 0 5.5 5.5l1.3-1.3a2 2 0 0 1 2-.6l2.8.5a2 2 0 0 1 1.2 1.5Z"/>'
  };
  function icon(name, cls='cw-icon') {
    const span=document.createElement('span');span.className=cls;span.setAttribute('aria-hidden','true');
    span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+iconPaths[name]+'</svg>';
    return span;
  }
  function el(tag,cls,txt) {const n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n;}
  function markedLink(source, cls, label) {
    const l=el('a',cls,label || source.textContent.replace('↗','').trim());
    l.href=source.href;
    if(l.origin===location.origin && l.pathname.startsWith(root)){l.dataset.atzLink='';l.dataset.atzEffect='split';}
    return l;
  }
  const topLinks=[...nav.querySelectorAll(':scope > ul > li > a')];
  const switcher=topLinks.find(l=>l.pathname===other);
  if(switcher) {
    const utility=header.querySelector('.site-utility');
    switcher.classList.add('cw-clinic-switch');
    utility.insertBefore(switcher,utility.querySelector('.locale'));
    for(const li of nav.querySelectorAll(':scope > ul > li'))if(!li.children.length)li.remove();
  }
  const navItems=[...nav.querySelectorAll(':scope > ul > li')];
  const groupLinks=i=>[...(navItems[i]?.querySelectorAll('a[href]')||[])];
  const shortest=links=>links.reduce((a,b)=>!a||b.pathname.length<a.pathname.length?b:a,null);
  const dentalLinks=key=>[...nav.querySelectorAll(`[data-dental-nav="${key}"] a[href]`)];
  const clinic=dental?dentalLinks('clinic')[0]:shortest(groupLinks(3));
  const team=dental?shortest(dentalLinks('team')):shortest(groupLinks(2));
  const services=dental?dentalLinks('treatments')[0]:shortest(groupLinks(1).filter(l=>l.pathname.startsWith(own)));
  const booking=dental?header.querySelector('.header-book-cta'):nav.querySelector(':scope > ul > li:last-child > a');
  const destinations=[[clinic,'clinic','clinic'],[services,'grid','services'],[team,'user','team'],[booking,'calendar','booking']].filter(x=>x[0]);
  for(const list of main.querySelectorAll('.care-columns .link-list,.method-links .link-list,.patient-grid > .link-list')){
    for(const link of list.querySelectorAll(':scope > li > a')){
      const title=link.childNodes[0]?.textContent?.trim()||link.textContent.trim();
      link.prepend(icon('grid','cw-card-icon'));
      const content=el('span','cw-service-text');
      const heading=el('strong','',title);
      const more=el('span','cw-more',labels.more);
      content.append(heading,more);
      for(const node of [...link.childNodes])if(node.nodeType===3||node.nodeName==='SPAN'&&node.getAttribute('aria-hidden')==='true'&&!node.classList.contains('cw-card-icon'))node.remove();
      link.append(content);
      link.classList.add('cw-service-link');
    }
  }
  const hero=main.querySelector('.carewell-hero');
  if(hero && destinations.length===4) {
    hero.classList.add('cw-home-hero');
    const copy=hero.querySelector('.carewell-hero-copy');
    const action=copy.querySelector('.action-row');
    const actions=[...action.querySelectorAll('a')];
    if(actions[0])actions[0].prepend(icon('calendar'));
    if(actions[1]){actions[1].href=services.href;actions[1].textContent=services.textContent;actions[1].prepend(icon('grid'));}
    if(!copy.querySelector('.elabel'))copy.prepend(el('p','elabel',header.querySelector('.header-logo img').alt));
    const features=el('div','cw-hero-highlights');
    for(const [source,shape,key] of destinations.slice(0,3)){
      const l=markedLink(source,'cw-highlight',labels[key]);
      l.prepend(icon(shape,'cw-highlight-icon'));features.append(l);
    }
    copy.append(features);
    // Hero's portrait is an existing public image, not the CareWell demo model.
    const portrait=dental?main.querySelector('.ats2-handoff-pane--first img'):main.querySelector('.ss03__chapter:nth-of-type(2) img');
    if(portrait){
      const image=portrait.cloneNode(true);image.removeAttribute('class');image.removeAttribute('style');image.removeAttribute('loading');image.setAttribute('fetchpriority','high');
      const media=hero.querySelector('.carewell-hero-media');media.replaceChildren(image);
    }
    // CareWell InfoBar: icon, title, actual destination subtitle, 4 columns.
    const bar=el('nav','carewell-info-bar cw-info');bar.setAttribute('aria-label',labels.quick);
    for(const [source,shape,key] of destinations){
      const l=markedLink(source,'cw-info-item',labels[key]);l.textContent='';
      const detail=el('span','cw-info-text');
      detail.append(el('strong','',labels[key]),el('small','',source.textContent.trim()));
      l.append(icon(shape),detail);bar.append(l);
    }
    hero.after(bar);
    // ServicesGrid and WhyChoose: preserve original paragraphs and all IDs.
    const serviceSection=main.querySelector(dental?'.dental-care':'.ortho-method');
    const cardGroups=serviceSection?.querySelector(dental?'.care-columns':'.method-links');
    if(serviceSection && cardGroups){
      serviceSection.classList.add('cw-services-home');
      if(!dental){
        const reading=serviceSection.querySelector('.reader');
        const why=el('section','cw-why section');
        const layout=el('div','wrap cw-why-layout');
        const image=main.querySelector('.ss03__chapter:last-of-type img');
        const fig=el('figure','cw-why-image');
        if(image){const im=image.cloneNode(true);im.removeAttribute('class');im.removeAttribute('style');fig.append(im);}
        const content=el('div','cw-why-copy');
        content.append(reading,markedLink(clinic,'button secondary',labels.care));
        layout.append(fig,content);why.append(layout);
        serviceSection.after(why);
        const heading=el('div','cw-section-heading');heading.append(el('p','elabel',labels.services),el('h2','',services.textContent.trim()));serviceSection.prepend(heading);
      }else{
        const intro=serviceSection.querySelector('.dental-care-intro');
        if(intro)intro.classList.add('cw-section-heading');
        const image=main.querySelector('.ats2-handoff-pane--second img');
        const details=main.querySelector('.editorial-close > .reader:last-child');
        if(image&&details){
          const why=el('section','cw-why section'),layout=el('div','wrap cw-why-layout'),fig=el('figure','cw-why-image'),content=el('div','cw-why-copy');
          const im=image.cloneNode(true);im.removeAttribute('style');im.removeAttribute('fetchpriority');im.loading='lazy';fig.append(im);
          content.append(el('p','elabel',labels.clinic),details,markedLink(clinic,'button secondary',labels.care));
          layout.append(fig,content);why.append(layout);serviceSection.after(why);
        }
      }
      const all=markedLink(services,'button cw-all-services',services.textContent.trim());serviceSection.append(all);
    }
    // Doctors section, same CareWell card hierarchy; APEL links and portraits.
    if(!dental){
      const area=el('section','wrap section cw-doctors-home');
      const heading=el('div','cw-section-heading');heading.append(el('p','elabel',labels.team),el('h2','',team.textContent.trim()));
      const cards=el('div','cw-doctor-grid');
      const dentalRoot=root+locale+'dental/';
      const profileSources=[...main.querySelectorAll('.ss03__chapter a')];
      const andre=profileSources.find(a=>a.pathname.includes('andre-apel'));
      const vSlug=lang==='en'?'specialists/':lang==='de'?'spezialisten/':'especialistas/';
      const vPath=dentalRoot+vSlug+'veronica-de-apel/';
      for(const [source,photo,name] of [[andre,'o-office.webp','Dr. Carlos André Apel'],[ {href:new URL(vPath,location.origin).href,textContent:'Dra. María Verónica Girón de Apel'},'d-veronica.webp','Dra. María Verónica Girón de Apel']]){
        if(!source)continue;
        const card=el('article','cw-doctor-card'),fig=el('figure',''),im=el('img','');
        im.src=root+'assets/media/'+photo;im.alt=name;im.loading='lazy';fig.append(im);
        const text=el('div','cw-doctor-content');text.append(el('h3','',name),markedLink(source,'button secondary',labels.profile));
        card.append(fig,text);cards.append(card);
      }
      area.append(heading,cards,markedLink(team,'button secondary cw-all-services',team.textContent.trim()));
      const why=main.querySelector('.cw-why');(why||serviceSection).after(area);
    }
    // Keep ATZ narrative modules intact and move them below the core
    // CareWell services/clinic/team flow (mount already runs on the same node).
    const story=main.querySelector('[data-scene="'+(dental?'D2':'O3')+'"]');
    const after=main.querySelector(dental?'#dental-team':'.cw-doctors-home');
    if(story&&after)after.after(story);
    // CtaBanner: existing appointment/contact route and existing phone only.
    const close=main.querySelector('.editorial-close');
    if(close){
      const banner=el('section','wrap cw-cta-wrap'),inner=el('div','cw-cta'),title=el('div','cw-cta-title'),buttons=el('div','cw-cta-actions');
      title.append(el('p','elabel',header.querySelector('.header-logo img').alt),el('h2','',booking.textContent.trim()));
      const book=markedLink(booking,'button',booking.textContent.trim());book.prepend(icon('calendar'));buttons.append(book);
      const phone=document.querySelector('footer a[href^="tel:"]');
      if(phone){const call=markedLink(phone,'button secondary');call.prepend(icon('phone'));buttons.append(call);}
      inner.append(title,buttons);banner.append(inner);close.after(banner);
    }
  }
  // PageHero's decorative shapes and contextual hierarchy.
  const interior=main.querySelector('.interior-title,.treatment-cover-inner,.profile-cover-inner');
  if(interior){
    const wrapper=interior.matches('.interior-title')&&interior.parentElement.classList.contains('soft')?interior.parentElement:interior.closest('.patient-hero,.treatment-cover,.profile-cover')||interior;
    wrapper.classList.add('cw-page-hero');

  }
  const phone=document.querySelector('footer a[href^="tel:"]');
  const helpLabels=({es:{help:'¿Necesitas ayuda?',all:'Todos los tratamientos',quick:'Enlaces rápidos',contact:'Contacto',location:'Ubicación',phone:'Teléfono',legal:'Información'},en:{help:'Need help?',all:'All treatments',quick:'Quick links',contact:'Contact',location:'Location',phone:'Phone',legal:'Information'},de:{help:'Benötigen Sie Hilfe?',all:'Alle Behandlungen',quick:'Schnellzugriff',contact:'Kontakt',location:'Standort',phone:'Telefon',legal:'Informationen'}})[lang];
  function helpCard(){
    const card=el('div','cw-help-card');
    card.append(icon('calendar'),el('h3','',helpLabels.help));
    if(booking){const link=markedLink(booking,'button',({es:'Agendar cita',en:'Book an appointment',de:'Termin vereinbaren'})[lang]);link.prepend(icon('calendar'));card.append(link);}
    if(phone){const call=markedLink(phone,'button secondary');call.prepend(icon('phone'));card.append(call);}
    return card;
  }
  // ServiceDetail.jsx — actual service menu plus contextual appointment card.
  const articleAside=main.querySelector('.treatment-reading:not(.atz-treatment-detail) > aside');
  if(articleAside){
    const panel=el('div','cw-sidebar-card'),list=el('ul','cw-sidebar-links');
    panel.append(el('h3','',helpLabels.all));
    const links=(dental?[...dentalLinks('treatments'),...dentalLinks('esthetics'),...dentalLinks('specialties')]:groupLinks(1)).filter(l=>l.pathname.startsWith(own));
    for(const source of links){
      const li=el('li',''),link=markedLink(source,'');
      if(link.pathname===location.pathname)link.setAttribute('aria-current','page');
      li.append(link);list.append(li);
    }
    // Merge original related routes into the main service directory, once.
    // Preserve unique destinations, including those absent from the header.
    const seen=new Set([...list.querySelectorAll('a[href]')].map(a=>a.href));
    for(const old of [...articleAside.querySelectorAll(':scope > ul.link-list')]){
      for(const li of [...old.children]){
        const link=li.querySelector('a[href]');
        if(link&&!seen.has(link.href)){seen.add(link.href);list.append(li);}
      }
      if(!old.querySelector('li:not(:has(a[href]))'))old.remove();
    }
    for(const li of [...list.children]){
      const link=li.querySelector('a[href]');
      if(link?.pathname===location.pathname&&!link.hash)link.setAttribute('aria-current','page');
    }
    panel.append(list);
    articleAside.classList.add('atz-service-sidebar');
    articleAside.append(panel,helpCard());
  }
  // About.jsx — move the existing clinic photograph to the content grid.
  const clinicReading=main.querySelector('.clinic-reading'),clinicCover=main.querySelector('.clinic-cover');
  if(clinicReading&&clinicCover){
    clinicReading.classList.add('cw-about-layout');clinicReading.prepend(clinicCover);
  }
  // Faq.jsx — original questions with the CareWell help sidebar.
  const faq=main.querySelector('.patient-detail:has(.faq)');
  if(faq){faq.classList.add('cw-faq-layout');const side=el('aside','cw-faq-help');side.append(helpCard());faq.append(side);}
  // Contact.jsx — only details already present in this page, no promised
  // availability, fake response-time claims, or collection of personal data.
  const contact=main.querySelector('.contact-layout');
  if(contact){
    const row=el('section','wrap cw-contact-cards');
    const address=contact.querySelector('address');
    if(address){const card=el('article','cw-contact-card');card.append(icon('clinic','cw-card-icon'),el('h3','',helpLabels.location),el('p','',address.textContent.trim()));row.append(card);}
    const existingPhone=contact.querySelector('a[href^="tel:"]');
    if(existingPhone){const card=el('article','cw-contact-card');card.append(icon('phone','cw-card-icon'),el('h3','',helpLabels.phone),markedLink(existingPhone,''));row.append(card);}
    const card=el('article','cw-contact-card');card.append(icon('calendar','cw-card-icon'),el('h3','',labels.booking));
    if(booking&&booking.pathname!==location.pathname)card.append(markedLink(booking,'',booking.textContent.trim()));
    else card.append(el('p','',header.querySelector('.header-logo img').alt));
    row.append(card);contact.before(row);
  }
  // Footer.jsx — organize real footer destinations into labeled groups.
  const footer=document.querySelector('.foot-grid');
  if(footer){
    const original=[...footer.children];
    if(original.length===3){
      const contacts=el('div','cw-footer-contact');contacts.append(el('h3','',helpLabels.contact));
      const call=original[0].querySelector('a[href^="tel:"]');
      if(call){call.prepend(icon('phone'));contacts.append(call);}
      if(booking)contacts.append(markedLink(booking,'',booking.textContent.trim()));
      original[1].prepend(el('h3','',helpLabels.quick));original[2].prepend(el('h3','',helpLabels.legal));
      footer.insertBefore(contacts,original[2]);
    }
  }
  for(const card of main.querySelectorAll('.team-member')){
    const profile=card.querySelector('figure a');
    if(profile){
      const last=[...card.querySelectorAll('p a')].find(l=>l.pathname===profile.pathname);
      if(last)last.classList.add('button','secondary','cw-profile');
    }
  }
}


// ATREZZO photographic hero direction — preserve the existing content and
// accessible links. No new clinical images, copy, claims or dependencies.
if (main && nav) {
  const header = nav.closest('.unit-header');
  const dental = header.classList.contains('unit-header-d');
  const lang = document.documentElement.lang;
  const root = siteRoot.pathname;
  const segments = location.pathname.slice(root.length).split('/').filter(Boolean);
  if (segments[0] === 'en' || segments[0] === 'de') segments.shift();
  segments.shift();
  const family = segments[0] || '';
  const slug = segments[segments.length - 1] || '';
  const isLegal = ['privacidad','privacy','datenschutz'].includes(family);
  const isContact = ['contacto','contact','kontakt','citas','appointments','termine'].includes(family);
  const isPatient = ['pacientes','patients','patienten'].includes(family);
  const isTeam = ['especialistas','specialists','spezialisten','doctores-apel','apel-doctors','apel-aerzte','equipo','team','doctores','doctors','aerzte'].includes(family);
  const isClinic = ['clinica','clinic','praxis'].includes(family);
  const isTreatment = ['tratamientos','treatments','behandlungen'].includes(family);
  const room = dental ? 'd-room.webp' : 'o-room.webp';
  const chair = dental ? room : 'o-chair.webp';
  const reception = dental ? room : 'o-reception.webp';
  const brand = header.querySelector('.header-logo img')?.alt || '';
  const booking = nav.querySelector(':scope > ul > li:last-child > a');
  function picture(file, original) {
    const fig = document.createElement('figure');
    fig.className = 'atz-hero-visual';
    const img = original || document.createElement('img');
    if (!original) {img.src = root+'assets/media/'+file;img.alt='';}
    img.removeAttribute('loading');
    img.setAttribute('fetchpriority','high');
    img.setAttribute('decoding','async');
    fig.append(img);
    return fig;
  }
  function markHero(hero, kind, visual) {
    hero.classList.add('atz-clinic-hero','atz-hero--'+kind);
    hero.dataset.atzHero=kind;
    hero.prepend(visual);
  }
  const homeHero = main.querySelector('.carewell-hero');
  if (homeHero) {
    const inner = homeHero.querySelector('.carewell-hero-inner');
    const copy = inner.querySelector('.carewell-hero-copy');
    const old = inner.querySelector('.carewell-hero-media');
    if (old && copy) {
      const portrait = old.querySelector('img');
      const visual = picture(dental?'d-standing.webp':'o-standing.webp',portrait);
      old.remove();
      inner.classList.add('atz-hero-content');copy.classList.add('atz-hero-copy');
      markHero(homeHero,'home',visual);
    }
  } else {
    const title = main.querySelector('.interior-title h1,.treatment-cover h1,.profile-cover h1');
    const wrapper = title?.closest('.treatment-cover,.profile-cover,.patient-hero') ||
      (title?.closest('.interior-title')?.parentElement.classList.contains('soft') ?
        title.closest('.interior-title').parentElement : title?.closest('.interior-title'));
    if (title && wrapper) {
      const profile = wrapper.matches('.profile-cover');
      const portrait = profile ? wrapper.querySelector('figure img') : null;
      const existingCTA = wrapper.querySelector('.button');
      const hero = document.createElement('section');
      const inner = document.createElement('div');inner.className='atz-hero-content';
      const copy = document.createElement('div');copy.className='atz-hero-copy';
      let kind=profile?'profile':isLegal||isContact||isPatient?'compact':isTeam?'team':isClinic?'clinic':isTreatment?'treatment':'general';
      let file=room;
      if (isTreatment || isPatient) file=chair;
      if (isContact || isLegal) file=reception;
      if (isTeam && !profile) file='o-pair.webp';
      if (isClinic && !dental && slug !== 'instalaciones' && slug !== 'facilities' && slug !== 'raeumlichkeiten') file=reception;
      // Use the existing clinic photo when it is already the page's designated
      // cover; move its node, rather than duplicate a photograph immediately below.
      const clinicCover = isClinic && main.querySelector('.clinic-reading .clinic-cover');
      let original = portrait;
      if (clinicCover) {
        original = clinicCover.querySelector('img');
        clinicCover.parentElement.classList.add('atz-clinic-body');
        clinicCover.remove();
      }
      if (wrapper.dataset.heroImage && /^recovered-appliances-[a-z-]+\.webp$/.test(wrapper.dataset.heroImage)) file=wrapper.dataset.heroImage;
      const conceptHero = !dental && isTreatment && segments.length===2 && ['concepto','concept','konzept'].includes(slug);
      if (conceptHero) file='tratamiento-ortodoncia-apel-hero.webp';
      const startHero = !dental && isPatient && segments.length===2 && ['inicio-tratamiento','starting-treatment','behandlungsbeginn'].includes(slug);
      if (startHero) file='apel-hero-dr-apel-consulta-ortodoncia.webp';
      const applianceCatalogHero=!dental && isTreatment && segments.length===2 && ['aparatos','appliances','apparaturen'].includes(slug);
      const removableHero=!dental && isTreatment && segments.length===3 && ['aparatologia-removible','removable-appliances','herausnehmbare-apparaturen'].includes(slug);
      const functionalHero=!dental && isTreatment && segments.length===3 && ['aparatologia-funcional','functional-appliances','funktionsapparaturen'].includes(slug);
      const habitHero=!dental && isTreatment && segments.length===3 && ['aparatos-rompehabitos','habit-breaking-appliances','gewohnheitsentwoehnung'].includes(slug);
      const conventionalHero=!dental && isTreatment && segments.length===3 && ['brackets-convencionales','conventional-braces','konventionelle-brackets'].includes(slug);
      const selfLigatingHero=!dental && isTreatment && segments.length===3 && ['brackets-autoligables','self-ligating-braces','selbstligierende-brackets'].includes(slug);
      const remainingApplianceHero=!dental && isTreatment ? [{"slugs":["brackets-esteticos","aesthetic-braces","aesthetische-brackets"],"desktop":"apel-ort-006-hero-brackets-esteticos-ceramicos.webp","mobile":"apel-ort-006-hero-brackets-esteticos-ceramicos-movil-centrado.webp","cls":"atz-aesthetic-visual","alt":{"es":"Modelo dental con brackets estéticos cerámicos","en":"Dental model with aesthetic ceramic braces","de":"Zahnmodell mit ästhetischen Keramikbrackets"},"parts":{"es":["Brackets","estéticos"],"en":["Aesthetic","braces"],"de":["Ästhetische","Brackets"]}},{"slugs":["brackets-linguales","lingual-braces","linguale-brackets"],"desktop":"apel-ort-007-hero-brackets-linguales.webp","mobile":"apel-ort-007-hero-brackets-linguales-movil.webp","cls":"atz-lingual-visual","alt":{"es":"Modelo dental con brackets en la cara interna de los dientes","en":"Dental model with braces on the inner surfaces of the teeth","de":"Zahnmodell mit Brackets an den Zahninnenseiten"},"parts":{"es":["Brackets","linguales"],"en":["Lingual","braces"],"de":["Linguale","Brackets"]}},{"slugs":["alineadores","aligners","aligner"],"desktop":"apel-ort-008-hero-alineadores-transparentes.webp","mobile":"apel-ort-008-hero-alineadores-transparentes-movil.webp","cls":"atz-aligner-visual","alt":{"es":"Alineador transparente y modelo dental con férula","en":"Clear aligner and dental model wearing an aligner","de":"Transparenter Aligner und Zahnmodell mit Schiene"},"parts":{"es":["Alineadores","transparentes"],"en":["Clear","aligners"],"de":["Transparente","Aligner"]}}].find(m=>m.slugs.includes(slug)) : null;
      if(remainingApplianceHero)file=remainingApplianceHero.desktop;
      if(conventionalHero)file='apel-ort-004-hero-brackets-convencionales-metalicos.webp';
      if(selfLigatingHero)file='apel-ort-005-hero-brackets-autoligables.webp';
      if(habitHero)file='apel-ort-003-hero-aparatos-rompehabitos.webp';
      if(functionalHero)file='apel-ort-002-aparatologia-funcional-hero.webp';
      if(applianceCatalogHero)file='apel-hero-tipos-aparatos-desktop.webp';
      if(removableHero)file='apel-ort-001-hero-aparatologia-removible.webp';
      const complementaryHero=!dental && !!main.querySelector(".atz-complementary");
      if(complementaryHero)file='apel-com-001-hero-blanqueamiento-dental.webp';
      const sixPage=main.querySelector('[data-six-page]');
      if(sixPage){file=sixPage.dataset.sixHero;original=null;}
      const visual = picture(file,original);
      if(sixPage){
        hero.classList.add('atz-six-hero--'+sixPage.dataset.sixPage);
        const img=visual.querySelector('img');img.alt=sixPage.dataset.sixHeroAlt||'';
        if(sixPage.dataset.sixMobile){
          const responsive=document.createElement('picture'),source=document.createElement('source');
          source.media='(max-width:680px)';source.type='image/webp';source.srcset=root+'assets/media/'+sixPage.dataset.sixMobile;
          responsive.append(source,img);visual.append(responsive);
        }
      }
      if(complementaryHero){
        visual.classList.add('atz-complementary-visual');
        const img=visual.querySelector('img');
        img.alt=({es:'Sonrisa ilustrativa',en:'Illustrative smile',de:'Illustratives Lächeln'})[lang];
        const responsive=document.createElement('picture');
        const source=document.createElement('source');source.media='(max-width:680px)';source.type='image/webp';
        source.srcset=root+'assets/media/apel-com-001-hero-blanqueamiento-dental-movil.webp';
        responsive.append(source,img);visual.append(responsive);
      }
      if(remainingApplianceHero||applianceCatalogHero||removableHero||functionalHero||habitHero||conventionalHero||selfLigatingHero){
        visual.classList.add(remainingApplianceHero?remainingApplianceHero.cls:applianceCatalogHero?'atz-appliance-catalog-visual':functionalHero?'atz-functional-visual':habitHero?'atz-habit-visual':conventionalHero?'atz-conventional-visual':selfLigatingHero?'atz-self-ligating-visual':'atz-removable-visual');
        const img=visual.querySelector('img');
        img.alt=(remainingApplianceHero?remainingApplianceHero.alt:applianceCatalogHero?{es:'Modelos de aparatos de ortodoncia, brackets y alineadores',en:'Models of orthodontic appliances, braces and aligners',de:'Modelle kieferorthopädischer Apparaturen, Brackets und Aligner'}:conventionalHero?{es:'Modelo dental con brackets metálicos convencionales',en:'Dental model with conventional metal braces',de:'Zahnmodell mit konventionellen Metallbrackets'}:selfLigatingHero?{es:'Modelo dental con brackets metálicos autoligables',en:'Dental model with self-ligating metal braces',de:'Zahnmodell mit selbstligierenden Metallbrackets'}:habitHero?{es:'Modelo dental con aparato rompehábitos de alambre',en:'Dental model with a wire habit-breaking appliance',de:'Zahnmodell mit einer Apparatur zur Gewohnheitsentwöhnung aus Draht'}:functionalHero?{es:'Aparatos funcionales de resina y alambre, uno sobre un modelo dental',en:'Functional resin and wire appliances, one on a dental model',de:'Funktionsapparaturen aus Kunststoff und Draht, eine auf einem Zahnmodell'}:{es:'Dos aparatos de ortodoncia removibles de resina y alambre',en:'Two removable orthodontic appliances made of resin and wire',de:'Zwei herausnehmbare kieferorthopädische Apparaturen aus Kunststoff und Draht'})[lang];
        const responsive=document.createElement('picture');
        const source=document.createElement('source');source.media='(max-width:680px)';source.type='image/webp';
        source.srcset=root+'assets/media/'+(remainingApplianceHero?remainingApplianceHero.mobile:applianceCatalogHero?'apel-hero-tipos-aparatos-movil.webp':conventionalHero?'apel-ort-004-hero-brackets-convencionales-metalicos-movil.webp':selfLigatingHero?'apel-ort-005-hero-brackets-autoligables-movil.webp':habitHero?'apel-ort-003-hero-aparatos-rompehabitos-movil.webp':functionalHero?'apel-ort-002-hero-aparatologia-funcional-movil.webp':'apel-ort-001-hero-aparatologia-removible-movil-bases.webp');
        responsive.append(source,img);visual.append(responsive);
        // Keep the original localized heading text and desktop line wrapping.
        // On mobile only, give the second semantic phrase an editorial accent.
        const parts=(remainingApplianceHero?remainingApplianceHero.parts:applianceCatalogHero?{es:['Aparatos de','ortodoncia'],en:['Orthodontic','appliances'],de:['Kieferorthopädische','Apparaturen']}:conventionalHero?{es:['Brackets','convencionales'],en:['Conventional','braces'],de:['Konventionelle','Brackets']}:selfLigatingHero?{es:['Brackets','autoligables'],en:['Self-ligating','braces'],de:['Selbstligierende','Brackets']}:habitHero?{es:['Aparatos','rompehábitos'],en:['Habit-breaking','appliances'],de:['Apparaturen zur','Gewohnheitsentwöhnung']}:functionalHero?{es:['Aparatología','funcional'],en:['Functional','appliances'],de:['Funktionsapparaturen','']}:{es:['Aparatología','removible'],en:['Removable','appliances'],de:['Herausnehmbare','Apparaturen']})[lang];
        if(parts&&parts[1]&&title.textContent.trim()===parts.join(' ')){
          const first=document.createElement('span');first.className='atz-mobile-title-line';first.textContent=parts[0];
          const second=document.createElement('span');second.className='atz-mobile-title-accent';second.textContent=parts[1];
          title.replaceChildren(first,document.createTextNode(' '),second);
        }
      }
      if (startHero) {
        visual.classList.add('atz-start-visual');
        visual.querySelector('img').alt=({es:'Dr. André Apel en consulta con un modelo dental',en:'Dr. André Apel in consultation with a dental model',de:'Dr. André Apel im Beratungsraum mit einem Zahnmodell'})[lang] || '';
      }
      if (conceptHero) {
        visual.classList.add('atz-concept-visual');
        visual.querySelector('img').alt=({es:'Especialista señalando una radiografía lateral en la pantalla',en:'Specialist pointing to a lateral radiograph on a monitor',de:'Fachperson zeigt auf eine seitliche Röntgenaufnahme am Monitor'})[lang] || '';
      }
      const eyebrow=document.createElement('p');eyebrow.className='elabel';eyebrow.textContent=brand;
      copy.append(eyebrow);
      copy.append(title);
      if (existingCTA) {
        const actions=document.createElement('div');actions.className='action-row';actions.append(existingCTA);copy.append(actions);
      } else if (booking && !isLegal && !isContact && !isPatient && booking.pathname!==location.pathname) {
        const actions=document.createElement('div');actions.className='action-row';
        const cta=booking.cloneNode(true);cta.className='button';cta.removeAttribute('aria-current');
        actions.append(cta);copy.append(actions);
      }
      inner.append(copy);hero.append(inner);
      markHero(hero,kind,visual);
      // The discarded wrapper only contained presentation elements, duplicated
      // parent link, heading, breadcrumb, image and CTA; no source text.
      wrapper.replaceWith(hero);
    }
  }
}
if (main?.classList.contains('portal-grid')) {
  main.classList.add('atz-portal-hero');
  for(const panel of main.querySelectorAll(':scope > a'))panel.classList.add('atz-portal-panel');
}


// ATREZZO header final layout. Run after the existing navigation consumers:
// keep their semantic source links and original content sections unchanged.
if (nav) {
  const header = nav.closest('.unit-header');
  const row = nav.closest('.header-row');
  const list = nav.querySelector(':scope > ul');
  const logo = row.querySelector('.header-logo');
  const dental = header.classList.contains('unit-header-d');
  const lang = document.documentElement.lang;
  const labels = ({es:{home:'Inicio',contact:'Contacto',book:'Reserva tu cita'},en:{home:'Home',contact:'Contact',book:'Book an appointment'},de:{home:'Startseite',contact:'Kontakt',book:'Termin vereinbaren'}})[lang];
  const items = [...list.querySelectorAll(':scope > li')];
  const home = items.find(li=>li.firstElementChild?.matches('a') && li.firstElementChild.pathname === logo.pathname);
  const oldBooking = items[items.length-1]?.querySelector(':scope > a');
  if (labels && home && oldBooking) {
    const locale = lang === 'es' ? '' : lang+'/';
    const contactPath = siteRoot.pathname + locale + (dental?'dental/':'') +
      (dental ? ({es:'contacto/',en:'contact/',de:'kontakt/'})[lang] :
       ({es:'ortodoncia/contacto/',en:'orthodontics/contact/',de:'kieferorthopaedie/kontakt/'})[lang]);
    const brand = logo.querySelector('img')?.alt || '';
    logo.setAttribute('aria-label',brand+' — '+labels.home);
    if (location.pathname===logo.pathname) logo.setAttribute('aria-current','page');
    const cta = oldBooking.cloneNode(false);
    cta.className = 'header-book-cta';
    cta.textContent = labels.book;
    cta.removeAttribute('aria-current');
    cta.dataset.atzLink = '';cta.dataset.atzEffect = 'split';
    if (dental) {
      // Existing appointments page remains the booking destination.
      oldBooking.href = contactPath;
    } else {
      // Orthodontics currently uses its contact page for appointment requests.
      // No new booking service, contact information or active form is invented.
      cta.href = oldBooking.href;
    }
    oldBooking.textContent = labels.contact;
    oldBooking.classList.add('header-contact-link');
    oldBooking.dataset.atzLink = '';oldBooking.dataset.atzEffect = 'split';
    if (location.pathname===oldBooking.pathname) oldBooking.setAttribute('aria-current','page');
    else oldBooking.removeAttribute('aria-current');
    home.remove();
    row.append(cta);
    header.dataset.atzHeader = '';
  }
}


// ATREZZO contextual navigation: preserve every original anchor and label.
// A shared scroll-aware index for all treatment and professional pages.
const contextualIndexes = [...document.querySelectorAll('main .toc')];
const contextualHeader = document.querySelector('.unit-header');
const contextualMobile = matchMedia('(max-width: 760px)');
const contextualReduced = matchMedia('(prefers-reduced-motion: reduce)');
const contextualLabels = ({es:'CONTENIDO',en:'ON THIS PAGE',de:'INHALT'})[document.documentElement.lang] || 'CONTENIDO';
function contextTarget(link) {
  try { return document.getElementById(decodeURIComponent(link.hash.slice(1))); }
  catch { return null; }
}
function contextChevron() {
  const icon = document.createElement('span');
  icon.className = 'atz-context-chevron';
  icon.setAttribute('aria-hidden','true');
  return icon;
}
const indexControllers = [];
for (const [i,index] of contextualIndexes.entries()) {
  const title = index.querySelector(':scope > h2');
  const list = index.querySelector(':scope > ul');
  if (!title || !list) continue;
  const entries = [...list.querySelectorAll('a[href^="#"]')].map(link=>({link,target:contextTarget(link)})).filter(e=>e.target);
  if (!entries.length) continue;
  index.classList.add('atz-context-index');
  const layout = index.closest('.article-layout');
  if (layout) layout.classList.add('atz-context-layout');
  const side = index.closest('aside');
  if (side) side.classList.add('atz-context-sidebar');
  const kicker=document.createElement('p');kicker.className='atz-context-kicker';kicker.textContent=contextualLabels;
  index.prepend(kicker);
  const titleText=title.textContent;
  const desktopTitle=document.createElement('span');desktopTitle.className='atz-context-title';desktopTitle.textContent=titleText;
  const toggle=document.createElement('button');toggle.type='button';toggle.className='atz-context-toggle';
  toggle.textContent=titleText;toggle.append(contextChevron());
  list.id='atz-context-list-'+i;toggle.setAttribute('aria-controls',list.id);
  title.replaceChildren(desktopTitle,toggle);
  for(const entry of entries) entry.link.append(contextChevron());
  let active=null,open=false;
  function setOpen(value) {
    open=value;
    toggle.setAttribute('aria-expanded',String(value));
    list.hidden=contextualMobile.matches&&!value;
  }
  function setActive(entry) {
    if(!entry||active===entry)return;
    for(const item of entries)item.link.removeAttribute('aria-current');
    entry.link.setAttribute('aria-current','location');
    active=entry;
  }
  function syncLayout() {setOpen(!contextualMobile.matches);}
  toggle.addEventListener('click',()=>setOpen(!open));
  contextualMobile.addEventListener('change',syncLayout);
  syncLayout();
  for(const entry of entries) {
    entry.link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.defaultPrevented)return;
      setActive(entry);
      if(contextualMobile.matches){
        setOpen(false);
        requestAnimationFrame(()=>{
          if(!entry.target.hasAttribute('tabindex'))entry.target.setAttribute('tabindex','-1');
          entry.target.focus({preventScroll:true});
        });
      }
    });
  }
  index.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&contextualMobile.matches&&open){event.preventDefault();setOpen(false);toggle.focus();}
  });
  function update() {
    const threshold=(contextualHeader?.getBoundingClientRect().bottom||0)+44;
    let current=entries[0];
    for(const entry of entries) if(entry.target.getBoundingClientRect().top<=threshold)current=entry;
    setActive(current);
  }
  indexControllers.push(update);
}
// Related navigational lists use the same style, without changing article links.
for(const list of document.querySelectorAll('main .article-layout > aside > .link-list, main .cw-sidebar-links, main .clinic-reading aside .link-list, main .guide .link-list, main .team-list > .link-list')){
  list.classList.add('atz-context-links');
  for(const link of list.querySelectorAll(':scope > li > a')){
    const prior=link.querySelector(':scope > span[aria-hidden="true"]');
    if(prior)prior.remove();
    link.append(contextChevron());
    if(link.pathname===location.pathname&&!link.hash)link.setAttribute('aria-current','page');
  }
}
if(contextualIndexes.length) {
  let pending=false;
  function refreshContext() {
    pending=false;
    const height=contextualHeader?.getBoundingClientRect().height||0;
    document.documentElement.style.setProperty('--atz-context-header',height+'px');
    for(const update of indexControllers)update();
  }
  function requestContext() {if(!pending){pending=true;requestAnimationFrame(refreshContext);}}
  addEventListener('scroll',requestContext,{passive:true});
  addEventListener('resize',requestContext,{passive:true});
  addEventListener('hashchange',requestContext);
  addEventListener('load',requestContext,{once:true});
  if(contextualHeader&&'ResizeObserver' in window)new ResizeObserver(requestContext).observe(contextualHeader);
  refreshContext();
}



// ATZ-MIC-003 — CTA Arrow & Fill. Original library runtime; native links.
// The scope is document-wide, but only selected action links are styled.
if (document.querySelector('.atz-concept-visual')) {
  const title = document.querySelector('.atz-clinic-hero h1');
  const parts = ({
    es: ['Tratamiento de','ortodoncia',1],
    en: ['Orthodontic','treatment',0],
    de: ['Kieferorthopädische','Behandlung',0]
  })[document.documentElement.lang];
  if (title && parts && title.textContent.trim()===parts[0]+' '+parts[1]) {
    const lines=parts.slice(0,2).map((text,i)=>{
      const span=document.createElement('span');
      span.className='atz-concept-title-line'+(i===parts[2]?' atz-concept-title-accent':'');
      span.textContent=text;
      return span;
    });
    title.replaceChildren(lines[0],document.createTextNode(' '),lines[1]);
    title.classList.add('atz-concept-title');
  }
}
const atzActionLinks=[...document.querySelectorAll('a.button[href], a.header-book-cta[href]')].filter(a=>!a.closest('[data-gallery],.cw-gallery-controls'));
if(atzActionLinks.length){
  document.body.dataset.atzId='ATZ-MIC-003';
  for(const a of atzActionLinks){
    a.classList.add('mi-cta');
    a.dataset.atzCta='';
    const label=document.createElement('span');label.className='atz-cta-label';
    while(a.firstChild)label.append(a.firstChild);
    a.append(label);
  }
  import('./library/microinteractions/ATZ-MIC-003.js').then(({mount})=>mount(document.body)).catch(error=>console.error('APEL: ATZ-MIC-003',error));
}

// APEL presentation: preserve private review metadata and disabled forms, without exposing internal labels.
for(const element of document.querySelectorAll('.review-status,.notice[id="review"],.carewell-form-preview')) element.hidden=true;
// Keep useful phone/calendar icons and navigation disclosure indicators; remove decorative CTA arrows.
for(const action of document.querySelectorAll('a.button,button.button,.header-book-cta,.portal-action,.cw-service-link,.cw-info-item')){
  for(const node of action.querySelectorAll('.mi-arrow,.cw-info-arrow')) node.remove();
  for(const node of action.querySelectorAll('[aria-hidden="true"]')) if(/^[\s↗→←➜➝➔›»]+$/u.test(node.textContent)&&node.textContent.trim()) node.remove();
  const walker=document.createTreeWalker(action,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){const node=walker.currentNode;node.nodeValue=node.nodeValue.replace(/[↗→←➜➝➔›»]/gu,'');}
}

// Patient preparation and treatment concept: sticky only when the full sidebar fits, with no inner scrolling.
for(const startSidebar of document.querySelectorAll('.atz-start-sidebar,.atz-concept-reading > .atz-service-sidebar')){
  const startHeader=document.querySelector('.unit-header');
  function syncStartSidebar(){
    const headerHeight=startHeader?.getBoundingClientRect().height||0;
    startSidebar.style.setProperty('--atz-start-header-height',headerHeight+'px');
    const fits=Math.ceil(startSidebar.getBoundingClientRect().height+headerHeight+36)<=document.documentElement.clientHeight;
    startSidebar.dataset.stickyFit=String(fits);
  }
  syncStartSidebar();
  window.addEventListener('resize',syncStartSidebar,{passive:true});
  window.addEventListener('load',syncStartSidebar,{once:true});
  document.fonts?.ready.then(syncStartSidebar);
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(syncStartSidebar);
    observer.observe(startSidebar);
    if(startHeader)observer.observe(startHeader);
  }
}

// SOS progressive enhancement. With no script all clinical advice stays visible.
for(const guide of document.querySelectorAll('[data-sos-cases]')){
 const cases=[...guide.querySelectorAll('.atz-sos-case')];
 const buttons=cases.map(x=>x.querySelector('.atz-sos-select'));
 const panels=cases.map(x=>x.querySelector('.atz-sos-panel'));
 if(cases.length!==6||buttons.some(x=>!x)||panels.some(x=>!x))continue;
 const desktop=matchMedia('(min-width:901px)');
 let active=0;
 function select(index,scroll=false){
  active=index;
  buttons.forEach((b,j)=>{b.hidden=false;b.setAttribute('aria-expanded',String(j===index));panels[j].hidden=j!==index;});
  if(scroll)requestAnimationFrame(()=>buttons[index]?.scrollIntoView({block:'nearest',behavior:'instant'}));
 }
 function fromHash(){return cases.findIndex(x=>'#'+x.id===location.hash);}
 buttons.forEach((b,j)=>b.addEventListener('click',()=>select(j,!desktop.matches)));
 guide.classList.add('is-enhanced');
 const initial=fromHash();select(initial>=0?initial:0,initial>=0);
 addEventListener('hashchange',()=>{const j=fromHash();if(j>=0)select(j,true);});
}

/* APEL doctor profiles — section continuity; native anchors remain usable without JS. */
for(const reading of document.querySelectorAll('.atz-andre-reading')){
 const outer=reading.closest('.atz-andre-editorial'),nav=reading.querySelector('.atz-andre-nav'),select=reading.querySelector('#andre-chapter-select'),mobile=reading.querySelector('.atz-andre-mobile-nav'),header=document.querySelector('.unit-header'),groups=[...reading.querySelectorAll('.atz-andre-group')],links=[...reading.querySelectorAll('.atz-andre-nav-links a')],mq=matchMedia('(max-width:900px)');
 if(!outer||!nav||!select||!mobile||groups.length<2)continue;
 mobile.hidden=false;reading.classList.add('is-enhanced');
 let scheduled=false;
 function refresh(){
  scheduled=false;
  const headerHeight=header?.getBoundingClientRect().height||0;
  outer.style.setProperty('--andre-header',headerHeight+'px');
  const railHeight=nav.getBoundingClientRect().height;
  const navHeight=mq.matches?railHeight:0;
  outer.style.setProperty('--andre-nav-height',navHeight+'px');
  // A short final group (for example collapsed continuing-education records)
  // must still provide enough sticky containing-block height for the index.
  outer.style.setProperty('--andre-rail-height',mq.matches?'0px':Math.ceil(railHeight)+'px');
  const line=headerHeight+navHeight+40;
  let active=groups[0];
  for(const g of groups){if(g.getBoundingClientRect().top<=line)active=g;}
  const last=groups[groups.length-1],lastRect=last.getBoundingClientRect();
  // At the end of the reading column the last section may not reach the
  // scroll-spy line, even though its complete contents are visible.
  if(lastRect.top<innerHeight&&lastRect.bottom<=innerHeight+2&&reading.getBoundingClientRect().bottom<=innerHeight+2&&lastRect.bottom>line)active=last;
  links.forEach(a=>{if(a.hash==='#'+active.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  if(document.activeElement!==select)select.value=active.id;
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(refresh);}}
 select.addEventListener('change',()=>{if(groups.some(g=>g.id===select.value))location.hash=select.value;});
 function revealHash(){
  const target=document.getElementById(location.hash.slice(1));
  if(target&&reading.contains(target)){const details=target.closest('details');if(details&&!details.open){details.open=true;requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));}}
  queue();
 }
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});addEventListener('hashchange',revealHash);
 if('ResizeObserver' in window){const ro=new ResizeObserver(queue);if(header)ro.observe(header);ro.observe(nav);}
 select.addEventListener('blur',queue);refresh();revealHash();
}
