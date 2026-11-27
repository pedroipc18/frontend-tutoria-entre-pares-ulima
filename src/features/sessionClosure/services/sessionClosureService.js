import { storageRepository } from '../../../services/storageRepository';
import { SESSION_STATUS } from '../../../data/dataContract';
import { getMonthShortLabel } from '../../../utils/dateUtils';

/**
 * SessionClosureService (HU-5)
 * Gestiona el cierre de sesiones (asistencia, notas, transiciones programada -> realizada | no_asistio),
 * enlaces a material compartido (CRUD solo URLs) y resumen de horas acumuladas del tutor.
 */

const URL_REGEX = /^https?:\/\/.+/i;

export const sessionClosureService = {
  async saveDraft(sessionId, tutorId, { studentAttended, tutorAttended, durationMinutes, workedOn, pendingTopics }) {
    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      if (!ses) throw new Error('Sesión no encontrada o no te pertenece.');
      ses.attendance = { studentAttended, tutorAttended };
      ses.durationMinutes = Number(durationMinutes) || 60;
      ses.closureNotes = {
        ...ses.closureNotes,
        workedOn: workedOn || '',
        pendingTopics: pendingTopics || '',
        isDraft: true,
      };
      return ses;
    });
  },

  async closeSession(
    sessionId,
    tutorId,
    { studentAttended, tutorAttended, durationMinutes, workedOn, pendingTopics }
  ) {
    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      if (!ses) throw new Error('Sesión no encontrada.');
      if (ses.status !== SESSION_STATUS.PROGRAMADA) {
        throw new Error('Solo se pueden cerrar sesiones que estén en estado Programada.');
      }

      const tutor = db.users.find((u) => u.id === tutorId);
      const nowIso = new Date().toISOString();

      const nextStatus =
        studentAttended && tutorAttended
          ? SESSION_STATUS.REALIZADA
          : SESSION_STATUS.NO_ASISTIO;

      if (nextStatus === SESSION_STATUS.REALIZADA && (!workedOn || workedOn.trim().length < 10)) {
        throw new Error('Registra un breve resumen de lo trabajado en la sesión (mínimo 10 caracteres).');
      }

      ses.status = nextStatus;
      ses.attendance = {
        studentAttended: Boolean(studentAttended),
        tutorAttended: Boolean(tutorAttended),
      };
      ses.durationMinutes = Number(durationMinutes) || 60;
      ses.closureNotes = {
        workedOn: nextStatus === SESSION_STATUS.REALIZADA ? workedOn.trim() : '',
        pendingTopics: nextStatus === SESSION_STATUS.REALIZADA ? (pendingTopics || '').trim() : '',
        closedAt: nowIso,
        isDraft: false,
      };

      ses.history.push({
        action:
          nextStatus === SESSION_STATUS.REALIZADA
            ? 'Sesión cerrada como realizada'
            : 'Sesión cerrada como no asistió',
        timestamp: nowIso,
        actorName: tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor',
        note:
          nextStatus === SESSION_STATUS.REALIZADA
            ? `Duración real: ${ses.durationMinutes} min. Asistencia confirmada.`
            : !studentAttended
            ? 'El estudiante no asistió a la sesión.'
            : 'El tutor registró inasistencia.',
      });

      return ses;
    });
  },

  async addMaterial(sessionId, tutorId, { title, description, url }) {
    if (!title?.trim()) throw new Error('Ingresa un título para el material.');
    if (!URL_REGEX.test(url?.trim() || '')) {
      throw new Error('Ingresa un enlace válido que comience con https:// o http://');
    }

    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      if (!ses) throw new Error('Solo el tutor asignado puede agregar material.');

      const item = {
        id: storageRepository.generateId('mat'),
        title: title.trim(),
        description: (description || '').trim(),
        url: url.trim(),
        createdAt: new Date().toISOString(),
      };
      ses.materials = ses.materials || [];
      ses.materials.unshift(item);
      return ses.materials;
    });
  },

  async updateMaterial(sessionId, tutorId, materialId, { title, description, url }) {
    if (!title?.trim()) throw new Error('Ingresa un título para el material.');
    if (!URL_REGEX.test(url?.trim() || '')) {
      throw new Error('Ingresa un enlace válido que comience con https:// o http://');
    }

    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      if (!ses) throw new Error('Solo el tutor asignado puede editar material.');

      const idx = (ses.materials || []).findIndex((m) => m.id === materialId);
      if (idx === -1) throw new Error('Enlace no encontrado.');

      ses.materials[idx] = {
        ...ses.materials[idx],
        title: title.trim(),
        description: (description || '').trim(),
        url: url.trim(),
      };
      return ses.materials;
    });
  },

  async removeMaterial(sessionId, tutorId, materialId) {
    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      if (!ses) throw new Error('Solo el tutor asignado puede quitar material.');
      ses.materials = (ses.materials || []).filter((m) => m.id !== materialId);
      return ses.materials;
    });
  },

  async getTutorHoursSummary(tutorId, { dateFrom = '2026-05-01', dateTo = '2026-09-30' } = {}) {
    const db = await storageRepository.getDatabase();
    const tutorSessions = db.sessions.filter((s) => s.tutorId === tutorId);

    const closedInPeriod = tutorSessions.filter(
      (s) =>
        s.status === SESSION_STATUS.REALIZADA &&
        (!dateFrom || s.date >= dateFrom) &&
        (!dateTo || s.date <= dateTo)
    );

    const totalMinutes = closedInPeriod.reduce((acc, s) => acc + (s.durationMinutes || 60), 0);
    const totalHours = Number((totalMinutes / 60).toFixed(1));

    // Agrupado por curso
    const byCourseMap = new Map();
    closedInPeriod.forEach((s) => {
      const prev = byCourseMap.get(s.courseCode) || {
        courseCode: s.courseCode,
        courseName: s.courseName,
        sessions: 0,
        minutes: 0,
      };
      prev.sessions += 1;
      prev.minutes += s.durationMinutes || 60;
      byCourseMap.set(s.courseCode, prev);
    });

    const byCourse = Array.from(byCourseMap.values())
      .map((item) => ({
        ...item,
        hours: Number((item.minutes / 60).toFixed(1)),
      }))
      .sort((a, b) => b.hours - a.hours);

    // Serie mensual (Mayo a Setiembre 2026 + cualquier mes adicional con datos)
    const months = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09'];
    closedInPeriod.forEach((s) => {
      const ym = s.date.slice(0, 7);
      if (!months.includes(ym)) months.push(ym);
    });
    months.sort();

    const monthlySeries = months.map((ym) => {
      const matching = closedInPeriod.filter((s) => s.date.startsWith(ym));
      return {
        monthKey: ym,
        month: getMonthShortLabel(ym),
        sesiones: matching.length,
        horas: Number(
          (matching.reduce((acc, s) => acc + (s.durationMinutes || 60), 0) / 60).toFixed(1)
        ),
      };
    });

    return {
      totalHours,
      totalClosedSessions: closedInPeriod.length,
      byCourse,
      monthlySeries,
    };
  },
};
