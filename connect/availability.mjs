/**
 * APEL Connect — disponibilidad configurable de DEMOSTRACIÓN.
 * No refleja los horarios reales de la clínica. En producción, el servidor
 * es la fuente de verdad y la base de datos bloquea reservas concurrentes.
 */
import {isISODate,parseTime,hasConflict,ACTIVE_STATES} from "./core.mjs";

export const WEEKDAYS=Object.freeze(["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"]);
const clock=t=>typeof t==="string"&&parseTime(t)!==null&&parseTime(t)%15===0;
const overlap=(a,b,c,d)=>a<d&&c<b;

export function defaultAvailability(){
 const unit=()=>Array.from({length:7},(_,i)=>({
   enabled:i>0&&i<6,
   open:"08:00",close:"18:00",
   pauseStart:"12:00",pauseEnd:"13:00"
 }));
 return {Ortodoncia:unit(),Dental:unit()};
}

export function validateDayRule(rule){
 if(!rule||typeof rule.enabled!=="boolean")return "Indica si el día estará habilitado.";
 if(!rule.enabled)return "";
 if(!clock(rule.open)||!clock(rule.close)||parseTime(rule.open)>=parseTime(rule.close))
   return "El horario de apertura y cierre no es válido.";
 const p=rule.pauseStart||"",q=rule.pauseEnd||"";
 if(Boolean(p)!==Boolean(q))return "Define el inicio y fin de la pausa o deja ambos vacíos.";
 if(p&&(!clock(p)||!clock(q)||parseTime(p)>=parseTime(q)||
   parseTime(p)<=parseTime(rule.open)||parseTime(q)>=parseTime(rule.close)))
   return "La pausa debe estar dentro de las horas de atención.";
 return "";
}

export function weekdayFromDate(date){
 if(!isISODate(date))return null;
 return new Date(date+"T12:00:00Z").getUTCDay();
}

export function blockIntersects(block,candidate){
 if(!block||block.date!==candidate.date||block.unit!==candidate.unit)return false;
 if(block.staff&&block.staff!==candidate.staff)return false;
 const a=parseTime(block.start),b=parseTime(block.end);
 const c=parseTime(candidate.time);
 return a!==null&&b!==null&&c!==null&&overlap(a,b,c,c+Number(candidate.duration));
}

export function getSelectableSlots({
 bookings=[],blocks=[],unit,date,staffOptions=[],duration=30,weekly,
 step=30,excludeId=null,nowDate="",nowTime=""
}){
 const day=weekdayFromDate(date);
 if(day===null||!weekly||!Array.isArray(weekly)||weekly.length!==7||
    !Array.isArray(blocks)||!Array.isArray(staffOptions)||!staffOptions.length||
    !Number.isInteger(duration)||duration<15||duration>180||
    !Number.isInteger(step)||step<15||step>120)return [];
 const rule=weekly[day];
 if(validateDayRule(rule)||!rule.enabled)return [];
 const beginning=parseTime(rule.open),ending=parseTime(rule.close);
 const pauseStart=rule.pauseStart?parseTime(rule.pauseStart):null;
 const pauseEnd=rule.pauseEnd?parseTime(rule.pauseEnd):null;
 const slots=[];
 for(let at=beginning;at+duration<=ending;at+=step){
   if(date===nowDate&&parseTime(nowTime)!==null&&at<=parseTime(nowTime))continue;
   if(pauseStart!==null&&overlap(at,at+duration,pauseStart,pauseEnd))continue;
   const time=String(Math.floor(at/60)).padStart(2,"0")+":"+String(at%60).padStart(2,"0");
   const staff=staffOptions.find(staff=>{
     const candidate={unit,date,time,duration,staff};
     return !hasConflict(bookings,candidate,excludeId)&&
       !blocks.some(b=>blockIntersects(b,candidate));
   });
   if(staff)slots.push({time,staff});
 }
 return slots;
}

export function validateBlock(block,{bookings=[],staffOptions=[],today,maxDate}){
 if(!block||!isISODate(block.date)||block.date<today||block.date>maxDate)
   return "Selecciona un día válido para el bloqueo.";
 if(!Array.isArray(staffOptions)|| (block.staff&& !staffOptions.includes(block.staff)))
   return "Selecciona un equipo válido.";
 if(!clock(block.start)||!clock(block.end)||parseTime(block.start)>=parseTime(block.end))
   return "La hora de inicio debe ser anterior a la hora final.";
 const validReasons=["Pausa","Día no laborable","No disponible","Otro"];
 if(!validReasons.includes(block.reason))return "Selecciona el motivo del bloqueo.";
 const collision=bookings.some(b=>{
   if(b.date!==block.date||b.unit!==block.unit||!ACTIVE_STATES.includes(b.status))return false;
   if(block.staff&&b.staff!==block.staff)return false;
   const start=parseTime(b.time);
   return start!==null&&overlap(parseTime(block.start),parseTime(block.end),
     start,start+Number(b.duration));
 });
 if(collision)return "Ya existen citas en ese período. Reprográmalas antes de bloquearlo.";
 return "";
}


/** Do not silently close a day or introduce a break over existing appointments. */
export function validateRuleAgainstBookings(rule,day,unit,bookings=[],minDate=""){
 const error=validateDayRule(rule);
 if(error)return error;
 if(!Number.isInteger(day)||day<0||day>6)return "Día de la semana inválido.";
 const affected=bookings.filter(b=>b.unit===unit&&ACTIVE_STATES.includes(b.status)&&b.date>=minDate
    &&weekdayFromDate(b.date)===day);
 const breaks=rule.pauseStart?[
  parseTime(rule.pauseStart),parseTime(rule.pauseEnd)
 ]:null;
 for(const b of affected){
  const start=parseTime(b.time),end=start+Number(b.duration);
  if(!rule.enabled||start===null||!Number.isFinite(end)||
    start<parseTime(rule.open)||end>parseTime(rule.close)||
    (breaks&&overlap(start,end,breaks[0],breaks[1]))) {
    return "Existen citas activas fuera del nuevo horario. Reprográmalas antes de modificarlo.";
  }
 }
 return "";
}
