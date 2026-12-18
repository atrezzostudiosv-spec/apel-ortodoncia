import {ACTIVE_STATES,TERMINAL_STATES,canTransition,isISODate,validateSchedule,availableSlots,createReceptionDemoBooking,messageFingerprint,messageEligibility} from "./core.mjs";

"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const key="apel-connect-demo-v1";
const units={Ortodoncia:{logo:"o-logo.png",hero:"Tu próxima consulta comienza aquí.",intro:"Orientación y solicitudes de cita con el equipo de APEL Ortodoncia.",services:["Primera valoración","Control de ortodoncia","Alineadores","Segunda opinión"],staff:["Equipo O-1","Equipo O-2"],contact:"../ortodoncia/contacto/",treatments:"../ortodoncia/tratamientos/",faq:"../ortodoncia/pacientes/preguntas-frecuentes/"},Dental:{logo:"d-logo.png",hero:"Hablemos de tu salud dental.",intro:"Solicita una consulta con el equipo de APEL Dental.",services:["Primera valoración","Limpieza dental","Estética dental","Endodoncia","Implantes","Odontología infantil","Otra especialidad"],staff:["Equipo D-1","Equipo D-2"],contact:"../dental/contacto/",treatments:"../dental/tratamientos/"}};
const names=["Paciente de prueba 01","Paciente de prueba 02","Paciente de prueba 03","Paciente de prueba 04"];
const statusLabels={pending:"Pendiente",scheduled:"Programada",confirmed:"Confirmada",reschedule:"Reprogramar",cancelled:"Cancelada",completed:"Atendida",noshow:"No asistió"};
const active=[...ACTIVE_STATES];
const receptionOrigins=["Teléfono","WhatsApp","Presencial"];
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
let rescheduleId=null;
const demoDuration=30;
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
if(v==="book"||v==="reschedule"){
 const isChange=v==="reschedule";
 const current=isChange?state.bookings.find(b=>b.id===rescheduleId&&b.unit===unit&&b.name===selectedDemoPatient):null;
 if(isChange&&!current){renderChat("my");return}
 const firstDay=addDays(today(),1);
 out='<div class="bubble">'+(isChange?'Selecciona una nueva fecha y hora para '+esc(current.id)+'. Tu cita anterior se mantiene hasta guardar el cambio.':'Elige el día y la hora exactos que mejor te funcionen.')+'</div>'+
 '<form class="form" id="'+(isChange?'rescheduleForm':'requestForm')+'">'+
 (isChange?'<div class="subtle">Cita de prueba actual: '+esc(fmtDate(current.date)+" · "+current.time)+'</div>':
 '<label>Paciente de prueba<select name="name">'+names.map(n=>'<option '+(n===selectedDemoPatient?'selected':'')+'>'+esc(n)+'</option>').join("")+'</select></label>'+
 '<label>Motivo de consulta<select name="service">'+units[unit].services.map(s=>'<option>'+esc(s)+'</option>').join("")+'</select></label>')+
 '<label>Fecha que deseas<input name="preferred" type="date" min="'+firstDay+'" max="'+addDays(today(),90)+'" value="'+(isChange&&current.date>=firstDay?current.date:firstDay)+'" required></label>'+
 '<div class="slot-section"><strong>Selecciona la hora disponible</strong><small>Agenda ficticia de 08:00 a 18:00. Los horarios reales se configurarán con la clínica.</small><div class="slot-grid" id="slotPicker" role="group" aria-label="Horas disponibles"></div></div>'+
 '<input name="time" type="hidden" value="">'+
 (isChange?'':'<label class="check"><input type="checkbox" name="consent">Simular autorización para confirmaciones y recordatorios por WhatsApp.</label>')+
 '<div class="notice hidden" id="requestError" role="alert"></div>'+
 '<div class="subtle">Esta es una simulación local. Ninguna selección reserva una cita real en APEL.</div>'+
 '<button class="btn full" type="submit">'+(isChange?'Guardar nuevo horario de prueba':'Seleccionar este horario')+'</button></form>'+back;
}
if(v==="my"){const mine=state.bookings.filter(b=>b.unit===unit&&b.name===selectedDemoPatient);out='<div class="bubble">Consulta las citas ficticias de una identidad de prueba. En producción, cada paciente accederá solo a las suyas con verificación.</div><label>Identidad de prueba<select id="demoPatientFilter" aria-label="Seleccionar paciente ficticio">'+names.map(n=>'<option '+(n===selectedDemoPatient?'selected':'')+'>'+esc(n)+'</option>').join("")+'</select></label>'+mine.map(b=>'<div class="booking"><div class="booking-top"><strong>'+esc(b.id)+' · '+esc(b.name)+'</strong>'+pill(b.status)+'</div><p>'+esc(b.service)+' · '+(b.date?esc(fmtDate(b.date)+" · "+b.time):"Sin fecha asignada")+'</p><div class="actions">'+(b.status==="scheduled"?'<button class="btn" data-patient="confirm" data-id="'+b.id+'">Confirmar asistencia</button>':"")+(["scheduled","confirmed"].includes(b.status)?'<button class="btn secondary" data-patient="reschedule" data-id="'+b.id+'">Solicitar cambio</button>':"")+(["pending","scheduled","confirmed"].includes(b.status)?'<button class="btn secondary" data-patient="cancel" data-id="'+b.id+'">Cancelar</button>':"")+'</div></div>').join("")+(mine.length?"":'<p class="muted">No hay citas de prueba en esta unidad.</p>')+back;}
if(v==="treatments")out='<div class="bubble">Estas son las áreas que puedes explorar en el portal de APEL '+unit+'. No podemos recomendarte un tratamiento sin una valoración profesional.</div><div class="options">'+units[unit].services.map(s=>'<div class="booking">'+esc(s)+'</div>').join("")+'</div><a class="btn secondary full" href="'+units[unit].treatments+'" target="_blank" rel="noopener">Ver tratamientos en el portal</a>'+(units[unit].faq?'<a class="btn secondary full" href="'+units[unit].faq+'" target="_blank" rel="noopener">Preguntas frecuentes</a>':"")+option("Solicitar valoración","book")+back;
if(v==="contact")out='<div class="bubble">Consulta los datos de contacto publicados en el portal de APEL '+unit+'. Los horarios y direcciones están pendientes de confirmación por la clínica.</div><a class="btn secondary full" href="'+units[unit].contact+'" target="_blank" rel="noopener">Ver contacto y ubicación</a>'+back;
if(v==="reception")out='<div class="bubble">El equipo de recepción puede ayudarte con citas, costes y cuestiones administrativas. La conexión real con WhatsApp todavía no está activada.</div><div class="subtle">En el sistema final, este paso trasladará la conversación al número autorizado de APEL. En esta versión no se realizan llamadas ni se envían mensajes.</div><a class="btn secondary full" href="'+units[unit].contact+'" target="_blank" rel="noopener">Ver datos de contacto publicados</a>'+option("Solicitar cita de prueba","book")+back;
$("#chatBody").innerHTML=out;
if(v==="book"||v==="reschedule")paintSlots($("#chatBody").querySelector("form"));
}

