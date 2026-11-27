import { storageRepository } from '../../../services/storageRepository';
import { SESSION_STATUS } from '../../../data/dataContract';
import { formatLongDate, getEndHour } from '../../../utils/dateUtils';

/**
 * SessionsService (HU-4)
 * Maneja la solicitud de sesiones con validación de solapamiento (tutor y estudiante),
 * bandeja de solicitudes del tutor (aceptar, rechazar con motivo, proponer horario),
 * cancelación con trazabilidad y vista detallada de sesión.
 */

const ACTIVE_BOOKING_STATUSES = [
  SESSION_STATUS.PROGRAMADA,
  SESSION_STATUS.PENDIENTE,
  SESSION_STATUS.HORARIO_PROPUESTO,
];

function hydrateSession(ses, db) {
  const student = db.users.find((u) => u.id === ses.studentId);
  const tutor = db.users.find((u) => u.id === ses.tutorId);
  const tutorProfile = db.tutorProfiles.find((p) => p.userId === ses.tutorId);
  const review = db.reviews.find((r) => r.sessionId === ses.id) || null;

  const tutorReviews = db.reviews.filter((r) => r.tutorId === ses.tutorId);
  const tutorAvg =
    tutorReviews.length > 0
      ? Number(
          (
            tutorReviews.reduce((acc, r) => acc + r.overallRating, 0) / tutorReviews.length
          ).toFixed(1)
        )
      : 0;

  return {
    ...ses,
    studentName: student ? `${student.firstName} ${student.lastName}` : 'Estudiante',
    studentCareer: student?.career || '',
    studentCycle: student?.cycle || '',
    studentPhoto: student?.photoUrl || '',
    tutorName: tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor',
    tutorCareer: tutor?.career || '',
    tutorCycle: tutor?.cycle || '',
    tutorPhoto: tutor?.photoUrl || '',
    tutorCampus: tutorProfile?.campus || '',
    tutorAvgRating: tutorAvg,
    review,
  };
}

