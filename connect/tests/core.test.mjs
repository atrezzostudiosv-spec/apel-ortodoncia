import test from "node:test";
import assert from "node:assert/strict";
import {
  parseTime, isISODate, canTransition, hasConflict,
  validateSchedule, availableSlots, createReceptionDemoBooking, messageFingerprint, messageEligibility
} from "../core.mjs";

const date = "2026-12-21";
const original = { id:"AP-001", unit:"Ortodoncia", status:"confirmed", staff:"Equipo O-1",
  date, time:"09:00", duration:30, consent:true };
const candidate = { date, time:"09:15", duration:"30", staff:"Equipo O-1" };
const config = { bookings:[original], excludeId:"AP-002", staffOptions:["Equipo O-1","Equipo O-2"],
  today:"2026-12-18", maxDate:"2027-03-18" };

test("validación estricta de tiempos y fechas", () => {
  assert.equal(parseTime("09:15"), 555);
  assert.equal(parseTime("25:10"), null);
  assert.equal(parseTime("abc"), null);
  assert.equal(isISODate("2026-02-29"), false);
  assert.equal(isISODate("2026-12-21"), true);
  assert.equal(isISODate("2026-13-01"), false);
});

test("solapamiento por equipo, fecha y estado, incluyendo intervalos contiguos", () => {
  assert.equal(hasConflict([original], candidate), true);
  assert.equal(hasConflict([original], { ...candidate, time:"09:30" }), false);
  assert.equal(hasConflict([original], { ...candidate, staff:"Equipo O-2" }), false);
  assert.equal(hasConflict([original], { ...candidate, date:"2026-12-22" }), false);
  assert.equal(hasConflict([{...original, status:"cancelled"}], candidate), false);
  assert.equal(hasConflict([original], candidate, "AP-001"), false);
});

test("no permite reservar contra una cita existente", () => {
  assert.match(validateSchedule(candidate, config), /coincide/);
  assert.equal(validateSchedule({ ...candidate, time:"09:30" }, config), "");
  assert.equal(validateSchedule({ ...candidate, staff:"Equipo O-2" }, config), "");
});

test("rechaza fechas, horarios, intervalos y duraciones incorrectos", () => {
  assert.match(validateSchedule({ ...candidate, date:"2026-12-17" }, config), /fecha/);
  assert.match(validateSchedule({ ...candidate, date:"2027-03-19" }, config), /fecha/);
  assert.match(validateSchedule({ ...candidate, time:"07:45" }, config), /Horario/);
  assert.match(validateSchedule({ ...candidate, time:"17:45", duration:"30" }, config), /Horario/);
  assert.match(validateSchedule({ ...candidate, time:"10:05" }, config), /intervalos/);
  assert.match(validateSchedule({ ...candidate, staff:"Equipo D-1" }, config), /equipo/);
  assert.match(validateSchedule({ ...candidate, duration:"120" }, config), /válidos/);
});

test("estados finales cerrados y flujo controlado", () => {
  assert.equal(canTransition("pending", "scheduled"), true);
  assert.equal(canTransition("pending", "confirmed"), false);
  assert.equal(canTransition("scheduled", "confirmed"), true);
  assert.equal(canTransition("confirmed", "reschedule"), true);
  assert.equal(canTransition("reschedule", "scheduled"), true);
  assert.equal(canTransition("completed", "scheduled"), false);
  assert.equal(canTransition("cancelled", "confirmed"), false);
});

test("autorización explícita, cita activa e idempotencia para mensajes simulados", () => {
  const b={...original};
  assert.equal(messageEligibility(b, "reminder"), "");
  assert.match(messageEligibility({...b, consent:false}, "reminder"), /autorización/);
  assert.match(messageEligibility({...b, status:"cancelled"}, "reminder"), /programa/);
  assert.match(messageEligibility({...b, time:""}, "reminder"), /programa/);
  assert.match(messageEligibility(b, "marketing"), /desconocido/);
  const fingerprint=messageFingerprint(b,"reminder");
  assert.match(messageEligibility(b,"reminder",[{fingerprint}]), /ya fue simulado/);
  assert.equal(messageEligibility({...b, time:"09:30"},"reminder",[{fingerprint}]), "");
  assert.equal(messageEligibility(b,"confirmation",[{fingerprint}]), "");
});


test("horarios seleccionables se asignan solo a equipos libres", () => {
  const slots = availableSlots({
    bookings:[original],date,staffOptions:["Equipo O-1","Equipo O-2"],
    duration:30,open:"08:00",close:"10:00",step:30
  });
  assert.equal(slots.find(s=>s.time==="09:00").staff,"Equipo O-2");
  assert.equal(slots.find(s=>s.time==="09:30").staff,"Equipo O-1");
  assert.deepEqual(slots.map(s=>s.time),["08:00","08:30","09:00","09:30"]);
});

test("hora desaparece cuando ambos equipos están ocupados", () => {
  const second={...original,id:"AP-009",staff:"Equipo O-2"};
  const slots = availableSlots({bookings:[original,second],date,
    staffOptions:["Equipo O-1","Equipo O-2"],duration:30,open:"09:00",close:"10:00",step:30});
  assert.deepEqual(slots.map(s=>s.time),["09:30"]);
});

test("reprogramación excluye la propia cita y conserva control de colisiones", () => {
  const slots=availableSlots({bookings:[original],date,staffOptions:["Equipo O-1"],duration:30,
    open:"09:00",close:"10:00",step:30,excludeId:original.id});
  assert.deepEqual(slots.map(s=>s.time),["09:00","09:30"]);
  assert.equal(availableSlots({bookings:[original],date:"2026-02-29",staffOptions:["Equipo O-1"]}).length,0);
});


test("recepción crea citas ficticias por teléfono en la misma agenda",()=>{
 const units={Ortodoncia:{staff:["Equipo O-1"],services:["Control de ortodoncia"]}};
 const input={bookings:[original],unit:"Ortodoncia",units,name:"Paciente de prueba 04",service:"Control de ortodoncia",
 date,time:"09:30",source:"Teléfono",staff:"Equipo O-1",id:"AP-004",today:"2026-12-18"};
 const created=createReceptionDemoBooking(input);
 assert.equal(created.error,undefined);
 assert.equal(created.booking.source,"Teléfono");
 assert.equal(created.booking.status,"scheduled");
 assert.equal(created.booking.staff,"Equipo O-1");
 assert.match(createReceptionDemoBooking({...input,time:"09:00"}).error,/coincide/);
 assert.match(createReceptionDemoBooking({...input,source:"Desconocido"}).error,/origen/);
 assert.match(createReceptionDemoBooking({...input,name:"Juan Pérez"}).error,/ficticio/);
});


test("control administrativo respeta horas ampliadas configuradas, sin alterar límite por defecto",()=>{
 const appointment={date,time:"07:30",duration:"30",staff:"Equipo O-2"};
 assert.match(validateSchedule(appointment,config),/Horario/);
 assert.equal(validateSchedule(appointment,{...config,open:"06:00",close:"20:00"}),"");
});
