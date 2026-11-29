/**
 * Utilidades de fecha y hora en español (Perú / Universidad de Lima)
 * Mantiene una fecha de referencia consistente con los datos semilla del ciclo 2026-2
 * para que las grillas semanales y filtros de periodo muestren siempre resultados relevantes.
 */

export const REFERENCE_WEEK_START = '2026-09-14'; // Lunes 14/09/2026 (coincide con los mockups)
export const REFERENCE_TODAY = '2026-09-14';

const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre',
];

const WEEKDAYS_ES = [
  'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado',
];

export const DAY_INDEX_TO_KEY = {
  1: 'lun',
  2: 'mar',
  3: 'mie',
  4: 'jue',
  5: 'vie',
  6: 'sab',
};

export function parseLocalDate(dateStr) {
  if (!dateStr) return new Date(2026, 8, 14);
  const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr, days) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatLongDate(dateStr) {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  const weekday = WEEKDAYS_ES[d.getDay()];
  const dayCap = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${dayCap} ${formatShortDate(dateStr)}`;
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const raw = String(isoStr);
  // Si trae zona horaria (ej. ISO UTC de Prisma terminando en 'Z'), convertir a hora local del navegador
  if (raw.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      const hh = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${dd}/${mm}/${yyyy} · ${hh}:${min}`;
    }
  }
  const parts = raw.split('T');
  const dateFormatted = formatShortDate(parts[0]);
  if (!parts[1]) return dateFormatted;
  const hhmm = parts[1].slice(0, 5);
  return `${dateFormatted} · ${hhmm}`;
}

export function formatMonthYear(year, monthIndex) {
  const m = MONTHS_ES[monthIndex] || '';
  return `${m.charAt(0).toUpperCase() + m.slice(1)} ${year}`;
}

export function getMonthShortLabel(yyyyMm) {
  const [, mm] = yyyyMm.split('-');
  const idx = Number(mm) - 1;
  const name = MONTHS_ES[idx] || yyyyMm;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function getEndHour(startHour, durationMinutes = 60) {
  const [h] = startHour.split(':').map(Number);
  const addHours = Math.max(1, Math.round(durationMinutes / 60));
  return `${String(h + addHours).padStart(2, '0')}:00`;
}

export function getWeekDates(mondayIso) {
  const keys = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  const shorts = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return keys.map((key, idx) => {
    const iso = addDays(mondayIso, idx);
    const d = parseLocalDate(iso);
    return {
      key,
      short: shorts[idx],
      dayNum: d.getDate(),
      iso,
      formatted: formatShortDate(iso),
    };
  });
}

export function getDayKeyFromIso(dateStr) {
  const d = parseLocalDate(dateStr);
  return DAY_INDEX_TO_KEY[d.getDay()] || null;
}

export function isHourWithinException(hour, exceptionRange) {
  if (exceptionRange === 'todo_el_dia') return true;
  const [start, end] = exceptionRange.split('-');
  if (!start || !end) return false;
  return hour >= start && hour < end;
}

export function getInitials(firstName = '', lastName = '') {
  return `${(firstName[0] || '').toUpperCase()}${(lastName[0] || '').toUpperCase()}` || 'UL';
}

export function daysBetween(fromIso, toIso) {
  const a = parseLocalDate(fromIso);
  const b = parseLocalDate(toIso);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}
