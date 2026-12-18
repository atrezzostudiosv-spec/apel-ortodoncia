import test from "node:test";
import assert from "node:assert/strict";
import {defaultAvailability,validateDayRule,weekdayFromDate,getSelectableSlots,
 validateBlock,blockIntersects,validateRuleAgainstBookings} from "../availability.mjs";

const date="2026-12-21"; // Monday
const config=defaultAvailability();
const base={date,unit:"Ortodoncia",staffOptions:["Equipo O-1","Equipo O-2"],
 weekly:config.Ortodoncia,duration:30,step:30,bookings:[],blocks:[]};

test("los horarios de ejemplo son configurables y los fines de semana cerrados",()=>{
 assert.equal(weekdayFromDate(date),1);
 assert.equal(weekdayFromDate("2026-12-20"),0);
 assert.equal(weekdayFromDate("2026-12-19"),6);
 assert.equal(getSelectableSlots({...base,date:"2026-12-20"}).length,0);
 assert.equal(getSelectableSlots({...base,date:"2026-12-19"}).length,0);
 assert.equal(getSelectableSlots(base).length,18);
 assert.ok(getSelectableSlots(base).some(s=>s.time==="08:00"));
 assert.ok(!getSelectableSlots(base).some(s=>s.time==="12:00"));
 assert.ok(!getSelectableSlots(base).some(s=>s.time==="12:30"));
 assert.ok(getSelectableSlots(base).some(s=>s.time==="13:00"));
});

test("los cambios de horario alteran inmediatamente las horas publicadas",()=>{
 const rules=defaultAvailability().Ortodoncia;
 rules[1]={enabled:true,open:"10:00",close:"12:00",pauseStart:"",pauseEnd:""};
 const list=getSelectableSlots({...base,weekly:rules});
 assert.deepEqual(list.map(s=>s.time),["10:00","10:30","11:00","11:30"]);
 rules[1].enabled=false;
 assert.equal(getSelectableSlots({...base,weekly:rules}).length,0);
});

test("evita pausas inválidas, horarios invertidos y minutos no alineados",()=>{
 assert.match(validateDayRule({enabled:true,open:"18:00",close:"08:00",pauseStart:"",pauseEnd:""}),/horario/);
 assert.match(validateDayRule({enabled:true,open:"08:00",close:"18:00",pauseStart:"12:00",pauseEnd:""}),/pausa/);
 assert.match(validateDayRule({enabled:true,open:"08:00",close:"18:00",pauseStart:"07:00",pauseEnd:"13:00"}),/pausa/);
 assert.match(validateDayRule({enabled:true,open:"08:07",close:"18:00",pauseStart:"",pauseEnd:""}),/horario/);
 assert.equal(validateDayRule({enabled:false,open:"",close:"",pauseStart:"",pauseEnd:""}),"");
});

test("bloqueos de un equipo dejan libre otro equipo",()=>{
 const blocks=[{unit:"Ortodoncia",staff:"Equipo O-1",date,start:"09:00",end:"10:00",reason:"No disponible"}];
 const slots=getSelectableSlots({...base,blocks});
 assert.equal(slots.find(s=>s.time==="09:00").staff,"Equipo O-2");
 assert.equal(blockIntersects(blocks[0],{unit:"Dental",staff:"Equipo O-1",date,time:"09:00",duration:30}),false);
});

test("bloqueos de toda la unidad eliminan la franja para ambos equipos",()=>{
 const blocks=[{unit:"Ortodoncia",staff:"",date,start:"09:00",end:"10:00",reason:"Pausa"}];
 const slots=getSelectableSlots({...base,blocks});
 assert.ok(!slots.some(s=>s.time==="09:00"||s.time==="09:30"));
 assert.ok(slots.some(s=>s.time==="10:00"));
 assert.ok(slots.some(s=>s.time==="08:00"));
});

test("el sistema impide bloquear citas existentes y conserva franjas contiguas",()=>{
 const bookings=[{id:"AP-001",unit:"Ortodoncia",staff:"Equipo O-1",status:"confirmed",date,time:"09:00",duration:30}];
 const cfg={bookings,staffOptions:base.staffOptions,today:"2026-12-18",maxDate:"2027-03-18"};
 const block={unit:"Ortodoncia",staff:"",date,start:"09:00",end:"10:00",reason:"No disponible"};
 assert.match(validateBlock(block,cfg),/existen citas/);
 assert.equal(validateBlock({...block,start:"09:30"},cfg),"");
 assert.equal(validateBlock({...block,staff:"Equipo O-2"},cfg),"");
 assert.match(validateBlock({...block,reason:"Inventado"},cfg),/motivo/);
 assert.match(validateBlock({...block,start:"12:05"},cfg),/hora/);
});


test("no deja cerrar o introducir pausas sobre citas existentes",()=>{
 const active=[{id:"AP-101",unit:"Ortodoncia",date:"2026-12-21",
  time:"09:00",duration:30,status:"confirmed"}];
 const all=defaultAvailability();
 assert.match(validateRuleAgainstBookings({...all.Ortodoncia[1],enabled:false},1,"Ortodoncia",active),/citas activas/);
 assert.match(validateRuleAgainstBookings({enabled:true,open:"10:00",close:"18:00",
  pauseStart:"12:00",pauseEnd:"13:00"},1,"Ortodoncia",active),/citas activas/);
 assert.equal(validateRuleAgainstBookings(all.Ortodoncia[1],1,"Ortodoncia",active),"");
 assert.equal(validateRuleAgainstBookings({...all.Ortodoncia[1],enabled:false},1,"Dental",active),"");
});


test("recepción no publica horas anteriores cuando la fecha es hoy",()=>{
 const slots=getSelectableSlots({...base,nowDate:date,nowTime:"10:15"});
 assert.ok(slots.length>0);
 assert.ok(slots.every(s=>s.time>"10:15"));
 assert.ok(!slots.some(s=>s.time==="10:00"));
 assert.ok(getSelectableSlots({...base,nowDate:"2026-12-22",nowTime:"10:15"}).some(s=>s.time==="08:00"));
});
