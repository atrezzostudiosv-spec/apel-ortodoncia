// Reproducible post-build transformation; run on a fresh generated site.
import fs from 'node:fs';
import path from 'node:path';
const data=[
  {
    "sections": [
      3
    ],
    "slug": [
      "aparatologia-removible",
      "removable-appliances",
      "herausnehmbare-apparaturen"
    ],
    "title": [
      "Aparatología removible",
      "Removable appliances",
      "Herausnehmbare Apparaturen"
    ],
    "photo": "removable",
    "source": [
      "British Orthodontic Society",
      "https://bos.org.uk/patients/treatments/removable-appliances/"
    ],
    "copy": [
      [
        "Aparatos que pueden retirarse de la boca y que se utilizan para determinados movimientos dentales sencillos, especialmente durante la dentición mixta.",
        "La indicación depende del desarrollo dental y del tipo de movimiento necesario. Es importante respetar el tiempo de uso indicado y mantener el aparato limpio."
      ],
      [
        "Appliances that can be taken out of the mouth and used for selected simple tooth movements, particularly during mixed dentition.",
        "Suitability depends on dental development and the movement needed. Follow the prescribed wearing schedule and keep the appliance clean."
      ],
      [
        "Herausnehmbare Geräte für ausgewählte einfache Zahnbewegungen, insbesondere im Wechselgebiss.",
        "Die Eignung hängt von der Zahnentwicklung und der erforderlichen Bewegung ab. Die empfohlene Tragezeit und Reinigung sind wichtig."
      ]
    ]
  },
  {
    "sections": [
      4
    ],
    "slug": [
      "aparatologia-funcional",
      "functional-appliances",
      "funktionsapparaturen"
    ],
    "title": [
      "Aparatología funcional",
      "Functional appliances",
      "Funktionskieferorthopädische Apparaturen"
    ],
    "photo": "functional",
    "source": [
      "British Orthodontic Society",
      "https://bos.org.uk/functional-appliances/"
    ],
    "copy": [
      [
        "Se utiliza para corregir determinadas relaciones de mordida, especialmente cuando los dientes superiores quedan adelantados respecto a los inferiores en pacientes en crecimiento.",
        "La respuesta depende de la etapa de desarrollo, la mordida y la colaboración del paciente. En algunos casos se combina con aparatología fija; no implica garantizar cambios óseos permanentes."
      ],
      [
        "Functional appliances address selected bite relationships, especially prominent upper teeth in growing patients.",
        "Response depends on development, the bite and cooperation. Fixed braces may also be needed; permanent skeletal changes cannot be guaranteed."
      ],
      [
        "Funktionsapparaturen dienen der Korrektur bestimmter Bisslagen, besonders bei vorstehenden oberen Frontzähnen im Wachstum.",
        "Das Ansprechen hängt von Entwicklung, Bisslage und Mitarbeit ab. Eine zusätzliche feste Zahnspange kann nötig sein; dauerhafte knöcherne Veränderungen sind nicht garantiert."
      ]
    ]
  },
  {
    "sections": [
      5
    ],
    "slug": [
      "aparatos-rompehabitos",
      "habit-breaking-appliances",
      "gewohnheitsentwoehnung"
    ],
    "title": [
      "Aparatos rompehábitos",
      "Habit-breaking appliances",
      "Apparaturen zur Gewohnheitsentwöhnung"
    ],
    "source": [
      "American Academy of Pediatric Dentistry",
      "https://www.aapd.org/resources/parent/faq/"
    ],
    "copy": [
      [
        "Algunos hábitos orales persistentes, como chuparse el dedo, pueden influir en la posición de los dientes y en la mordida durante el crecimiento.",
        "No todos los niños necesitan un aparato. La valoración profesional determina si basta con orientación y cambios de hábitos o si conviene considerar una ayuda ortodóncica."
      ],
      [
        "Persistent oral habits, such as thumb sucking, can affect tooth position and the developing bite.",
        "Not every child needs an appliance. A professional assessment helps determine whether advice and changes in habits are sufficient or an orthodontic aid should be considered."
      ],
      [
        "Anhaltende Mundgewohnheiten wie Daumenlutschen können Zahnstellung und Bissentwicklung beeinflussen.",
        "Nicht jedes Kind benötigt eine Apparatur. Die fachliche Untersuchung klärt, ob Beratung und Verhaltensänderungen ausreichen oder eine kieferorthopädische Hilfe sinnvoll ist."
      ]
    ]
  },
  {
    "sections": [
      6
    ],
    "slug": [
      "brackets-convencionales",
      "conventional-braces",
      "konventionelle-brackets"
    ],
    "title": [
      "Brackets convencionales",
      "Conventional braces",
      "Konventionelle Brackets"
    ],
    "source": [
      "NHS inform",
      "https://www.nhsinform.scot/tests-and-treatments/non-surgical-procedures/orthodontics"
    ],
    "copy": [
      [
        "La ortodoncia fija emplea brackets adheridos a los dientes y arcos que permiten dirigir sus movimientos. No se retira de forma habitual durante el tratamiento.",
        "La planificación depende de la posición dental y la mordida. La higiene alrededor de los brackets y las revisiones son importantes; la duración se determina de forma individual."
      ],
      [
        "Fixed braces use attachments bonded to teeth and wires to guide movement. They are not normally removed during treatment.",
        "Planning depends on tooth position and bite. Cleaning around brackets and attending reviews are important; treatment duration is individual."
      ],
      [
        "Feste Zahnspangen bestehen aus aufgeklebten Brackets und Bögen zur gezielten Zahnbewegung.",
        "Die Planung richtet sich nach Zahnstellung und Biss. Gründliche Reinigung und Kontrolltermine sind wichtig; die Dauer ist individuell."
      ]
    ]
  },
  {
    "sections": [
      7,
      8
    ],
    "slug": [
      "brackets-autoligables",
      "self-ligating-braces",
      "selbstligierende-brackets"
    ],
    "title": [
      "Brackets autoligables",
      "Self-ligating braces",
      "Selbstligierende Brackets"
    ],
    "photo": "aesthetic-self",
    "source": [
      "British Orthodontic Society",
      "https://bos.org.uk/conventional/"
    ],
    "extraSource": [
      "Systematic review and network meta-analysis",
      "https://pubmed.ncbi.nlm.nih.gov/34629309/"
    ],
    "copy": [
      [
        "Incorporan un mecanismo que sujeta el arco en el bracket. Existen variantes metálicas y estéticas; la fotografía corresponde a la variante estética del material original de APEL.",
        "La evidencia no permite garantizar un tratamiento más rápido ni un resultado superior por utilizar autoligado. La elección depende del diagnóstico, las necesidades y las preferencias del paciente."
      ],
      [
        "An integrated mechanism holds the wire in the bracket. Metal and aesthetic variants exist; the image shows the aesthetic variant from APEL's original material.",
        "Evidence does not support a guarantee of faster treatment or superior results with self-ligation. Choice depends on diagnosis, needs and preferences."
      ],
      [
        "Ein integrierter Verschluss hält den Bogen im Bracket. Metallische und ästhetische Varianten sind möglich; das Bild zeigt die ästhetische Variante aus dem ursprünglichen APEL-Material.",
        "Eine kürzere Behandlungsdauer oder ein besseres Ergebnis kann durch Selbstligierung nicht garantiert werden. Diagnose, Bedarf und Wünsche bestimmen die Wahl."
      ]
    ]
  },
  {
    "sections": [
      9
    ],
    "slug": [
      "brackets-esteticos",
      "aesthetic-braces",
      "aesthetische-brackets"
    ],
    "title": [
      "Brackets estéticos",
      "Aesthetic braces",
      "Ästhetische Brackets"
    ],
    "photo": "aesthetic",
    "source": [
      "British Orthodontic Society",
      "https://bos.org.uk/patients/treatments/fixed-appliances/"
    ],
    "copy": [
      [
        "Son aparatos fijos con brackets de aspecto más próximo al color dental, como los cerámicos, que reducen su visibilidad frente a los metálicos.",
        "La estética es uno de los criterios de elección, pero también deben considerarse la mordida, los movimientos necesarios y los cuidados de higiene. No todos los casos requieren la misma solución."
      ],
      [
        "Fixed braces with tooth-coloured attachments, such as ceramic brackets, are less conspicuous than metal braces.",
        "Appearance is one consideration alongside the bite, required movements and cleaning. The same solution is not suitable for everyone."
      ],
      [
        "Feste Zahnspangen mit zahnfarbenen Brackets, etwa aus Keramik, sind weniger auffällig als Metallbrackets.",
        "Neben der Ästhetik sind Biss, notwendige Zahnbewegungen und Reinigung zu berücksichtigen. Nicht für jeden Fall eignet sich dieselbe Lösung."
      ]
    ]
  },
  {
    "sections": [
      10
    ],
    "slug": [
      "brackets-linguales",
      "lingual-braces",
      "linguale-brackets"
    ],
    "title": [
      "Brackets linguales",
      "Lingual braces",
      "Linguale Brackets"
    ],
    "photo": "lingual",
    "source": [
      "British Orthodontic Society",
      "https://bos.org.uk/lingual/"
    ],
    "copy": [
      [
        "Los brackets se colocan en la superficie interna de los dientes, lo que reduce su visibilidad al sonreír.",
        "Pueden requerir adaptación inicial del habla y de la lengua y una atención especial a la limpieza. La valoración ortodóncica determina si son apropiados para cada caso."
      ],
      [
        "Brackets are attached to the inner surfaces of teeth, making them less visible when smiling.",
        "Speech and tongue comfort may require an initial adjustment period, and cleaning needs particular attention. An orthodontic assessment determines suitability."
      ],
      [
        "Die Brackets werden an den Zahninnenseiten befestigt und sind beim Lächeln weniger sichtbar.",
        "Sprache und Zungengefühl können eine Eingewöhnung erfordern, die Reinigung besondere Aufmerksamkeit. Eine kieferorthopädische Untersuchung klärt die Eignung."
      ]
    ]
  },
  {
    "sections": [
      11
    ],
    "slug": [
      "alineadores",
      "aligners",
      "aligner"
    ],
    "title": [
      "Alineadores",
      "Clear aligners",
      "Aligner"
    ],
    "photo": "aligner",
    "source": [
      "British Orthodontic Society",
      "https://bos.org.uk/clear-aligners/"
    ],
    "copy": [
      [
        "Son férulas transparentes removibles que se utilizan en una secuencia planificada para mover los dientes de forma gradual.",
        "La valoración ortodóncica permite decidir si son adecuados. La frecuencia de cambio, el tiempo de uso y la duración dependen del plan individual. Los nombres comerciales históricos requieren confirmación de disponibilidad."
      ],
      [
        "Clear removable trays are used in a planned sequence to move teeth gradually.",
        "Orthodontic assessment determines suitability. Tray changes, wear and duration depend on the individual plan. Historical product names require availability confirmation."
      ],
      [
        "Transparente herausnehmbare Schienen bewegen die Zähne schrittweise nach einem Behandlungsplan.",
        "Eine kieferorthopädische Untersuchung klärt die Eignung. Wechselintervalle, Tragezeit und Dauer richten sich nach dem individuellen Plan. Historische Produktnamen müssen auf Verfügbarkeit geprüft werden."
      ]
    ]
  }
];

