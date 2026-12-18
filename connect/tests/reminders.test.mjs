import test from "node:test";
import assert from "node:assert/strict";
import {planAppointmentMessages,canDispatch,messageDedupeKey} from "../integrations/reminders.mjs";

const now="2026-12-18T12:00:00.000Z";
const appointment={
 id:"b-1",revision:1,status:"confirmed",starts_at:"2026-12-21T15:00:00.000Z",
 whatsapp_opt_in:true,whatsapp_opt_in_at:"2026-12-17T10:00:00Z",
 phone_e164:"+50377770000"
};

test("programa confirmación y un único recordatorio 24 h antes",()=>{
 const jobs=planAppointmentMessages(appointment,{now,hoursBefore:24});
 assert.equal(jobs.length,2);
 assert.equal(jobs[0].kind,"confirmation");
 assert.equal(jobs[1].kind,"reminder");
 assert.equal(jobs[1].due_at,"2026-12-20T15:00:00.000Z");
 assert.equal(messageDedupeKey(jobs[1]),"b-1:1:reminder");
});

test("no crea jobs para citas pasadas, sin consentimiento o canceladas",()=>{
 assert.deepEqual(planAppointmentMessages({...appointment,status:"cancelled"},{now}),[]);
 assert.deepEqual(planAppointmentMessages({...appointment,whatsapp_opt_in:false},{now}),[]);
 assert.deepEqual(planAppointmentMessages({...appointment,starts_at:"2026-12-17T15:00:00Z"},{now}),[]);
});

test("el worker no debe enviar una cita cancelada o reprogramada",()=>{
 const reminder={appointment_id:"b-1",appointment_revision:1,kind:"reminder",
  due_at:"2026-12-20T15:00:00.000Z",status:"queued"};
 const sendTime="2026-12-20T15:01:00Z";
 assert.equal(canDispatch(reminder,appointment,{now:sendTime}),true);
 assert.equal(canDispatch(reminder,{...appointment,status:"cancelled"},{now:sendTime}),false);
 assert.equal(canDispatch(reminder,{...appointment,revision:2},{now:sendTime}),false);
 assert.equal(canDispatch(reminder,{...appointment,whatsapp_opt_in:false},{now:sendTime}),false);
 assert.equal(canDispatch(reminder,{...appointment,phone_e164:""},{now:sendTime}),false);
 assert.equal(canDispatch(reminder,{...appointment,starts_at:"2026-12-20T14:00:00Z"},{now:sendTime}),false);
 assert.equal(canDispatch({...reminder,status:"sent"},appointment,{now:sendTime}),false);
});
