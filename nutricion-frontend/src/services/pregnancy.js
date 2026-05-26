// pregnancy.js — helpers para seguimiento gestacional

/**
 * Calcula la semana gestacional actual a partir de la FUM (Fecha de Última Menstruación).
 * @param {string|null} lmpDate — ISO date string "YYYY-MM-DD"
 * @returns {number|null} semanas completas de gestación, o null si no hay FUM
 */
export function gestationalWeekFromLmp(lmpDate) {
  if (!lmpDate) return null;
  const lmp = new Date(lmpDate + 'T12:00:00');
  const today = new Date();
  const diffMs = today - lmp;
  if (diffMs < 0) return null;
  return Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
}

/**
 * Devuelve la semana gestacional en la fecha de una medición pasada.
 * @param {string} measurementDate — ISO date "YYYY-MM-DD"
 * @param {string} lmpDate — ISO date "YYYY-MM-DD"
 */
export function gestationalWeekAtDate(measurementDate, lmpDate) {
  if (!lmpDate) return null;
  const lmp = new Date(lmpDate + 'T12:00:00');
  const meas = new Date(measurementDate + 'T12:00:00');
  const diffMs = meas - lmp;
  if (diffMs < 0) return null;
  return Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
}
