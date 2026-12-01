/**
 * Contrato de Datos Compartido — Tutorías entre Pares (Universidad de Lima)
 *
 * Define la estructura canónica, catálogos y valores admitidos de todas las
 * entidades del sistema para desacoplar las 7 historias funcionales (HU-1 a HU-7)
 * y permitir la migración directa a una API REST en Node.js/Express en la Entrega 2.
 */

export const USER_ROLES = {
  ESTUDIANTE: 'estudiante',
  COORDINADOR: 'coordinador',
};

export const ACCOUNT_STATUS = {
  ACTIVO: 'activo',
  BLOQUEADO: 'bloqueado',
};

export const TUTOR_STATUS = {
  ACTIVO: 'activo',
  EN_REVISION: 'en_revision',
  SUSPENDIDO: 'suspendido',
};

export const MODALITIES = {
  PRESENCIAL: 'presencial',
  REMOTA: 'remota',
  AMBAS: 'ambas',
};

export const MODALITY_LABELS = {
  presencial: 'Presencial',
  remota: 'Remota',
  ambas: 'Ambas (presencial y remota)',
};

export const COURSE_LEVELS = [
  'Básico',
  'Intermedio',
  'Avanzado',
  'Sobresaliente (tercio superior)',
];

export const SESSION_STATUS = {
  PENDIENTE: 'pendiente',
  HORARIO_PROPUESTO: 'horario_propuesto',
  PROGRAMADA: 'programada',
  REALIZADA: 'realizada',
  NO_ASISTIO: 'no_asistio',
  CANCELADA: 'cancelada',
  RECHAZADA: 'rechazada',
};

export const SESSION_STATUS_LABELS = {
  pendiente: 'Pendiente',
  horario_propuesto: 'Horario propuesto',
  programada: 'Programada',
  realizada: 'Realizada',
  no_asistio: 'No asistió',
  cancelada: 'Cancelada',
  rechazada: 'Rechazada',
};

export const WEEK_DAYS = [
  { key: 'lun', label: 'Lunes', short: 'Lun', index: 1 },
  { key: 'mar', label: 'Martes', short: 'Mar', index: 2 },
  { key: 'mie', label: 'Miércoles', short: 'Mié', index: 3 },
  { key: 'jue', label: 'Jueves', short: 'Jue', index: 4 },
  { key: 'vie', label: 'Viernes', short: 'Vie', index: 5 },
  { key: 'sab', label: 'Sábado', short: 'Sáb', index: 6 },
];

export const TIME_BLOCKS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

export const EXCEPTION_RANGES = [
  { value: 'todo_el_dia', label: 'Todo el día', startHour: '08:00', endHour: '21:00' },
  { value: '08:00-13:00', label: 'Mañana (08:00 a 13:00)', startHour: '08:00', endHour: '13:00' },
  { value: '14:00-18:00', label: 'Tarde (14:00 a 18:00)', startHour: '14:00', endHour: '18:00' },
  { value: '16:00-20:00', label: '16:00 a 20:00', startHour: '16:00', endHour: '21:00' },
];

export const ULIMA_CAREERS = [
  'Ingeniería Industrial',
  'Ingeniería de Sistemas',
  'Ingeniería Civil',
  'Administración',
  'Economía',
  'Contabilidad',
  'Psicología',
  'Comunicación',
  'Derecho',
  'Arquitectura',
  'Marketing',
  'Negocios Internacionales',
];

export const ULIMA_CAMPUSES = [
  'Campus Monterrico · Pabellón O',
  'Campus Monterrico · Biblioteca Central',
  'Campus Monterrico · Pabellón I',
  'Campus Monterrico · Pabellón J',
  'Solo atención remota',
];

export const ULIMA_CYCLES = [
  '1.º', '2.º', '3.º', '4.º', '5.º',
  '6.º', '7.º', '8.º', '9.º', '10.º',
];

export const INSTITUTIONAL_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@aloe\.ulima\.edu\.pe$/i;
export const COORDINATOR_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@ulima\.edu\.pe$/i;

/**
 * Referencia documental de esquemas (equivalente a los modelos ORM de la Entrega 2)
 */
export const ENTITY_SCHEMAS = {
  User: {
    id: 'string (UUID o prefijo usr-)',
    firstName: 'string',
    lastName: 'string',
    email: 'string (@aloe.ulima.edu.pe o @ulima.edu.pe)',
    password: 'string (en Entrega 2 se cifra con bcrypt en backend)',
    studentCode: 'string (8 dígitos)',
    career: 'string (ULIMA_CAREERS)',
    cycle: 'string (ULIMA_CYCLES)',
    phone: 'string',
    photoUrl: 'string (URL externa opcional)',
    role: 'estudiante | coordinador',
    isTutor: 'boolean (activado sobre cuenta de estudiante)',
    accountStatus: 'activo | bloqueado',
    createdAt: 'ISO date string',
  },
  TutorProfile: {
    id: 'string (prefijo tut-)',
    userId: 'string (ref User.id)',
    bio: 'string',
    modality: 'presencial | remota | ambas',
    campus: 'string',
    isActive: 'boolean (controlado por el tutor)',
    status: 'activo | en_revision | suspendido (controlado por el coordinador)',
    suspensionReason: 'string | null',
    suspendedAt: 'ISO date string | null',
    publishedAt: 'ISO date string | null',
    courses: 'Array<{ courseCode, courseName, level, experience }>',
    weeklyAvailability: 'Array<{ day: lun..sab, hour: HH:00 }>',
    exceptions: 'Array<{ id, date: YYYY-MM-DD, range, reason }>',
  },
  Session: {
    id: 'string (prefijo ses-)',
    code: 'string (ej. TU-2026-0184)',
    studentId: 'string (ref User.id)',
    tutorId: 'string (ref User.id)',
    courseCode: 'string',
    courseName: 'string',
    topic: 'string',
    modality: 'presencial | remota',
    date: 'YYYY-MM-DD',
    startHour: 'HH:00',
    endHour: 'HH:00',
    durationMinutes: 'number (60 | 90 | 120)',
    status: 'pendiente | horario_propuesto | programada | realizada | no_asistio | cancelada | rechazada',
    meetingUrl: 'string | null',
    location: 'string | null',
    proposedSlot: '{ date, startHour, endHour, note } | null',
    rejectionReason: 'string | null',
    cancellationReason: 'string | null',
    attendance: '{ studentAttended: boolean | null, tutorAttended: boolean | null }',
    closureNotes: '{ workedOn: string, pendingTopics: string, closedAt: string | null, isDraft: boolean }',
    materials: 'Array<{ id, title, description, url, createdAt }>',
    history: 'Array<{ action, timestamp, actorName, note }>',
    createdAt: 'ISO date string',
  },
  Review: {
    id: 'string (prefijo rev-)',
    sessionId: 'string (ref Session.id, relación 1:1)',
    tutorId: 'string (ref User.id)',
    studentId: 'string (ref User.id)',
    courseCode: 'string',
    courseName: 'string',
    overallRating: 'number (1..5)',
    aspects: '{ clarity: 1..5, punctuality: 1..5, mastery: 1..5 }',
    comment: 'string',
    createdAt: 'ISO date string',
    updatedAt: 'ISO date string | null',
  },
};
