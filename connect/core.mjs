/**
 * APEL Connect — reglas puras de la demo.
 * No usa red, almacenamiento ni datos clínicos. También es reutilizable en pruebas.
 */
export const ACTIVE_STATES = Object.freeze(["scheduled", "confirmed"]);
export const TERMINAL_STATES = Object.freeze(["cancelled", "completed", "noshow"]);
const TRANSITIONS = Object.freeze({
  pending: ["scheduled", "cancelled"],
  scheduled: ["confirmed", "reschedule", "cancelled", "completed", "noshow"],
  confirmed: ["scheduled", "reschedule", "cancelled", "completed", "noshow"],
  reschedule: ["scheduled", "cancelled"],
  cancelled: [],
  completed: [],
  noshow: []
});

export function canTransition(previous, next) {
  return previous === next || Boolean(TRANSITIONS[previous]?.includes(next));
}

export function parseTime(value) {
  if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function isISODate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T12:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function hasConflict(bookings, candidate, excludeId = null) {
  const beginning = parseTime(candidate.time);
  const duration = Number(candidate.duration);
  if (!candidate.staff || !isISODate(candidate.date) || beginning === null || !Number.isFinite(duration) || duration <= 0) return false;
  return bookings.some(booking => {
    if (booking.id === excludeId || booking.date !== candidate.date ||
      booking.staff !== candidate.staff || !ACTIVE_STATES.includes(booking.status)) return false;
    const existing = parseTime(booking.time);
    return existing !== null && beginning < existing + Number(booking.duration) &&
      existing < beginning + duration;
  });
}

/** Returns empty string if valid, otherwise a visible Spanish error. */
export function validateSchedule(candidate, { bookings, excludeId, staffOptions, today, maxDate, open = "08:00", close = "18:00" }) {
  const date = candidate.date, time = candidate.time, staff = candidate.staff;
  const duration = Number(candidate.duration);
  const start = parseTime(time);
  if (!isISODate(date) || date < today || date > maxDate ||
      !staffOptions.includes(staff) || start === null ||
      ![15, 30, 45, 60, 90].includes(duration)) {
    return "Completa una fecha, hora y equipo válidos (máximo 90 días).";
  }
  if (start % 15 !== 0 || parseTime(open) === null || parseTime(close) === null ||
      start < parseTime(open) || start + duration > parseTime(close)) {
    return "Horario de prueba: " + open + " a " + close + ", en intervalos de 15 minutos.";
  }
  if (hasConflict(bookings, { date, time, duration, staff }, excludeId)) {
    return "El equipo ya tiene una cita que coincide con ese horario.";
  }
  return "";
}

export function messageFingerprint(booking, type) {
  return [booking.id, type, booking.date, booking.time].join("|");
}

/** Returns empty string when simulation is allowed. No message is sent. */
export function messageEligibility(booking, type, messages = []) {
  if (!booking?.consent) return "No hay autorización de WhatsApp para esta cita.";
  if (!ACTIVE_STATES.includes(booking.status) || !isISODate(booking.date) ||
      parseTime(booking.time) === null) return "Primero programa una cita activa.";
  if (!["confirmation", "reminder"].includes(type)) return "Tipo de mensaje desconocido.";
  if (messages.some(m => m.fingerprint === messageFingerprint(booking, type))) {
    return "Este mensaje ya fue simulado para la fecha actual.";
  }
  return "";
}

/**
 * Generate visible time options for a selected day. This is demo availability
 * calculated from local sample bookings; production MUST use one authoritative
 * server-side scheduler with atomic reservations.
 */
export function availableSlots({ bookings, date, staffOptions, duration = 30,
  open = "08:00", close = "18:00", step = 30, excludeId = null }) {
  if (!isISODate(date) || !Array.isArray(staffOptions) || !staffOptions.length ||
      !Number.isInteger(step) || step < 15 || step > 120 || !Number.isInteger(duration) ||
      duration < 15 || duration > 180) return [];
  const first = parseTime(open), last = parseTime(close);
  if (first === null || last === null || last <= first) return [];
  const slots = [];
  for (let minute = first; minute + duration <= last; minute += step) {
    const time = String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
    const staff = staffOptions.find(person => !hasConflict(bookings, {
      date, time, duration, staff: person
    }, excludeId));
    if (staff) slots.push({time, staff});
  }
  return slots;
}


/** Create a receptionist-origin appointment in DEMO state only. The caller must
 * re-check availability and write atomically when backed by a real database. */
export function createReceptionDemoBooking({bookings, unit, units, name, service, date, time, source, staff, id, today, consent=false}){
 const origins=["Teléfono","WhatsApp","Presencial"];
 if(!origins.includes(source))return {error:"Selecciona un origen válido de la cita."};
 if(!units[unit]||!units[unit].services.includes(service))return {error:"Selecciona una unidad y un motivo válidos."};
 if(typeof name!=="string"||!/^Paciente de prueba \d{2}$/.test(name))return {error:"Selecciona un paciente ficticio."};
 if(typeof id!=="string"||!/^AP-\d{3,}$/.test(id))return {error:"Identificador de prueba inválido."};
 if(!isISODate(date)||date<today)return {error:"Selecciona una fecha válida."};
 const options=units[unit].staff;
 const appointment={id,name,unit,service,preferred:date,period:parseTime(time)<720?"Mañana":"Tarde",date,time,staff,
  duration:30,source,status:"scheduled",consent:consent===true};
 const error=validateSchedule(appointment,{
  bookings,staffOptions:options,excludeId:null,today,maxDate:date,
  open:"00:00",close:"23:59" // La interfaz valida horarios reales configurados antes de este paso
 });
 return error?{error}:{booking:appointment};
}