export const sessionsService = {
  async checkOverlap({ studentId, tutorId, date, startHour, excludeSessionId = null }) {
    const db = await storageRepository.getDatabase();
    const studentConflict = db.sessions.find(
      (s) =>
        s.id !== excludeSessionId &&
        s.studentId === studentId &&
        s.date === date &&
        s.startHour === startHour &&
        ACTIVE_BOOKING_STATUSES.includes(s.status)
    );

    if (studentConflict) {
      const otherTutor = db.users.find((u) => u.id === studentConflict.tutorId);
      const otherName = otherTutor
        ? `${otherTutor.firstName} ${otherTutor.lastName}`
        : 'otro tutor';
      return {
        hasConflict: true,
        type: 'student',
        message: `Ya tienes una sesión ${
          studentConflict.status === SESSION_STATUS.PROGRAMADA ? 'programada' : 'pendiente'
        } el ${formatLongDate(date).toLowerCase()} de ${startHour} a ${
          studentConflict.endHour
        } con ${otherName} (${studentConflict.courseCode}). Elige otro bloque o cancela la sesión anterior.`,
      };
    }

    const tutorConflict = db.sessions.find(
      (s) =>
        s.id !== excludeSessionId &&
        s.tutorId === tutorId &&
        s.date === date &&
        s.startHour === startHour &&
        ACTIVE_BOOKING_STATUSES.includes(s.status)
    );

    if (tutorConflict) {
      return {
        hasConflict: true,
        type: 'tutor',
        message:
          'Este bloque ya fue reservado por otro estudiante. Por favor elige otro bloque libre.',
      };
    }

    return { hasConflict: false, message: '' };
  },

  async createSessionRequest({ studentId, tutorId, courseCode, topic, modality, date, startHour }) {
    const overlap = await this.checkOverlap({ studentId, tutorId, date, startHour });
    if (overlap.hasConflict) {
      throw new Error(overlap.message);
    }

    return storageRepository.transact((db) => {
      const student = db.users.find((u) => u.id === studentId);
      const tutorProfile = db.tutorProfiles.find((p) => p.userId === tutorId);
      const course =
        tutorProfile?.courses.find((c) => c.courseCode === courseCode) ||
        db.coursesCatalog.find((c) => c.code === courseCode);

      if (!student || !tutorProfile) {
        throw new Error('No se pudo identificar al estudiante o al tutor.');
      }

      const seq = 192 + db.sessions.length;
      const code = `TU-2026-0${seq}`;
      const endHour = getEndHour(startHour, 60);
      const nowIso = new Date().toISOString();

      const newSession = {
        id: storageRepository.generateId('ses'),
        code,
        studentId,
        tutorId,
        courseCode,
        courseName: course?.courseName || course?.name || courseCode,
        topic: topic.trim(),
        modality,
        date,
        startHour,
        endHour,
        durationMinutes: 60,
        status: SESSION_STATUS.PENDIENTE,
        meetingUrl: null,
        location: modality === 'presencial' ? tutorProfile.campus : null,
        proposedSlot: null,
        rejectionReason: null,
        cancellationReason: null,
        attendance: { studentAttended: null, tutorAttended: null },
        closureNotes: { workedOn: '', pendingTopics: '', closedAt: null, isDraft: false },
        materials: [],
        history: [
          {
            action: 'Solicitud enviada',
            timestamp: nowIso,
            actorName: `${student.firstName} ${student.lastName}`,
            note: `Bloque solicitado: ${formatLongDate(date)} · ${startHour} a ${endHour}`,
          },
        ],
        createdAt: nowIso,
      };

      db.sessions.unshift(newSession);
      return hydrateSession(newSession, db);
    });
  },

  async getSessionsForUser(userId, viewMode = 'estudiante', filters = {}) {
    const db = await storageRepository.getDatabase();
    const { status = '', courseCode = '', dateFrom = '', dateTo = '' } = filters;

    let list = db.sessions.filter((s) =>
      viewMode === 'tutor' ? s.tutorId === userId : s.studentId === userId
    );

    if (status) {
      list = list.filter((s) => s.status === status);
    }
    if (courseCode) {
      list = list.filter((s) => s.courseCode === courseCode);
    }
    if (dateFrom) {
      list = list.filter((s) => s.date >= dateFrom);
    }
    if (dateTo) {
      list = list.filter((s) => s.date <= dateTo);
    }

    list.sort((a, b) => `${b.date}T${b.startHour}`.localeCompare(`${a.date}T${a.startHour}`));
    return list.map((s) => hydrateSession(s, db));
  },

  async getTutorRequests(tutorId) {
    const db = await storageRepository.getDatabase();
    const all = db.sessions
      .filter((s) => s.tutorId === tutorId)
      .map((s) => hydrateSession(s, db));

    const pending = all
      .filter(
        (s) =>
          s.status === SESSION_STATUS.PENDIENTE ||
          s.status === SESSION_STATUS.HORARIO_PROPUESTO
      )
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const acceptedCount = all.filter((s) =>
      [SESSION_STATUS.PROGRAMADA, SESSION_STATUS.REALIZADA].includes(s.status)
    ).length;

    const rejectedCount = all.filter((s) => s.status === SESSION_STATUS.RECHAZADA).length;

    const tutorProfile = db.tutorProfiles.find((p) => p.userId === tutorId) || null;

    return {
      pending,
      counts: {
        pending: pending.length,
        accepted: acceptedCount,
        rejected: rejectedCount,
      },
      tutorProfile,
      allSessions: all,
    };
  },

  async acceptRequest(sessionId, tutorId) {
    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      if (!ses) throw new Error('Solicitud no encontrada.');
      if (ses.status !== SESSION_STATUS.PENDIENTE) {
        throw new Error('Esta solicitud ya fue respondida.');
      }

      const tutor = db.users.find((u) => u.id === tutorId);
      const nowIso = new Date().toISOString();

      ses.status = SESSION_STATUS.PROGRAMADA;
      if (ses.modality === 'remota' && !ses.meetingUrl) {
        ses.meetingUrl = `https://meet.ulima.edu.pe/${ses.code.toLowerCase()}`;
      }
      ses.history.push({
        action: 'Solicitud aceptada',
        timestamp: nowIso,
        actorName: tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor',
        note: 'Sesión confirmada y agregada a la agenda.',
      });
      return hydrateSession(ses, db);
    });
  },

  async rejectRequest(sessionId, tutorId, reason) {
    if (!reason || reason.trim().length < 5) {
      throw new Error('Indica brevemente el motivo del rechazo.');
    }
    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      if (!ses) throw new Error('Solicitud no encontrada.');

      const tutor = db.users.find((u) => u.id === tutorId);
      ses.status = SESSION_STATUS.RECHAZADA;
      ses.rejectionReason = reason.trim();
      ses.history.push({
        action: 'Solicitud rechazada',
        timestamp: new Date().toISOString(),
        actorName: tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor',
        note: reason.trim(),
      });
      return hydrateSession(ses, db);
    });
  },

  async proposeAlternative(sessionId, tutorId, { date, startHour, note }) {
    const dbSnap = await storageRepository.getDatabase();
    const target = dbSnap.sessions.find((s) => s.id === sessionId);
    if (!target) throw new Error('Solicitud no encontrada.');

    const overlap = await this.checkOverlap({
      studentId: target.studentId,
      tutorId,
      date,
      startHour,
      excludeSessionId: sessionId,
    });
    if (overlap.hasConflict) {
      throw new Error(overlap.message);
    }

    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.tutorId === tutorId);
      const tutor = db.users.find((u) => u.id === tutorId);
      const endHour = getEndHour(startHour, 60);

      ses.status = SESSION_STATUS.HORARIO_PROPUESTO;
      ses.proposedSlot = {
        date,
        startHour,
        endHour,
        note: note?.trim() || '',
      };
      ses.history.push({
        action: 'Horario alternativo propuesto',
        timestamp: new Date().toISOString(),
        actorName: tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor',
        note: `Propuesto: ${formatLongDate(date)} · ${startHour} a ${endHour}`,
      });
      return hydrateSession(ses, db);
    });
  },

  async respondToProposedSlot(sessionId, studentId, accept) {
    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.studentId === studentId);
      if (!ses || ses.status !== SESSION_STATUS.HORARIO_PROPUESTO || !ses.proposedSlot) {
        throw new Error('No hay una propuesta de horario activa para esta sesión.');
      }

      const student = db.users.find((u) => u.id === studentId);
      const nowIso = new Date().toISOString();

      if (accept) {
        ses.date = ses.proposedSlot.date;
        ses.startHour = ses.proposedSlot.startHour;
        ses.endHour = ses.proposedSlot.endHour;
        ses.proposedSlot = null;
        ses.status = SESSION_STATUS.PROGRAMADA;
        if (ses.modality === 'remota' && !ses.meetingUrl) {
          ses.meetingUrl = `https://meet.ulima.edu.pe/${ses.code.toLowerCase()}`;
        }
        ses.history.push({
          action: 'Propuesta aceptada',
          timestamp: nowIso,
          actorName: student ? `${student.firstName} ${student.lastName}` : 'Estudiante',
          note: `Confirmado para ${formatLongDate(ses.date)} · ${ses.startHour} a ${ses.endHour}`,
        });
      } else {
        ses.status = SESSION_STATUS.CANCELADA;
        ses.cancellationReason = 'El estudiante rechazó el horario alternativo propuesto.';
        ses.history.push({
          action: 'Propuesta rechazada',
          timestamp: nowIso,
          actorName: student ? `${student.firstName} ${student.lastName}` : 'Estudiante',
          note: ses.cancellationReason,
        });
      }

      return hydrateSession(ses, db);
    });
  },

  async cancelSession(sessionId, actorId, reason = '') {
    return storageRepository.transact((db) => {
      const ses = db.sessions.find(
        (s) => s.id === sessionId && (s.studentId === actorId || s.tutorId === actorId)
      );
      if (!ses) throw new Error('Sesión no encontrada.');

      if (!ACTIVE_BOOKING_STATUSES.includes(ses.status)) {
        throw new Error('Solo se pueden cancelar sesiones pendientes o programadas.');
      }

      const actor = db.users.find((u) => u.id === actorId);
      ses.status = SESSION_STATUS.CANCELADA;
      ses.cancellationReason = reason.trim() || 'Cancelada dentro de la ventana permitida.';
      ses.history.push({
        action: 'Sesión cancelada',
        timestamp: new Date().toISOString(),
        actorName: actor ? `${actor.firstName} ${actor.lastName}` : 'Usuario',
        note: ses.cancellationReason,
      });
      return hydrateSession(ses, db);
    });
  },

  async getSessionDetail(sessionId) {
    const db = await storageRepository.getDatabase();
    const ses = db.sessions.find((s) => s.id === sessionId);
    if (!ses) return null;
    return hydrateSession(ses, db);
  },
};
