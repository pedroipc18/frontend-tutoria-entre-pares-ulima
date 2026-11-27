import { storageRepository } from '../../../services/storageRepository';
import {
  MODALITIES,
  SESSION_STATUS,
  TUTOR_STATUS,
  ULIMA_CAMPUSES,
} from '../../../data/dataContract';
import { isHourWithinException } from '../../../utils/dateUtils';

/**
 * TutorProfileService (HU-2)
 * Gestiona la activación/desactivación del rol tutor sobre la cuenta del estudiante,
 * edición de biografía/modalidad/sede, CRUD de cursos, grilla recurrente semanal
 * y excepciones puntuales por fecha.
 */

export const tutorProfileService = {
  async getCatalog() {
    return storageRepository.getCollection('coursesCatalog');
  },

  async getMyProfile(userId) {
    const db = await storageRepository.getDatabase();
    const user = db.users.find((u) => u.id === userId);
    const profile = db.tutorProfiles.find((p) => p.userId === userId) || null;
    const mySessions = db.sessions.filter((s) => s.tutorId === userId);
    const myReviews = db.reviews.filter((r) => r.tutorId === userId);

    const avgRating =
      myReviews.length > 0
        ? myReviews.reduce((acc, r) => acc + r.overallRating, 0) / myReviews.length
        : 0;

    const pendingRequestsCount = mySessions.filter(
      (s) => s.status === SESSION_STATUS.PENDIENTE
    ).length;

    const scheduledSessions = mySessions.filter((s) =>
      [SESSION_STATUS.PROGRAMADA, SESSION_STATUS.PENDIENTE, SESSION_STATUS.HORARIO_PROPUESTO].includes(
        s.status
      )
    );

    return {
      user,
      profile,
      stats: {
        coursesCount: profile?.courses?.length || 0,
        weeklyHours: profile?.weeklyAvailability?.length || 0,
        averageRating: Number(avgRating.toFixed(1)),
        reviewCount: myReviews.length,
        pendingRequestsCount,
      },
      scheduledSessions,
    };
  },

  async activateAsTutor(userId) {
    return storageRepository.transact((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new Error('Usuario no encontrado.');
      user.isTutor = true;

      let profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) {
        profile = {
          id: storageRepository.generateId('tut'),
          userId,
          bio: '',
          modality: MODALITIES.REMOTA,
          campus: ULIMA_CAMPUSES[4],
          isActive: true,
          status: TUTOR_STATUS.ACTIVO,
          suspensionReason: null,
          suspendedAt: null,
          publishedAt: new Date().toISOString().slice(0, 10),
          courses: [],
          weeklyAvailability: [],
          exceptions: [],
        };
        db.tutorProfiles.push(profile);
      } else {
        profile.isActive = true;
        if (!profile.publishedAt) {
          profile.publishedAt = new Date().toISOString().slice(0, 10);
        }
      }
      return profile;
    });
  },

  async deactivateTutor(userId) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) throw new Error('No tienes un perfil de tutor configurado.');
      profile.isActive = false;
      return profile;
    });
  },

  async updateBioAndModality(userId, { bio, modality, campus }) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) throw new Error('Primero activa tu perfil de tutor.');
      profile.bio = bio.trim();
      profile.modality = modality;
      profile.campus = modality === MODALITIES.REMOTA ? 'Solo atención remota' : campus;
      return profile;
    });
  },

  async upsertCourse(userId, courseData, editingCode = null) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) throw new Error('Primero activa tu perfil de tutor.');

      const catalogCourse = db.coursesCatalog.find((c) => c.code === courseData.courseCode);
      if (!catalogCourse) throw new Error('Selecciona un curso válido del catálogo.');

      const payload = {
        courseCode: catalogCourse.code,
        courseName: catalogCourse.name,
        level: courseData.level,
        experience: courseData.experience.trim(),
      };

      if (editingCode) {
        const idx = profile.courses.findIndex((c) => c.courseCode === editingCode);
        if (idx === -1) throw new Error('Curso no encontrado.');
        profile.courses[idx] = payload;
      } else {
        const duplicate = profile.courses.some((c) => c.courseCode === payload.courseCode);
        if (duplicate) {
          throw new Error(`Ya declaraste el curso ${payload.courseCode} en tu ficha.`);
        }
        profile.courses.push(payload);
      }
      return profile;
    });
  },

  async removeCourse(userId, courseCode) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) throw new Error('Perfil no encontrado.');
      profile.courses = profile.courses.filter((c) => c.courseCode !== courseCode);
      return profile;
    });
  },

  async saveWeeklyAvailability(userId, blocks) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) throw new Error('Primero activa tu perfil de tutor.');
      profile.weeklyAvailability = blocks;
      return profile;
    });
  },

  async addException(userId, { date, range, reason }) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) throw new Error('Primero activa tu perfil de tutor.');

      const duplicate = profile.exceptions.some((ex) => ex.date === date && ex.range === range);
      if (duplicate) {
        throw new Error('Ya registraste una excepción igual para esa fecha.');
      }

      const newEx = {
        id: storageRepository.generateId('exc'),
        date,
        range,
        reason: reason?.trim() || '',
      };
      profile.exceptions.push(newEx);
      profile.exceptions.sort((a, b) => a.date.localeCompare(b.date));

      // Cancelar automáticamente sesiones programadas afectadas (según especificación del mockup)
      let cancelledCount = 0;
      db.sessions.forEach((ses) => {
        if (
          ses.tutorId === userId &&
          ses.date === date &&
          ses.status === SESSION_STATUS.PROGRAMADA &&
          isHourWithinException(ses.startHour, range)
        ) {
          ses.status = SESSION_STATUS.CANCELADA;
          ses.cancellationReason = `Excepción registrada por el tutor: ${newEx.reason || 'No disponible'}`;
          ses.history.push({
            action: 'Sesión cancelada por excepción del tutor',
            timestamp: new Date().toISOString(),
            actorName: 'Sistema',
            note: ses.cancellationReason,
          });
          cancelledCount += 1;
        }
      });

      return { profile, cancelledCount };
    });
  },

  async removeException(userId, exceptionId) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === userId);
      if (!profile) throw new Error('Perfil no encontrado.');
      profile.exceptions = profile.exceptions.filter((ex) => ex.id !== exceptionId);
      return profile;
    });
  },
};