function slotsFor(form, exceptId=null) {
 const date=form.elements.preferred.value;
 if(!isISODate(date)||date<addDays(today(),1)||date>addDays(today(),90))return [];
 return availableSlots({bookings:state.bookings,date,staffOptions:units[unit].staff,
   duration:demoDuration,open:"08:00",close:"18:00",step:30,excludeId:exceptId});
}
function paintSlots(form){
 const picker=form.querySelector("#slotPicker"), selected=form.elements.time.value;
 const exceptId=form.id==="rescheduleForm"?rescheduleId:null;
 const slots=slotsFor(form,exceptId);
 if(!slots.some(x=>x.time===selected))form.elements.time.value="";
 picker.innerHTML=slots.length
   ?slots.map(slot=>'<button type="button" data-slot="'+slot.time+'" class="slot-option" aria-pressed="'+(slot.time===form.elements.time.value)+'">'+slot.time+'</button>').join("")
   :'<p class="muted">No hay horarios de prueba disponibles para esta fecha. Selecciona otro día.</p>';
}
function showRequestError(form,message) {
 const field=form.querySelector("#requestError");field.textContent=message;
 field.classList.toggle("hidden",!message);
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
 if(action==="reschedule"&&["scheduled","confirmed"].includes(b.status)){
   rescheduleId=id;renderChat("reschedule");return;
 }
 const target={confirm:"confirmed",cancel:"cancelled"}[action];
 if(!target||!canTransition(b.status,target)){toast("Ese cambio de estado no está permitido.");return}
 if(target==="cancelled"&&!confirm("¿Cancelar esta cita de prueba?"))return;
 b.status=target;persist();renderChat("my");
 toast({confirmed:"Asistencia confirmada en la demo.",cancelled:"Cita de prueba cancelada."}[target]);
}
function filtered(){return state.bookings.filter(b=>(!$("#unitFilter").value||b.unit===$("#unitFilter").value)&&(!$("#statusFilter").value||b.status===$("#statusFilter").value))}