function expand(inputs,data){
 const prefix="/apel-ortodoncia/",roots=["ortodoncia/tratamientos/","en/orthodontics/treatments/","de/kieferorthopaedie/behandlungen/"],cats=["aparatos","appliances","apparaturen"],align=["alineadores","aligners","aligner"];
 const labels=[
 {catalog:"Tipos de aparatos",intro:"Conoce las opciones de aparatología descritas por APEL. Cada ficha explica su finalidad y los aspectos que deben valorarse antes de elegir un tratamiento.",open:"Conocer tratamiento",about:"¿En qué consiste?",care:"Qué debes tener en cuenta",related:"Otros tipos de aparatos",back:"Ver todos los aparatos",history:"Material histórico de APEL · pendiente de revisión",note:"Información educativa general, pendiente de aprobación por el equipo clínico. La indicación y disponibilidad deben confirmarse en consulta.",source:"Fuente clínica",cta:"Reserva tu cita",image:"Ilustración del material original de APEL"},
 {catalog:"Types of appliances",intro:"Explore the appliances described by APEL. Each page explains their purpose and what to consider before choosing treatment.",open:"Explore treatment",about:"What is it?",care:"What to consider",related:"Other appliance types",back:"View all appliances",history:"Historical APEL material · pending review",note:"General educational information, pending approval by the clinical team. Suitability and availability must be confirmed at consultation.",source:"Clinical reference",cta:"Book an appointment",image:"Illustration from original APEL material"},
 {catalog:"Arten von Apparaturen",intro:"Entdecken Sie die von APEL beschriebenen Apparaturen. Jede Seite erläutert Zweck und wichtige Überlegungen vor der Wahl einer Behandlung.",open:"Behandlung ansehen",about:"Was ist das?",care:"Was ist zu beachten?",related:"Weitere Apparaturen",back:"Alle Apparaturen ansehen",history:"Historisches APEL-Material · Prüfung ausstehend",note:"Allgemeine Gesundheitsinformation, vorbehaltlich der Freigabe durch das Praxisteam. Eignung und Verfügbarkeit sind im Beratungsgespräch zu klären.",source:"Fachliche Quelle",cta:"Termin vereinbaren",image:"Abbildung aus ursprünglichem APEL-Material"}
 ];
 const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const route=(item,i)=>prefix+roots[i]+(item.sections[0]===11?align[i]:cats[i]+"/"+item.slug[i])+"/";
 const catalog=i=>prefix+roots[i]+cats[i]+"/";
 const mainOf=s=>s.slice(s.indexOf("<main"),s.indexOf("</main>")+7);
 const section=(s,n)=>{let id="o-aparatos-"+String(n).padStart(2,"0");let start=s.indexOf('<div id="'+id+'"');if(start<0)throw Error(id);return s.slice(start,s.indexOf("</div>",start)+6)};
 const originalImage=(item,i)=>item.photo?'<img src="'+prefix+'assets/media/recovered-appliances-'+item.photo+'.webp" alt="'+esc(item.title[i])+'" width="840" height="370" loading="lazy">':"";
 const reference=item=>[item.source,item.extraSource].filter(Boolean).map(s=>'<a href="'+esc(s[1])+'">'+esc(s[0])+'</a>').join(" · ");
 const result={};
 for(let i=0;i<3;i++){
  const src=inputs[roots[i]+cats[i]+"/index.html"],ali=inputs[roots[i]+align[i]+"/index.html"],L=labels[i];
  const raw=mainOf(src),intro=section(raw,1)+section(raw,2),notice=raw.match(/<p class="notice" id="review">[\s\S]*?<\/p>/)[0];
  const cover=raw.slice(raw.indexOf('<div class="treatment-cover">'),raw.indexOf('<div class="wrap reading-section'));
  const booking=cover.match(/<a href="([^"]+)" class=button>/)[1];
  function shell(item,main){
    let out=src.replace(raw,main).replace(/<title>.*?<\/title>/,'<title>'+esc(item.title[i])+' | APEL</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+esc(item.copy[i][0])+'">');
    // Canonical, alternates and language selector only; do not rewrite menu parent.
    out=out.replace(/<link rel="canonical" href="[^"]*">/,'<link rel="canonical" href="'+route(item,i)+'">');
    for(let k=0;k<3;k++){
      const lang=["es","en","de"][k];
      out=out.replace('<link rel="alternate" hreflang="'+lang+'" href="'+catalog(k)+'">','<link rel="alternate" hreflang="'+lang+'" href="'+route(item,k)+'">');
      out=out.replace('href="'+catalog(k)+'" hreflang="'+lang+'"','href="'+route(item,k)+'" hreflang="'+lang+'"');
    }
    out=out.replace('href="'+catalog(i)+'" aria-current="page"','href="'+catalog(i)+'" ');
    return out;
  }
  function card(item){
   const ids=item.sections.map(n=>'<span id="o-aparatos-'+String(n).padStart(2,"0")+'" class="atz-legacy-anchor"></span>').join("");
   return '<article class="atz-treatment-card">'+ids+'<a href="'+route(item,i)+'"><div class="atz-treatment-card-visual">'+(originalImage(item,i)||'<span class="atz-treatment-card-mark" aria-hidden="true">+</span>')+'</div><div class="atz-treatment-card-copy"><h2>'+esc(item.title[i])+'</h2><p>'+esc(item.copy[i][0])+'</p><span class="atz-treatment-card-action">'+L.open+' <span aria-hidden="true">→</span></span></div></a></article>';
  }
  const catalogMain='<main id="content" tabindex="-1">'+cover+'<section class="wrap section atz-treatment-catalog">'+notice+'<div class="atz-catalog-intro">'+intro+'<p>'+esc(L.intro)+'</p></div><div class="atz-treatment-grid">'+data.map(card).join("")+'</div></section></main>';
  result[roots[i]+cats[i]+"/index.html"]=src.replace(raw,catalogMain);
  for(const item of data){
   let historical=item.sections.map(n=>section(raw,n)).join("");
   if(item.sections[0]===11){
    const ar=mainOf(ali).match(/<article class="reader">([\s\S]*?)<\/article>/)[1].replace(/<p class="notice" id="review">[\s\S]*?<\/p>/,"");
    historical+=ar;
   }
   const ownCover=cover.replace(/<h1>.*?<\/h1>/,"<h1>"+esc(item.title[i])+"</h1>").replace('<div class="treatment-cover">','<div class="treatment-cover"'+(item.photo?' data-hero-image="recovered-appliances-'+item.photo+'.webp"':'')+'>').replace(/(<a href="[^"]+" class=button>)[\s\S]*?<\/a>/,"$1"+L.cta+"</a>");
   const related=data.filter(x=>x!==item).map(x=>'<li><a href="'+route(x,i)+'">'+esc(x.title[i])+'<span aria-hidden="true">→</span></a></li>').join("");
   const content='<main id="content" tabindex="-1">'+ownCover+'<div class="wrap reading-section article-layout treatment-reading atz-treatment-detail"><article class="reader"><p class="notice" id="review">'+esc(L.note)+'</p><section><h2>'+L.about+'</h2><p>'+esc(item.copy[i][0])+'</p></section>'+(item.photo?'<figure class="atz-treatment-figure">'+originalImage(item,i)+'<figcaption>'+L.image+'</figcaption></figure>':'')+'<section><h2>'+L.care+'</h2><p>'+esc(item.copy[i][1])+'</p></section><p class="atz-clinical-reference">'+L.source+': '+reference(item)+'</p><div class="action-row"><a href="'+booking+'" class="button">'+L.cta+'</a></div><details class="atz-historical-source"><summary>'+L.history+'</summary><p class="notice">'+esc(L.note)+'</p>'+historical+'</details></article><aside class="atz-related-treatment"><p class="atz-context-kicker">'+L.catalog+'</p><h2>'+L.related+'</h2><ul class="link-list">'+related+'</ul><a href="'+catalog(i)+'" class="button secondary">'+L.back+'</a></aside></div></main>';
   result[route(item,i).slice(prefix.length)+"index.html"]=shell(item,content);
  }
 }
 return result;
}


function enrich(result,editorial){
 const prefix="/apel-ortodoncia/",roots=["ortodoncia/tratamientos/","en/orthodontics/treatments/","de/kieferorthopaedie/behandlungen/"],cats=["aparatos","appliances","apparaturen"],align=["alineadores","aligners","aligner"];
 const labels=[
 ["¿En qué consiste?","¿Para quién está indicado?","¿Cómo funciona el tratamiento?","Ventajas y limitaciones","Cuidados durante el tratamiento","Preguntas frecuentes","Tu tratamiento comienza con una valoración","Cada sonrisa requiere un diagnóstico individual. En consulta podrás conocer las opciones adecuadas para tu caso y confirmar su disponibilidad.","Reserva tu cita","Información general: no sustituye una valoración profesional."],
 ["What is it?","Who might benefit?","How does treatment work?","Benefits and limitations","Care during treatment","Frequently asked questions","Your treatment begins with an assessment","Every smile needs an individual diagnosis. At consultation you can discuss suitable options and confirm availability.","Book an appointment","General information: not a substitute for professional assessment."],
 ["Was ist das?","Für wen kommt es infrage?","Wie funktioniert die Behandlung?","Vorteile und Grenzen","Pflege während der Behandlung","Häufige Fragen","Ihre Behandlung beginnt mit einer Untersuchung","Jedes Lächeln erfordert eine individuelle Diagnose. Im Beratungsgespräch lassen sich geeignete Optionen und deren Verfügbarkeit klären.","Termin vereinbaren","Allgemeine Information: Sie ersetzt keine fachliche Untersuchung."]
 ];
 const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const traces={};
 for(let i=0;i<3;i++){
  const L=labels[i];
  const cat=roots[i]+cats[i]+"/index.html";
  result[cat]=result[cat].replace(/<p class="notice" id="review">[\s\S]*?<\/p>/,'<p class="atz-education-note" id="review">'+esc(L[9])+'</p>');
  for(const item of editorial.items){
   const file=roots[i]+(item.sections[0]===11?align[i]:cats[i]+"/"+item.slug[i])+"/index.html";
   let s=result[file]; if(!s)throw Error(file);
   const archive=s.match(/<details class="atz-historical-source">([\s\S]*?)<\/details>/);
   if(!archive)throw Error("missing historical content "+file);
   traces[file]=[...archive[1].matchAll(/data-apel-block="([^"]+)"/g)].map(m=>m[1]);
   const anchors=[...archive[1].matchAll(/<div id="([^"]+)" data-apel-section=/g)].map(m=>'<span id="'+esc(m[1])+'" class="atz-legacy-detail-anchor" aria-hidden="true"></span>').join("");
   const figure=s.match(/<figure class="atz-treatment-figure">[\s\S]*?<\/figure>/)?.[0].replace(/<figcaption>[\s\S]*?<\/figcaption>/,"")||"";
   const c=item.copy[i];
   const block=(n)=>'<section class="atz-editorial-section" data-editorial-section="'+n+'"><h2>'+esc(L[n])+'</h2><p>'+esc(c[n])+'</p></section>';
   const faq='<section class="atz-editorial-section atz-treatment-faq" data-editorial-section="5"><h2>'+esc(L[5])+'</h2>'+[5,7].map(n=>'<details class="atz-treatment-question"><summary>'+esc(c[n])+'</summary><p>'+esc(c[n+1])+'</p></details>').join("")+'</section>';
   const booking=s.match(/<a href="([^"]+)" class="button">[^<]+<\/a><\/div><details class="atz-historical-source">/)?.[1];if(!booking)throw Error("booking "+file);
   const article='<article class="reader atz-editorial-treatment" data-editorial-status="pending-clinical-review">'+anchors+block(0)+figure+block(1)+block(2)+block(3)+block(4)+faq+'<section class="atz-editorial-cta"><h2>'+esc(L[6])+'</h2><p>'+esc(L[7])+'</p><a href="'+booking+'" class="button">'+esc(L[8])+'</a><p class="atz-education-note" id="review">'+esc(L[9])+'</p></section></article>';
   s=s.replace(/<article class="reader">[\s\S]*?<\/article>/,article);
   result[file]=s;
  }
 }
 return {pages:result,traces};
}

