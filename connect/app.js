import {ACTIVE_STATES,TERMINAL_STATES,canTransition,isISODate,validateSchedule,messageFingerprint,messageEligibility} from "./core.mjs";

"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const key="apel-connect-demo-v1";
const units={Ortodoncia:{logo:"o-logo.png",hero:"Tu próxima consulta comienza aquí.",intro:"Orientación y solicitudes de cita con el equipo de APEL Ortodoncia.",services:["Primera valoración","Control de ortodoncia","Alineadores","Segunda opinión"],staff:["Equipo O-1","Equipo O-2"],contact:"../ortodoncia/contacto/",treatments:"../ortodoncia/tratamientos/",faq:"../ortodoncia/pacientes/preguntas-frecuentes/"},Dental:{logo:"d-logo.png",hero:"Hablemos de tu salud dental.",intro:"Solicita una consulta con el equipo de APEL Dental.",services:["Primera valoración","Limpieza dental","Estética dental","Endodoncia","Implantes","Odontología infantil","Otra especialidad"],staff:["Equipo D-1","Equipo D-2"],contact:"../dental/contacto/",treatments:"../dental/tratamientos/"}};
const names=["Paciente de prueba 01","Paciente de prueba 02","Paciente de prueba 03","Paciente de prueba 04"];
const statusLabels={pending:"Pendiente",scheduled:"Programada",confirmed:"Confirmada",reschedule:"Reprogramar",cancelled:"Cancelada",completed:"Atendida",noshow:"No asistió"};
const active=[...ACTIVE_STATES];
const fmtDate=d=>new Intl.DateTimeFormat("es-SV",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(d+"T12:00:00Z"));
const today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/El_Salvador",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function addDays(d,n){let t=new Date(d+"T12:00:00Z");t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
function weekStart(d){let day=new Date(d+"T12:00:00Z").getUTCDay();return addDays(d,-((day+6)%7))}
const shortDate=d=>new Intl.DateTimeFormat("es-SV",{weekday:"short",day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(d+"T12:00:00Z"));
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function seed(){const d=addDays(today(),1);return {next:4,bookings:[
{id:"AP-001",name:names[0],unit:"Ortodoncia",service:"Control de ortodoncia",preferred:d,period:"Mañana",date:d,time:"09:00",duration:30,staff:"Equipo O-1",status:"confirmed",consent:true},
{id:"AP-002",name:names[1],unit:"Dental",service:"Primera valoración",preferred:d,period:"Tarde",date:"",time:"",duration:30,staff:"",status:"pending",consent:true},
{id:"AP-003",name:names[2],unit:"Dental",service:"Limpieza dental",preferred:d,period:"Mañana",date:d,time:"10:00",duration:45,staff:"Equipo D-1",status:"scheduled",consent:false}],messages:[]}}
let state;
try{state=JSON.parse(localStorage.getItem(key));if(!state||!Array.isArray(state.bookings)||!Array.isArray(state.messages)||!Number.isInteger(state.next))state=seed()}catch{state=seed()}
let unit="Ortodoncia", mode="patient", view="home", tab="list",selected=null,week=weekStart(today()),timer;
let selectedDemoPatient=names[0];
function persist(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.remove("hidden");clearTimeout(timer);timer=setTimeout(()=>t.classList.add("hidden"),4200)}
const pill=s=>'<span class="pill '+esc(s)+'">'+esc(statusLabels[s]||s)+'</span>';
function setUnit(u){if(!units[u])return;unit=u;$("#chatUnitPicker").value=u;$("#selectO").setAttribute("aria-pressed",u==="Ortodoncia");$("#selectD").setAttribute("aria-pressed",u==="Dental");$("#unitLogo").src="../assets/media/"+units[u].logo;$("#unitLogo").alt="APEL "+u;$("#heroTitle").textContent=units[u].hero;$("#heroText").textContent=units[u].intro;$("#hero").classList.toggle("dental",u==="Dental");$("#chatUnit").textContent="APEL "+u+" · Atención al paciente";renderChat("home")}
function setMode(m){mode=m;$("#patient").classList.toggle("hidden",m!=="patient");$("#staff").classList.toggle("hidden",m!=="staff");$("#patientMode").setAttribute("aria-pressed",m==="patient");$("#staffMode").setAttribute("aria-pressed",m==="staff");if(m==="staff")renderAdmin();else renderChat("home")}
const option=(text,action)=>'<button class="chat-option" data-chat="'+action+'"><span>'+text+'</span><span class="mark" aria-hidden="true">›</span></button>';
const back='<button class="back" data-chat="home">Volver a las opciones</button>';
function renderChat(v){
view=v;let out="";
if(v==="home")out='<div class="bubble">¡Hola! Bienvenido a APEL '+unit+'. ¿En qué podemos ayudarte?</div><div class="options">'+option("Solicitar una cita","book")+option("Consultar, confirmar o cambiar mi cita","my")+option("Conocer tratamientos","treatments")+option("Horarios y ubicación","contact")+option("Hablar con recepción","reception")+'</div><small>Selecciona una opción. No necesitas escribir datos personales.</small>';
if(v==="book")out='<div class="bubble">Vamos a preparar tu solicitud. Recepción te propondrá una fecha disponible.</div><form id="requestForm" class="form"><label>Paciente de prueba<select name="name">'+names.map(n=>'<option>'+n+'</option>').join("")+'</select></label><label>Motivo de consulta<select name="service">'+units[unit].services.map(s=>'<option>'+s+'</option>').join("")+'</select></label><div class="pair"><label>Día preferido<input name="preferred" type="date" min="'+today()+'" max="'+addDays(today(),90)+'" value="'+addDays(today(),1)+'" required></label><label>Horario preferido<select name="period"><option>Mañana</option><option>Tarde</option><option>Indiferente</option></select></label></div><label class="check"><input type="checkbox" name="consent">Simular autorización para confirmaciones y recordatorios por WhatsApp.</label><div class="subtle">No es una reserva confirmada. La prueba no recoge teléfonos ni datos reales.</div><button class="btn full" type="submit">Enviar solicitud de prueba</button></form>'+back;
if(v==="my"){const mine=state.bookings.filter(b=>b.unit===unit&&b.name===selectedDemoPatient);out='<div class="bubble">Consulta las citas ficticias de una identidad de prueba. En producción, cada paciente accederá solo a las suyas con verificación.</div><label>Identidad de prueba<select id="demoPatientFilter" aria-label="Seleccionar paciente ficticio">'+names.map(n=>'<option '+(n===selectedDemoPatient?'selected':'')+'>'+esc(n)+'</option>').join("")+'</select></label>'+mine.map(b=>'<div class="booking"><div class="booking-top"><strong>'+esc(b.id)+' · '+esc(b.name)+'</strong>'+pill(b.status)+'</div><p>'+esc(b.service)+' · '+(b.date?esc(fmtDate(b.date)+" · "+b.time):"Sin fecha asignada")+'</p><div class="actions">'+(b.status==="scheduled"?'<button class="btn" data-patient="confirm" data-id="'+b.id+'">Confirmar asistencia</button>':"")+(["scheduled","confirmed"].includes(b.status)?'<button class="btn secondary" data-patient="reschedule" data-id="'+b.id+'">Solicitar cambio</button>':"")+(["pending","scheduled","confirmed"].includes(b.status)?'<button class="btn secondary" data-patient="cancel" data-id="'+b.id+'">Cancelar</button>':"")+'</div></div>').join("")+(mine.length?"":'<p class="muted">No hay citas de prueba en esta unidad.</p>')+back;}
if(v==="treatments")out='<div class="bubble">Estas son las áreas que puedes explorar en el portal de APEL '+unit+'. No podemos recomendarte un tratamiento sin una valoración profesional.</div><div class="options">'+units[unit].services.map(s=>'<div class="booking">'+esc(s)+'</div>').join("")+'</div><a class="btn secondary full" href="'+units[unit].treatments+'" target="_blank" rel="noopener">Ver tratamientos en el portal</a>'+(units[unit].faq?'<a class="btn secondary full" href="'+units[unit].faq+'" target="_blank" rel="noopener">Preguntas frecuentes</a>':"")+option("Solicitar valoración","book")+back;
if(v==="contact")out='<div class="bubble">Consulta los datos de contacto publicados en el portal de APEL '+unit+'. Los horarios y direcciones están pendientes de confirmación por la clínica.</div><a class="btn secondary full" href="'+units[unit].contact+'" target="_blank" rel="noopener">Ver contacto y ubicación</a>'+back;
if(v==="reception")out='<div class="bubble">El equipo de recepción puede ayudarte con citas, costes y cuestiones administrativas. La conexión real con WhatsApp todavía no está activada.</div><div class="subtle">En el sistema final, este paso trasladará la conversación al número autorizado de APEL. En esta versión no se realizan llamadas ni se envían mensajes.</div><a class="btn secondary full" href="'+units[unit].contact+'" target="_blank" rel="noopener">Ver datos de contacto publicados</a>'+option("Solicitar cita de prueba","book")+back;
$("#chatBody").innerHTML=out;
}
function makeMessage(b,type){
const error=messageEligibility(b,type,state.messages);if(error){toast(error);return false}
const fingerprint=messageFingerprint(b,type);
const text=type==="reminder"?"Hola, "+b.name+". Te recordamos tu cita el "+fmtDate(b.date)+" a las "+b.time+" en APEL "+b.unit+". Por favor confirma tu asistencia o solicita un cambio.":"Hola, "+b.name+". Hemos programado tu cita en APEL "+b.unit+" el "+fmtDate(b.date)+" a las "+b.time+". Puedes confirmar tu asistencia o solicitar un cambio.";
state.messages.unshift({fingerprint,id:b.id,type,text,at:new Date().toISOString()});persist();toast("Mensaje simulado; no se ha enviado WhatsApp.");return true
}
function patientAction(id,action){
 const b=state.bookings.find(x=>x.id===id&&x.unit===unit&&x.name===selectedDemoPatient);
 if(!b)return;
 const target={confirm:"confirmed",reschedule:"reschedule",cancel:"cancelled"}[action];
 if(!target||!canTransition(b.status,target)){toast("Ese cambio de estado no está permitido.");return}
 if(target==="cancelled"&&!confirm("¿Cancelar esta cita de prueba?"))return;
 b.status=target;persist();renderChat("my");
 toast({confirmed:"Asistencia confirmada en la demo.",reschedule:"Solicitud de cambio registrada.",cancelled:"Cita de prueba cancelada."}[target]);
}
function filtered(){return state.bookings.filter(b=>(!$("#unitFilter").value||b.unit===$("#unitFilter").value)&&(!$("#statusFilter").value||b.status===$("#statusFilter").value))}
function renderAdmin(){
const all=state.bookings, cards=[["Solicitudes pendientes",all.filter(b=>b.status==="pending"||b.status==="reschedule").length],["Citas programadas",all.filter(b=>b.status==="scheduled").length],["Asistencias confirmadas",all.filter(b=>b.status==="confirmed").length],["Mensajes simulados",state.messages.length]];
$("#stats").innerHTML=cards.map(([l,n])=>'<div class="stat"><span>'+l+'</span><strong>'+n+'</strong></div>').join("");
$$("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.tab===tab));$("#panelTitle").textContent={list:"Solicitudes y citas",calendar:"Agenda semanal",messages:"WhatsApp simulado"}[tab];
$("#statusFilter").hidden=tab==="messages";$("#unitFilter").hidden=tab==="messages";
const list=filtered();
if(tab==="list")$("#adminContent").innerHTML=list.length?'<div class="table-scroll"><table><thead><tr><th>Paciente</th><th>Unidad</th><th>Fecha</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+list.map(b=>'<tr><td><strong>'+esc(b.name)+'</strong><small>'+esc(b.id+' · '+b.service)+'</small></td><td>'+esc(b.unit)+'</td><td>'+(b.date?esc(shortDate(b.date)+' · '+b.time):'<small>Por asignar</small>')+'</td><td>'+pill(b.status)+'</td><td><button class="btn secondary" data-open="'+b.id+'">Abrir</button></td></tr>').join("")+'</tbody></table></div>':'<div class="empty">No hay citas con estos filtros.</div>';
if(tab==="calendar")$("#adminContent").innerHTML='<div class="panel-head"><div class="weeknav"><button class="btn secondary" data-week="-7" aria-label="Semana anterior">‹</button><strong>'+esc(shortDate(week)+' – '+shortDate(addDays(week,6)))+'</strong><button class="btn secondary" data-week="7" aria-label="Semana siguiente">›</button></div><button class="btn secondary" data-week="today">Hoy</button></div><div class="table-scroll"><div class="week">'+Array.from({length:7},(_,i)=>{let d=addDays(week,i);return '<div class="day"><div class="day-title">'+esc(new Intl.DateTimeFormat("es-SV",{weekday:"short",timeZone:"UTC"}).format(new Date(d+"T12:00:00Z")))+'<strong>'+Number(d.slice(-2))+'</strong></div>'+list.filter(b=>b.date===d&&active.includes(b.status)).sort((a,b)=>a.time.localeCompare(b.time)).map(b=>'<button class="event" data-open="'+b.id+'"><strong>'+esc(b.time)+'</strong>'+esc(b.name)+'<br>'+esc(b.unit)+'</button>').join("")+'</div>'}).join("")+'</div></div><div class="subtle">Solo se muestran citas programadas y confirmadas. La agenda y los equipos son ficticios.</div>';
if(tab==="messages")$("#adminContent").innerHTML='<div class="log"><div class="subtle">Registro de simulación. No se conecta a WhatsApp. En producción, el envío dependerá del consentimiento, de la plantilla aprobada y de la fecha de cita.</div>'+(state.messages.length?state.messages.map(m=>'<article class="log-item"><header><strong>'+esc(m.id)+' · '+(m.type==="reminder"?"Recordatorio":"Confirmación")+'</strong><span class="pill">Simulado</span></header><p>'+esc(m.text)+'</p><small>'+esc(new Intl.DateTimeFormat("es-SV",{dateStyle:"short",timeStyle:"short",timeZone:"America/El_Salvador"}).format(new Date(m.at)))+'</small></article>').join(""):'<div class="empty">Todavía no hay mensajes. Abre una cita activa y simula un envío.</div>')+'</div>';
renderDetail();
}
function renderDetail(){
let b=state.bookings.find(b=>b.id===selected);if(!b){$("#detail").innerHTML='<div class="empty">Selecciona una cita para revisar sus datos, programarla y gestionar sus comunicaciones.</div>';return}
const terminal=["completed","cancelled","noshow"].includes(b.status), canEdit=!terminal;
$("#detail").innerHTML='<div class="booking-top"><strong>'+esc(b.id)+'</strong>'+pill(b.status)+'</div><h3>'+esc(b.name)+'</h3><div class="meta"><div><span>Unidad</span><strong>'+esc(b.unit)+'</strong></div><div><span>Motivo</span><strong>'+esc(b.service)+'</strong></div><div><span>Preferencia</span><strong>'+esc(fmtDate(b.preferred)+' · '+b.period)+'</strong></div><div><span>WhatsApp autorizado</span><strong>'+(b.consent?"Sí (simulado)":"No")+'</strong></div></div>'+(canEdit?'<form class="form" id="scheduleForm"><label>Equipo de prueba<select name="staff">'+units[b.unit].staff.map(x=>'<option '+(x===b.staff?"selected":"")+'>'+x+'</option>').join("")+'</select></label><div class="pair"><label>Fecha<input type="date" name="date" min="'+today()+'" max="'+addDays(today(),90)+'" value="'+esc(b.date||b.preferred)+'" required></label><label>Hora<input type="time" name="time" value="'+esc(b.time||"09:00")+'" required step="900"></label></div><label>Duración<select name="duration">'+[15,30,45,60,90].map(n=>'<option value="'+n+'" '+(n===b.duration?"selected":"")+'>'+n+' min</option>').join("")+'</select></label><div id="scheduleError" class="notice hidden" role="alert"></div><button class="btn full" type="submit">'+(active.includes(b.status)?"Actualizar programación":"Programar cita")+'</button></form>':"")+(active.includes(b.status)?'<div class="actions"><button class="btn secondary" data-staff="confirmation" '+(!b.consent?"disabled":"")+'>Simular confirmación</button><button class="btn secondary" data-staff="reminder" '+(!b.consent?"disabled":"")+'>Simular recordatorio</button></div><div class="actions">'+(b.status==="scheduled"?'<button class="btn secondary" data-staff="confirmed">Confirmar asistencia</button>':"")+'<button class="btn secondary" data-staff="completed">Marcar atendida</button><button class="btn secondary" data-staff="noshow">No asistió</button></div>':"")+(canEdit?'<button class="btn danger full" data-staff="cancelled">Cancelar cita</button>':"")+'<small>Los horarios y la disponibilidad son de demostración. No representa una reserva real.</small>';
}
function schedule(values){
 const b=state.bookings.find(x=>x.id===selected);
 if(!b||TERMINAL_STATES.includes(b.status))return "No se puede modificar esta cita.";
 const error=validateSchedule(values,{
   bookings:state.bookings,excludeId:b.id,staffOptions:units[b.unit].staff,
   today:today(),maxDate:addDays(today(),90)
 });
 if(error)return error;
 if(!canTransition(b.status,"scheduled"))return "No se puede programar desde este estado.";
 const {date,time,staff}=values,duration=Number(values.duration);
 const changed=b.date!==date||b.time!==time||b.staff!==staff||b.duration!==duration;
 Object.assign(b,{date,time,staff,duration,status:b.status==="confirmed"&&!changed?"confirmed":"scheduled"});
 persist();return "";
}
$("#chatUnitPicker").onchange=e=>setUnit(e.target.value);$("#patientMode").onclick=()=>setMode("patient");$("#staffMode").onclick=()=>setMode("staff");$("#selectO").onclick=()=>setUnit("Ortodoncia");$("#selectD").onclick=()=>setUnit("Dental");$("#chatHome").onclick=()=>renderChat("home");$("#heroBook").onclick=()=>{$("#chatBody").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"nearest"});renderChat("book")};
$("#chatBody").addEventListener("click",e=>{const c=e.target.closest("[data-chat]"),p=e.target.closest("[data-patient]");if(c)renderChat(c.dataset.chat);if(p)patientAction(p.dataset.id,p.dataset.patient)});
$("#chatBody").addEventListener("change",e=>{if(e.target.id==="demoPatientFilter"&&names.includes(e.target.value)){selectedDemoPatient=e.target.value;renderChat("my")}});
$("#chatBody").addEventListener("submit",e=>{if(e.target.id!=="requestForm")return;e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!names.includes(f.name)||!units[unit].services.includes(f.service)||!isISODate(f.preferred)||f.preferred<today()||f.preferred>addDays(today(),90)||!["Mañana","Tarde","Indiferente"].includes(f.period))return;let b={id:"AP-"+String(state.next++).padStart(3,"0"),name:f.name,unit,service:f.service,preferred:f.preferred,period:f.period,date:"",time:"",duration:30,staff:"",status:"pending",consent:f.consent==="on"};state.bookings.unshift(b);selectedDemoPatient=f.name;persist();selected=b.id;$("#chatBody").innerHTML='<div class="success"><strong>Solicitud registrada</strong><p>'+esc(b.id)+' · '+esc(b.service)+'</p><p>Recepción revisará tu preferencia de fecha. Tu cita aún no está confirmada.</p></div><button class="btn full" id="reviewStaff">Ver solicitud en recepción</button>'+option("Consultar mis citas","my")+back;$("#reviewStaff").onclick=()=>setMode("staff")});
$("#unitFilter").onchange=renderAdmin;$("#statusFilter").onchange=renderAdmin;
$$("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderAdmin()});
$("#adminContent").addEventListener("click",e=>{const o=e.target.closest("[data-open]"),w=e.target.closest("[data-week]");if(o){selected=o.dataset.open;renderDetail();if(innerWidth<1050)$("#detail").scrollIntoView({block:"start",behavior:"auto"})}if(w){week=w.dataset.week==="today"?weekStart(today()):addDays(week,Number(w.dataset.week));renderAdmin()}});
$("#detail").addEventListener("submit",e=>{if(e.target.id!=="scheduleForm")return;e.preventDefault();const error=schedule(Object.fromEntries(new FormData(e.target)));if(error){$("#scheduleError").textContent=error;$("#scheduleError").classList.remove("hidden");return}toast("Cita programada en la demo.");renderAdmin()});
$("#detail").addEventListener("click",e=>{
 const button=e.target.closest("[data-staff]");if(!button)return;
 const b=state.bookings.find(x=>x.id===selected);if(!b)return;
 const action=button.dataset.staff;
 if(action==="confirmation"||action==="reminder"){if(makeMessage(b,action))renderAdmin();return}
 if(!canTransition(b.status,action)){toast("Ese cambio de estado no está permitido.");return}
 if(action==="cancelled"&&!confirm("¿Cancelar la cita de prueba?"))return;
 b.status=action;persist();renderAdmin();toast("Estado actualizado: "+statusLabels[action]+".");
});
$("#newDemo").onclick=()=>{setMode("patient");renderChat("book");$("#chatBody").scrollIntoView({block:"nearest"})};
$("#resetDemo").onclick=()=>{if(!confirm("¿Restablecer las citas y mensajes de prueba de este navegador?"))return;state=seed();selectedDemoPatient=names[0];persist();selected=null;tab="list";week=weekStart(today());$("#unitFilter").value="";$("#statusFilter").value="";renderAdmin();toast("Demo restablecida.")};
renderChat("home");persist();