function syncReceptionServices(form){
 const area=form.elements.unit.value,select=form.elements.service;
 select.innerHTML=units[area].services.map(s=>'<option>'+esc(s)+'</option>').join("");
}
function receptionSlots(form){
 const area=form.elements.unit.value,date=form.elements.date.value;
 if(!units[area]||!isISODate(date)||date<today()||date>addDays(today(),90))return [];
 return availableSlots({bookings:state.bookings,date,staffOptions:units[area].staff,duration:30,
  open:"08:00",close:"18:00",step:30});
}
function paintReceptionSlots(form){
 const valid=receptionSlots(form);
 if(!valid.some(x=>x.time===form.elements.time.value))form.elements.time.value="";
 const picker=form.querySelector("#receptionSlots");
 picker.innerHTML=valid.length?valid.map(x=>
  '<button type="button" class="slot-option" data-reception-slot="'+x.time+'" aria-pressed="'+(x.time===form.elements.time.value)+'">'+x.time+'</button>').join("")
 :'<p class="muted">No hay horarios de prueba disponibles; elige otro día.</p>';
}
function receptionError(form,message){
 const notice=form.querySelector("#receptionError");
 notice.textContent=message;
 notice.classList.toggle("hidden",!message);
}
function renderAdmin(){
$(".admin-grid").classList.toggle("registration-mode",tab==="new");
const all=state.bookings, cards=[["Solicitudes pendientes",all.filter(b=>b.status==="pending"||b.status==="reschedule").length],["Citas programadas",all.filter(b=>b.status==="scheduled").length],["Asistencias confirmadas",all.filter(b=>b.status==="confirmed").length],["Mensajes simulados",state.messages.length]];
$("#stats").innerHTML=cards.map(([l,n])=>'<div class="stat"><span>'+l+'</span><strong>'+n+'</strong></div>').join("");
$$("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.tab===tab));$("#panelTitle").textContent={list:"Solicitudes y citas",calendar:"Agenda semanal",messages:"WhatsApp simulado",new:"Registrar cita"}[tab];
$("#statusFilter").hidden=tab==="messages"||tab==="new";$("#unitFilter").hidden=tab==="messages"||tab==="new";
const list=filtered();
if(tab==="list")$("#adminContent").innerHTML=list.length?'<div class="table-scroll"><table><thead><tr><th>Paciente</th><th>Unidad</th><th>Fecha</th><th>Estado</th><th>Acción</th></tr></thead><tbody>'+list.map(b=>'<tr><td><strong>'+esc(b.name)+'</strong><small>'+esc(b.id+' · '+b.service+' · '+(b.source||'Web'))+'</small></td><td>'+esc(b.unit)+'</td><td>'+(b.date?esc(shortDate(b.date)+' · '+b.time):'<small>Por asignar</small>')+'</td><td>'+pill(b.status)+'</td><td><button class="btn secondary" data-open="'+b.id+'">Abrir</button></td></tr>').join("")+'</tbody></table></div>':'<div class="empty">No hay citas con estos filtros.</div>';
if(tab==="calendar")$("#adminContent").innerHTML='<div class="panel-head"><div class="weeknav"><button class="btn secondary" data-week="-7" aria-label="Semana anterior">‹</button><strong>'+esc(shortDate(week)+' – '+shortDate(addDays(week,6)))+'</strong><button class="btn secondary" data-week="7" aria-label="Semana siguiente">›</button></div><button class="btn secondary" data-week="today">Hoy</button></div><div class="table-scroll"><div class="week">'+Array.from({length:7},(_,i)=>{let d=addDays(week,i);return '<div class="day"><div class="day-title">'+esc(new Intl.DateTimeFormat("es-SV",{weekday:"short",timeZone:"UTC"}).format(new Date(d+"T12:00:00Z")))+'<strong>'+Number(d.slice(-2))+'</strong></div>'+list.filter(b=>b.date===d&&active.includes(b.status)).sort((a,b)=>a.time.localeCompare(b.time)).map(b=>'<button class="event" data-open="'+b.id+'"><strong>'+esc(b.time)+'</strong>'+esc(b.name)+'<br>'+esc(b.unit)+'</button>').join("")+'</div>'}).join("")+'</div></div><div class="subtle">Solo se muestran citas programadas y confirmadas. La agenda y los equipos son ficticios.</div>';

if(tab==="new"){
 $("#adminContent").innerHTML='<div class="detail"><div class="subtle">Registra en la agenda común las citas recibidas por teléfono, WhatsApp o presencialmente. Esta versión solo admite pacientes ficticios.</div>'+
 '<form class="form" id="receptionForm">'+
 '<div class="pair"><label>Área de atención<select name="unit" id="newUnit"><option>Ortodoncia</option><option>Dental</option></select></label>'+
 '<label>Origen de la cita<select name="source">'+receptionOrigins.map(x=>'<option>'+x+'</option>').join("")+'</select></label></div>'+
 '<label>Paciente de prueba<select name="name">'+names.map(x=>'<option>'+x+'</option>').join("")+'</select></label>'+
 '<label>Motivo de cita<select name="service" id="newService"></select></label>'+
 '<label>Fecha<input type="date" name="date" min="'+today()+'" max="'+addDays(today(),90)+'" value="'+addDays(today(),1)+'" required></label>'+
 '<strong>Horas libres</strong><small>La hora se bloqueará en esta misma agenda de demostración.</small><div class="slot-grid" id="receptionSlots" role="group" aria-label="Horas disponibles para recepción"></div>'+
 '<input name="time" type="hidden" value="">'+
 '<label class="check"><input type="checkbox" name="consent">Simular autorización explícita para WhatsApp. No marcar automáticamente.</label>'+
 '<div class="notice hidden" role="alert" id="receptionError"></div><button type="submit" class="btn full">Registrar cita en la agenda</button></form></div>';
 const form=$("#receptionForm");
 syncReceptionServices(form);paintReceptionSlots(form);
}
if(tab==="messages")$("#adminContent").innerHTML='<div class="log"><div class="subtle">Registro de simulación. No se conecta a WhatsApp. En producción, el envío dependerá del consentimiento, de la plantilla aprobada y de la fecha de cita.</div>'+(state.messages.length?state.messages.map(m=>'<article class="log-item"><header><strong>'+esc(m.id)+' · '+(m.type==="reminder"?"Recordatorio":"Confirmación")+'</strong><span class="pill">Simulado</span></header><p>'+esc(m.text)+'</p><small>'+esc(new Intl.DateTimeFormat("es-SV",{dateStyle:"short",timeStyle:"short",timeZone:"America/El_Salvador"}).format(new Date(m.at)))+'</small></article>').join(""):'<div class="empty">Todavía no hay mensajes. Abre una cita activa y simula un envío.</div>')+'</div>';
renderDetail();
}
function renderDetail(){
let b=state.bookings.find(b=>b.id===selected);if(!b){$("#detail").innerHTML='<div class="empty">Selecciona una cita para revisar sus datos, programarla y gestionar sus comunicaciones.</div>';return}
const terminal=["completed","cancelled","noshow"].includes(b.status), canEdit=!terminal;
$("#detail").innerHTML='<div class="booking-top"><strong>'+esc(b.id)+'</strong>'+pill(b.status)+'</div><h3>'+esc(b.name)+'</h3><div class="meta"><div><span>Unidad</span><strong>'+esc(b.unit)+'</strong></div><div><span>Origen</span><strong>'+esc(b.source||'Web')+'</strong></div><div><span>Motivo</span><strong>'+esc(b.service)+'</strong></div><div><span>Preferencia</span><strong>'+esc(fmtDate(b.preferred)+' · '+b.period)+'</strong></div><div><span>WhatsApp autorizado</span><strong>'+(b.consent?"Sí (simulado)":"No")+'</strong></div></div>'+(canEdit?'<form class="form" id="scheduleForm"><label>Equipo de prueba<select name="staff">'+units[b.unit].staff.map(x=>'<option '+(x===b.staff?"selected":"")+'>'+x+'</option>').join("")+'</select></label><div class="pair"><label>Fecha<input type="date" name="date" min="'+today()+'" max="'+addDays(today(),90)+'" value="'+esc(b.date||b.preferred)+'" required></label><label>Hora<input type="time" name="time" value="'+esc(b.time||"09:00")+'" required step="900"></label></div><label>Duración<select name="duration">'+[15,30,45,60,90].map(n=>'<option value="'+n+'" '+(n===b.duration?"selected":"")+'>'+n+' min</option>').join("")+'</select></label><div id="scheduleError" class="notice hidden" role="alert"></div><button class="btn full" type="submit">'+(active.includes(b.status)?"Actualizar programación":"Programar cita")+'</button></form>':"")+(active.includes(b.status)?'<div class="actions"><button class="btn secondary" data-staff="confirmation" '+(!b.consent?"disabled":"")+'>Simular confirmación</button><button class="btn secondary" data-staff="reminder" '+(!b.consent?"disabled":"")+'>Simular recordatorio</button></div><div class="actions">'+(b.status==="scheduled"?'<button class="btn secondary" data-staff="confirmed">Confirmar asistencia</button>':"")+'<button class="btn secondary" data-staff="completed">Marcar atendida</button><button class="btn secondary" data-staff="noshow">No asistió</button></div>':"")+(canEdit?'<button class="btn danger full" data-staff="cancelled">Cancelar cita</button>':"")+'<small>Los horarios y la disponibilidad son de demostración. No representa una reserva real.</small>';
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
$("#chatBody").addEventListener("change",e=>{
 if(e.target.id==="demoPatientFilter"&&names.includes(e.target.value)){
   selectedDemoPatient=e.target.value;renderChat("my");return;
 }
 const f=e.target.closest("#requestForm,#rescheduleForm");
 if(f&&e.target.name==="preferred"){f.elements.time.value="";paintSlots(f);showRequestError(f,"")}
});
$("#chatBody").addEventListener("click",e=>{
 const slot=e.target.closest("[data-slot]");if(!slot)return;
 const f=slot.closest("form");if(!f)return;
 f.elements.time.value=slot.dataset.slot;paintSlots(f);showRequestError(f,"");
});
$("#chatBody").addEventListener("submit",e=>{
 const form=e.target;if(!["requestForm","rescheduleForm"].includes(form.id))return;
 e.preventDefault();
 const f=Object.fromEntries(new FormData(form));
 const isChange=form.id==="rescheduleForm";
 const old=isChange?state.bookings.find(b=>b.id===rescheduleId&&b.unit===unit&&b.name===selectedDemoPatient):null;
 if(isChange&&(!old||!active.includes(old.status))){showRequestError(form,"La cita ya no se puede modificar.");return}
 if(!isISODate(f.preferred)||f.preferred<addDays(today(),1)||f.preferred>addDays(today(),90)){
   showRequestError(form,"Elige una fecha válida de los próximos 90 días.");return;
 }
 if(!isChange&&(!names.includes(f.name)||!units[unit].services.includes(f.service))){
   showRequestError(form,"Selecciona un paciente y motivo de prueba.");return;
 }
 const slot=slotsFor(form,isChange?old.id:null).find(item=>item.time===f.time);
 if(!slot){showRequestError(form,"Ese horario ya no está disponible. Selecciona otro.");paintSlots(form);return}
 const period=Number(f.time.slice(0,2))<12?"Mañana":"Tarde";
 let b;
 if(isChange){
   const error=validateSchedule({date:f.preferred,time:f.time,staff:slot.staff,duration:demoDuration},{
     bookings:state.bookings,excludeId:old.id,staffOptions:units[unit].staff,
     today:addDays(today(),1),maxDate:addDays(today(),90)
   });
   if(error){showRequestError(form,error);return}
   Object.assign(old,{date:f.preferred,preferred:f.preferred,time:f.time,period,staff:slot.staff,duration:demoDuration,status:"scheduled"});
   b=old;rescheduleId=null;
 } else {
   b={id:"AP-"+String(state.next++).padStart(3,"0"),name:f.name,
     unit,service:f.service,preferred:f.preferred,period,
     date:f.preferred,time:f.time,duration:demoDuration,staff:slot.staff,
     status:"scheduled",consent:f.consent==="on"};
   state.bookings.unshift(b);selectedDemoPatient=f.name;
 }
 persist();selected=b.id;
 $("#chatBody").innerHTML='<div class="success"><strong>'+(isChange?"Horario actualizado":"Horario seleccionado")+'</strong><p>'+esc(b.id)+' · '+esc(b.service)+'</p><p>'+esc(fmtDate(b.date)+" · "+b.time)+'</p><p>Registrado únicamente en esta demostración. APEL todavía no ha confirmado ninguna cita real.</p></div><button class="btn full" id="reviewStaff">Ver en recepción</button>'+option("Consultar mis citas","my")+back;
 $("#reviewStaff").onclick=()=>setMode("staff");
});
$("#unitFilter").onchange=renderAdmin;$("#statusFilter").onchange=renderAdmin;
$$("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderAdmin()});
$("#adminContent").addEventListener("click",e=>{const o=e.target.closest("[data-open]"),w=e.target.closest("[data-week]");if(o){selected=o.dataset.open;renderDetail();if(innerWidth<1050)$("#detail").scrollIntoView({block:"start",behavior:"auto"})}if(w){week=w.dataset.week==="today"?weekStart(today()):addDays(week,Number(w.dataset.week));renderAdmin()}});

$("#adminContent").addEventListener("change",e=>{
 const form=e.target.closest("#receptionForm");if(!form)return;
 if(e.target.name==="unit")syncReceptionServices(form);
 if(e.target.name==="unit"||e.target.name==="date"){
  form.elements.time.value="";paintReceptionSlots(form);receptionError(form,"");
 }
});
$("#adminContent").addEventListener("click",e=>{
 const b=e.target.closest("[data-reception-slot]");if(!b)return;
 const form=b.closest("form");if(!form)return;
 form.elements.time.value=b.dataset.receptionSlot;
 paintReceptionSlots(form);receptionError(form,"");
});
$("#adminContent").addEventListener("submit",e=>{
 if(e.target.id!=="receptionForm")return;
 e.preventDefault();
 const form=e.target;
 const values=Object.fromEntries(new FormData(form));
 const slot=receptionSlots(form).find(x=>x.time===values.time);
 if(!slot){receptionError(form,"Selecciona un horario disponible.");paintReceptionSlots(form);return}
 const result=createReceptionDemoBooking({
   ...values,staff:slot.staff,id:"AP-"+String(state.next).padStart(3,"0"),
   units,bookings:state.bookings,today:today(),consent:values.consent==="on"
 });
 if(result.error){receptionError(form,result.error);paintReceptionSlots(form);return}
 state.next++;state.bookings.unshift(result.booking);selected=result.booking.id;
 persist();tab="list";$("#unitFilter").value="";$("#statusFilter").value="";
 renderAdmin();toast("Cita "+result.booking.id+" registrada por "+result.booking.source+" en la agenda de prueba.");
});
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
$("#newDemo").onclick=()=>{tab="new";setMode("staff")};
$("#resetDemo").onclick=()=>{if(!confirm("¿Restablecer las citas y mensajes de prueba de este navegador?"))return;state=seed();selectedDemoPatient=names[0];persist();selected=null;tab="list";week=weekStart(today());$("#unitFilter").value="";$("#statusFilter").value="";renderAdmin();toast("Demo restablecida.")};
renderChat("home");persist();