const root=process.argv[2];if(!root)throw Error('Pass generated site root');
const paths=["ortodoncia/tratamientos/aparatos/index.html","en/orthodontics/treatments/appliances/index.html","de/kieferorthopaedie/behandlungen/apparaturen/index.html","ortodoncia/tratamientos/alineadores/index.html","en/orthodontics/treatments/aligners/index.html","de/kieferorthopaedie/behandlungen/aligner/index.html"];
const inputs=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
const editorial=JSON.parse(fs.readFileSync(new URL('./clinical-editorial.json',import.meta.url),'utf8'));
function applyApplianceMedia(html,path){
 const isCatalog=/\/(?:aparatos|appliances|apparaturen)\/index\.html$/.test(path),isRemovable=/\/(?:aparatologia-removible|removable-appliances|herausnehmbare-apparaturen)\/index\.html$/.test(path);
 if(!isCatalog&&!isRemovable)return html;
 const old=html.match(/<div class="treatment-cover"(?: data-hero-image="[^"]+")?>/);if(!old)throw Error("Missing appliance cover "+path);
 const hero=isCatalog?"apel-hero-tipos-aparatos-desktop.webp":"apel-ort-001-hero-aparatologia-removible.webp";
 const mobile=isCatalog?"apel-hero-tipos-aparatos-movil.webp":"apel-ort-001-hero-aparatologia-removible-movil-bases.webp";
 let s=html.replace(old[0],'<div class="treatment-cover" data-hero-image="'+hero+'" data-hero-mobile="'+mobile+'">');
 s=s.replace(/(<img src="\/apel-ortodoncia\/assets\/media\/)recovered-appliances-removable\.webp("[^>]*?)width="840" height="370"/g,'$1apel-ort-001-aparatologia-removible.webp$2width="1600" height="800"');
 return s;
}
function applyFunctionalMedia(html,path){
 const isCatalog=/\/(?:aparatos|appliances|apparaturen)\/index\.html$/.test(path),isFunctional=/\/(?:aparatologia-funcional|functional-appliances|funktionsapparaturen)\/index\.html$/.test(path);
 if(!isCatalog&&!isFunctional)return html;
 let s=html;
 if(isFunctional)s=s.replace('data-hero-image="recovered-appliances-functional.webp"','data-hero-image="apel-ort-002-aparatologia-funcional-hero.webp" data-hero-mobile="apel-ort-002-hero-aparatologia-funcional-movil.webp"');
 return s.replace(/(<img src="\/apel-ortodoncia\/assets\/media\/)recovered-appliances-functional\.webp("[^>]*?)width="840" height="370"/g,'$1apel-ort-002-aparatologia-funcional.webp$2width="1600" height="800"');
}
function applyHabitMedia(html,path){
 const isCatalog=/\/(?:aparatos|appliances|apparaturen)\/index\.html$/.test(path),isHabit=/\/(?:aparatos-rompehabitos|habit-breaking-appliances|gewohnheitsentwoehnung)\/index\.html$/.test(path);
 if(!isCatalog&&!isHabit)return html;
 const lang=html.match(/<html lang="([^"]+)"/)?.[1];
 const alt={es:"Modelo dental con aparato rompehábitos de alambre",en:"Dental model with a wire habit-breaking appliance",de:"Zahnmodell mit einer Apparatur zur Gewohnheitsentwöhnung aus Draht"}[lang];if(!alt)throw Error("Unknown language "+path);
 const img='<img src="/apel-ortodoncia/assets/media/apel-ort-003-aparatos-rompehabitos.webp" alt="'+alt+'" width="1600" height="800" loading="lazy">';
 if(isCatalog){
  const card=html.match(/<article class="atz-treatment-card atz-catalog-text-card atz-catalog-wide">[\s\S]*?<\/article>/)?.[0];if(!card||!card.includes('id="o-aparatos-05"'))throw Error("Missing habit card "+path);
  return html.replace(card,card.replace('atz-catalog-text-card atz-catalog-wide','atz-catalog-feature atz-catalog-habit').replace('<div class="atz-treatment-card-copy">','<div class="atz-treatment-card-visual">'+img+'</div><div class="atz-treatment-card-copy">'));
 }
 if(!html.includes('<div class="treatment-cover">'))throw Error("Missing habit cover "+path);
 const first=html.match(/<section class="atz-editorial-section" data-editorial-section="0">[\s\S]*?<\/section>/)?.[0];if(!first)throw Error("Missing first section "+path);
 return html.replace('<div class="treatment-cover">','<div class="treatment-cover" data-hero-image="apel-ort-003-hero-aparatos-rompehabitos.webp" data-hero-mobile="apel-ort-003-hero-aparatos-rompehabitos-movil.webp">').replace(first,first+'<figure class="atz-treatment-figure">'+img+'</figure>');
}
function applyMetalBracesMedia(html,path){
 const isCatalog=/\/(?:aparatos|appliances|apparaturen)\/index\.html$/.test(path),isConv=/\/(?:brackets-convencionales|conventional-braces|konventionelle-brackets)\/index\.html$/.test(path),isSelf=/\/(?:brackets-autoligables|self-ligating-braces|selbstligierende-brackets)\/index\.html$/.test(path);
 if(!isCatalog&&!isConv&&!isSelf)return html;
 const lang=html.match(/<html lang="([^"]+)"/)?.[1];
 const alt={es:["Modelo dental con brackets metálicos convencionales","Modelo dental con brackets metálicos autoligables"],en:["Dental model with conventional metal braces","Dental model with self-ligating metal braces"],de:["Zahnmodell mit konventionellen Metallbrackets","Zahnmodell mit selbstligierenden Metallbrackets"]}[lang];if(!alt)throw Error("Unknown language "+path);
 const names=["apel-ort-004-brackets-convencionales-metalicos.webp","apel-ort-005-brackets-autoligables-metalicos.webp"];
 const img=i=>'<img src="/apel-ortodoncia/assets/media/'+names[i]+'" alt="'+alt[i]+'" width="1600" height="800" loading="lazy">';
 if(isCatalog){
  let seen=0;const s=html.replace(/<article class="atz-treatment-card[^"]*">[\s\S]*?<\/article>/g,card=>{
   if(card.includes('id="o-aparatos-06"')){seen++;return card.replace('class="atz-treatment-card atz-catalog-text-card"','class="atz-treatment-card"').replace('<div class="atz-treatment-card-copy">','<div class="atz-treatment-card-visual">'+img(0)+'</div><div class="atz-treatment-card-copy">');}
   if(card.includes('id="o-aparatos-07"')){seen++;return card.replace(/<img[^>]*recovered-appliances-aesthetic-self\.webp[^>]*>/,img(1));}
   return card;
  });if(seen!==2||!names.every(n=>s.includes(n)))throw Error("Missing braces cards "+path);return s;
 }
 const i=isConv?0:1,hero=isConv?"apel-ort-004-hero-brackets-convencionales-metalicos":"apel-ort-005-hero-brackets-autoligables";
 let s=html.replace(/<div class="treatment-cover"[^>]*>/,'<div class="treatment-cover" data-hero-image="'+hero+'.webp" data-hero-mobile="'+hero+'-movil.webp">');
 if(isConv){const first=s.match(/<section class="atz-editorial-section" data-editorial-section="0">[\s\S]*?<\/section>/)?.[0];if(!first)throw Error("Missing intro "+path);s=s.replace(first,first+'<figure class="atz-treatment-figure">'+img(0)+'</figure>');}
 else{s=s.replace(/<img[^>]*recovered-appliances-aesthetic-self\.webp[^>]*>/g,img(1));}
 if(!s.includes(names[i]))throw Error("Missing detail "+path);
 return s;
}
function adaptMetalCardPortraits(html,path){
 if(!/\/(?:aparatos|appliances|apparaturen)\/index\.html$/.test(path))return html;
 const portraits={"apel-ort-004-brackets-convencionales-metalicos.webp":"apel-ort-004-hero-brackets-convencionales-metalicos-movil.webp","apel-ort-005-brackets-autoligables-metalicos.webp":"apel-ort-005-hero-brackets-autoligables-movil.webp"};
 let count=0;
 const result=html.replace(/<div class="atz-treatment-card-visual">(<img[^>]*src="\/apel-ortodoncia\/assets\/media\/([^"]+)"[^>]*>)<\/div>/g,(all,img,name)=>{
  if(!Object.prototype.hasOwnProperty.call(portraits,name))return all;
  count++;
  return '<div class="atz-treatment-card-visual atz-catalog-portrait"><picture><source media="(min-width:1200px)" type="image/webp" srcset="/apel-ortodoncia/assets/media/'+portraits[name]+'">'+img+'</picture></div>';
 });
 if(count!==2)throw Error("Expected two metal braces cards "+path);
 return result;
}
const remainingMedia=[{"routes":["ortodoncia/tratamientos/aparatos/brackets-esteticos/index.html","en/orthodontics/treatments/appliances/aesthetic-braces/index.html","de/kieferorthopaedie/behandlungen/apparaturen/aesthetische-brackets/index.html"],"old":"recovered-appliances-aesthetic.webp","desktop":"apel-ort-006-hero-brackets-esteticos-ceramicos.webp","mobile":"apel-ort-006-hero-brackets-esteticos-ceramicos-movil-centrado.webp","detail":"apel-ort-006-brackets-esteticos-ceramicos.webp","cls":"atz-aesthetic-visual","portrait":true,"alt":{"es":"Modelo dental con brackets estéticos cerámicos","en":"Dental model with aesthetic ceramic braces","de":"Zahnmodell mit ästhetischen Keramikbrackets"},"parts":{"es":["Brackets","estéticos"],"en":["Aesthetic","braces"],"de":["Ästhetische","Brackets"]}},{"routes":["ortodoncia/tratamientos/aparatos/brackets-linguales/index.html","en/orthodontics/treatments/appliances/lingual-braces/index.html","de/kieferorthopaedie/behandlungen/apparaturen/linguale-brackets/index.html"],"old":"recovered-appliances-lingual.webp","desktop":"apel-ort-007-hero-brackets-linguales.webp","mobile":"apel-ort-007-hero-brackets-linguales-movil.webp","detail":"apel-ort-007-brackets-linguales.webp","cls":"atz-lingual-visual","portrait":true,"alt":{"es":"Modelo dental con brackets en la cara interna de los dientes","en":"Dental model with braces on the inner surfaces of the teeth","de":"Zahnmodell mit Brackets an den Zahninnenseiten"},"parts":{"es":["Brackets","linguales"],"en":["Lingual","braces"],"de":["Linguale","Brackets"]}},{"routes":["ortodoncia/tratamientos/alineadores/index.html","en/orthodontics/treatments/aligners/index.html","de/kieferorthopaedie/behandlungen/aligner/index.html"],"old":"recovered-appliances-aligner.webp","desktop":"apel-ort-008-hero-alineadores-transparentes.webp","mobile":"apel-ort-008-hero-alineadores-transparentes-movil.webp","detail":"apel-ort-008-alineadores-transparentes.webp","cls":"atz-aligner-visual","portrait":false,"alt":{"es":"Alineador transparente y modelo dental con férula","en":"Clear aligner and dental model wearing an aligner","de":"Transparenter Aligner und Zahnmodell mit Schiene"},"parts":{"es":["Alineadores","transparentes"],"en":["Clear","aligners"],"de":["Transparente","Aligner"]}}];
function applyRemainingMedia(html,path,media){
 const catalog=/\/(?:aparatos|appliances|apparaturen)\/index\.html$/.test(path);
 const targets=catalog?media:media.filter(m=>m.routes.includes(path));
 if(!targets.length)return html;
 const lang=html.match(/<html lang="([^"]+)"/)?.[1];
 let s=html;
 for(const m of targets){
  if(!m.alt[lang])throw Error("Unknown language "+path);
  const img='<img src="/apel-ortodoncia/assets/media/'+m.detail+'" alt="'+m.alt[lang]+'" width="1600" height="800" loading="lazy">';
  if(catalog){
   let n=0;
   s=s.replace(/<div class="atz-treatment-card-visual">(<img[^>]*>)<\/div>/g,(all,old)=>{if(!old.includes(m.old))return all;n++;
    if(m.portrait)return '<div class="atz-treatment-card-visual atz-catalog-portrait"><picture><source media="(min-width:1200px)" type="image/webp" srcset="/apel-ortodoncia/assets/media/'+m.mobile+'">'+img+'</picture></div>';
    return '<div class="atz-treatment-card-visual">'+img+'</div>';
   });
   if(n!==1)throw Error("Missing catalogue image "+path+" "+m.old);
  }else{
   const old='<div class="treatment-cover" data-hero-image="'+m.old+'">';
   if(!s.includes(old))throw Error("Missing cover "+path);
   s=s.replace(old,'<div class="treatment-cover" data-hero-image="'+m.desktop+'" data-hero-mobile="'+m.mobile+'">');
   let n=0;s=s.replace(/<img[^>]*>/g,old=>{if(!old.includes(m.old))return old;n++;return img;});if(n!==1)throw Error("Missing detail image "+path);
  }
 }
 return s;
}
const {redesignCatalog,catalogEditorial}=await import("./enrich-appliance-catalog.mjs");
for(const [p,html] of Object.entries(enrich(expand(inputs,data),editorial).pages)){const f=path.join(root,p);fs.mkdirSync(path.dirname(f),{recursive:true});const i=paths.slice(0,3).indexOf(p);fs.writeFileSync(f,applyRemainingMedia(adaptMetalCardPortraits(applyMetalBracesMedia(applyHabitMedia(applyFunctionalMedia(applyApplianceMedia(i<0?html:redesignCatalog(html,catalogEditorial[i]),p),p),p),p),p),p,remainingMedia));}
