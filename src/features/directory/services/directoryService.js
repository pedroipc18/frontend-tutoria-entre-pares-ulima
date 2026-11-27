import { storageRepository } from '../../../services/storageRepository';
import {
  ACCOUNT_STATUS,
  SESSION_STATUS,
  TUTOR_STATUS,
  WEEK_DAYS,
} from '../../../data/dataContract';
import {
  getWeekDates,
  isHourWithinException,
  REFERENCE_WEEK_START,
} from '../../../utils/dateUtils';

/**
 * DirectoryService (HU-3)
 * Encapsula la búsqueda, filtrado, ordenamiento, paginación y consulta
 * del detalle público/autenticado de tutores activos y publicados.
 */

function computeNextAvailableScore(profile, sessions) {
  const weekDays = getWeekDates(REFERENCE_WEEK_START);
  for (let i = 0; i < weekDays.length; i += 1) {
    const d = weekDays[i];
    const dayBlocks = (profile.weeklyAvailability || [])
      .filter((b) => b.day === d.key)
      .sort((a, b) => a.hour.localeCompare(b.hour));

    for (const b of dayBlocks) {
      const blockedByEx = (profile.exceptions || []).some(
        (ex) => ex.date === d.iso && isHourWithinException(b.hour, ex.range)
      );
      if (blockedByEx) continue;

      const occupied = sessions.some(
        (s) =>
          s.tutorId === profile.userId &&
          s.date === d.iso &&
          s.startHour === b.hour &&
          [SESSION_STATUS.PROGRAMADA, SESSION_STATUS.PENDIENTE, SESSION_STATUS.HORARIO_PROPUESTO].includes(
            s.status
          )
      );
      if (!occupied) {
        return i * 100 + Number(b.hour.split(':')[0]);
      }
    }
  }
  return 9999;
}

function hydrateTutor(profile, db) {
  const user = db.users.find((u) => u.id === profile.userId);
  if (!user) return null;

  const reviews = db.reviews.filter((r) => r.tutorId === profile.userId);
  const completedSessions = db.sessions.filter(
    (s) => s.tutorId === profile.userId && s.status === SESSION_STATUS.REALIZADA
  );

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.overallRating, 0) / reviews.length
      : 0;

  return {
    id: profile.id,
    userId: profile.userId,
    firstName: user.firstName,
    lastName: user.lastName,
    fullName: `${user.firstName} ${user.lastName}`,
    email: user.email,
    career: user.career,
    cycle: user.cycle,
    photoUrl: user.photoUrl,
    bio: profile.bio,
    modality: profile.modality,
    campus: profile.campus,
    status: profile.status,
    isActive: profile.isActive,
    publishedAt: profile.publishedAt,
    courses: profile.courses || [],
    weeklyAvailability: profile.weeklyAvailability || [],
    exceptions: profile.exceptions || [],
    reviewCount: reviews.length,
    averageRating: Number(avgRating.toFixed(1)),
    completedSessionsCount: completedSessions.length,
    nextAvailableScore: computeNextAvailableScore(profile, db.sessions),
  };
}

function isPublishedTutor(profile, user) {
  return (
    user &&
    user.accountStatus === ACCOUNT_STATUS.ACTIVO &&
    profile.isActive &&
    profile.status !== TUTOR_STATUS.SUSPENDIDO &&
    (profile.courses?.length || 0) > 0 &&
    (profile.weeklyAvailability?.length || 0) > 0
  );
}

export const directoryService = {
  async getFilterMetadata() {
    const db = await storageRepository.getDatabase();
    return {
      courses: db.coursesCatalog || [],
      days: WEEK_DAYS,
    };
  },

  async getFeaturedTutors(limit = 4) {
    const db = await storageRepository.getDatabase();
    const published = db.tutorProfiles
      .filter((p) => isPublishedTutor(p, db.users.find((u) => u.id === p.userId)))
      .map((p) => hydrateTutor(p, db))
      .filter(Boolean);

    published.sort((a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount);
    return published.slice(0, limit);
  },

  async searchTutors(filters = {}) {
    const db = await storageRepository.getDatabase();
    const {
      query = '',
      courseCode = '',
      career = '',
      modality = '',
      day = '',
      sortBy = 'promedio', // 'promedio' | 'nombre' | 'cursos' | 'disponibilidad'
      page = 1,
      pageSize = 8,
    } = filters;

    let list = db.tutorProfiles
      .filter((p) => isPublishedTutor(p, db.users.find((u) => u.id === p.userId)))
      .map((p) => hydrateTutor(p, db))
      .filter(Boolean);

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.fullName.toLowerCase().includes(q) ||
          t.career.toLowerCase().includes(q) ||
          t.bio.toLowerCase().includes(q) ||
          t.courses.some(
            (c) =>
              c.courseCode.toLowerCase().includes(q) || c.courseName.toLowerCase().includes(q)
          )
      );
    }

    if (courseCode) {
      list = list.filter((t) => t.courses.some((c) => c.courseCode === courseCode));
    }

    if (career) {
      list = list.filter((t) => t.career === career);
    }

    if (modality) {
      if (modality === 'ambas') {
        list = list.filter((t) => t.modality === 'ambas');
      } else {
        list = list.filter((t) => t.modality === modality || t.modality === 'ambas');
      }
    }

    if (day) {
      list = list.filter((t) => t.weeklyAvailability.some((b) => b.day === day));
    }

    if (sortBy === 'nombre') {
      list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
    } else if (sortBy === 'cursos') {
      list.sort((a, b) => b.courses.length - a.courses.length || b.averageRating - a.averageRating);
    } else if (sortBy === 'disponibilidad') {
      list.sort((a, b) => a.nextAvailableScore - b.nextAvailableScore);
    } else {
      list.sort((a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount);
    }

    const total = list.length;
    const start = (page - 1) * pageSize;
    const items = list.slice(start, start + pageSize);

    return { items, total, page, pageSize };
  },

  async getTutorDetail(tutorUserId) {
    const db = await storageRepository.getDatabase();
    const profile = db.tutorProfiles.find((p) => p.userId === tutorUserId);
    if (!profile) return null;
    const user = db.users.find((u) => u.id === tutorUserId);
    if (!user) return null;

    const hydrated = hydrateTutor(profile, db);
    const occupiedSessions = db.sessions.filter(
      (s) =>
        s.tutorId === tutorUserId &&
        [SESSION_STATUS.PROGRAMADA, SESSION_STATUS.PENDIENTE, SESSION_STATUS.HORARIO_PROPUESTO].includes(
          s.status
        )
    );

    const reviews = db.reviews
      .filter((r) => r.tutorId === tutorUserId)
      .map((r) => {
        const student = db.users.find((u) => u.id === r.studentId);
        return {
          ...r,
          studentName: student ? `${student.firstName} ${student.lastName}` : 'Estudiante ULima',
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      tutor: hydrated,
      isVisibleInDirectory: isPublishedTutor(profile, user),
      occupiedSessions,
      reviews,
    };
  },
};
