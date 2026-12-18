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
export function validateSchedule(candidate, { bookings, excludeId, staffOptions, today, maxDate }) {
  const date = candidate.date, time = candidate.time, staff = candidate.staff;
  const duration = Number(candidate.duration);
  const start = parseTime(time);
  if (!isISODate(date) || date < today || date > maxDate ||
      !staffOptions.includes(staff) || start === null ||
      ![15, 30, 45, 60, 90].includes(duration)) {
    return "Completa una fecha, hora y equipo válidos (máximo 90 días).";
  }
  if (start % 15 !== 0 || start < 8 * 60 || start + duration > 18 * 60) {
    return "Horario de prueba: 08:00 a 18:00, en intervalos de 15 minutos.";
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
