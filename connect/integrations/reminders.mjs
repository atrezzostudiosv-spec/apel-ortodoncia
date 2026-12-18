/**
 * APEL Connect — planificación pura de recordatorios (sin envíos).
 * Requiere timestamps UTC desde la agenda real y el worker de backend.
 * No usa datos clínicos ni ejecuta tareas automáticamente.
 */
const ACTIVE = new Set(["scheduled","confirmed"]);
const KINDS = new Set(["confirmation","reminder"]);

export function planAppointmentMessages(appointment,{now=new Date(),hoursBefore=24}={}){
 const when=Date.parse(appointment?.starts_at||"");
 const current=Number(new Date(now));
 if(!Number.isFinite(when)||!Number.isFinite(current)||when<=current||
    !Number.isInteger(appointment?.revision)||appointment.revision<=0||
    !Number.isFinite(hoursBefore)||hoursBefore<=0||hoursBefore>168)return [];
 if(!ACTIVE.has(appointment.status)||appointment.whatsapp_opt_in!==true||
    typeof appointment.phone_e164!=="string")return [];
 const confirmationTime=new Date(current).toISOString();
 const reminderTime=when-hoursBefore*60*60*1000;
 const common={appointment_id:appointment.id,appointment_revision:appointment.revision};
 return [
  { ...common,kind:"confirmation",due_at:confirmationTime },
  ...(reminderTime>current?[{ ...common,kind:"reminder",due_at:new Date(reminderTime).toISOString() }]:[])
 ];
}

/**
 * Called immediately before a queued message is sent. The DB must be re-read
 * in that moment and the job must be atomically claimed by a single worker.
 */
export function canDispatch(job,appointment,{now=new Date()}={}){
 if(!job||!appointment||!KINDS.has(job.kind)||!ACTIVE.has(appointment.status)||
    appointment.whatsapp_opt_in!==true||!appointment.whatsapp_opt_in_at||
    !/^\+[1-9][0-9]{7,14}$/.test(appointment.phone_e164||"")||
    job.appointment_id!==appointment.id||
    job.appointment_revision!==appointment.revision||
    !["queued","failed"].includes(job.status))return false;
 const current=Number(new Date(now)),due=Date.parse(job.due_at),start=Date.parse(appointment.starts_at);
 return Number.isFinite(current)&&Number.isFinite(due)&&Number.isFinite(start)&&
   due<=current&&start>current;
}

export function messageDedupeKey(job){
 return [job.appointment_id,job.appointment_revision,job.kind].join(":");
}
