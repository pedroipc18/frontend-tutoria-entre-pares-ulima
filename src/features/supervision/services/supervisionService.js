import { storageRepository } from '../../../services/storageRepository';
import {
  ACCOUNT_STATUS,
  SESSION_STATUS,
  TUTOR_STATUS,
  USER_ROLES,
} from '../../../data/dataContract';

/**
 * SupervisionService (HU-7 — Panel del Coordinador)
 * Listado y supervisión de tutores, suspensión/reactivación con motivo,
 * gestión de cuentas de usuarios y tablero de métricas del programa.
 */

export const supervisionService = {
  async getTutorsList({ search = '', courseCode = '', status = '' } = {}) {
    const db = await storageRepository.getDatabase();

    const allTutors = db.tutorProfiles
      .map((profile) => {
        const user = db.users.find((u) => u.id === profile.userId);
        if (!user) return null;

        const tutorSessions = db.sessions.filter((s) => s.tutorId === profile.userId);
        const closedSessions = tutorSessions.filter((s) =>
          [SESSION_STATUS.REALIZADA, SESSION_STATUS.NO_ASISTIO].includes(s.status)
        );
        const noShowSessions = tutorSessions.filter(
          (s) => s.status === SESSION_STATUS.NO_ASISTIO
        );
        const noShowRate =
          closedSessions.length > 0
            ? Math.round((noShowSessions.length / closedSessions.length) * 100)
            : 0;

        const reviews = db.reviews.filter((r) => r.tutorId === profile.userId);
        const avgRating =
          reviews.length > 0
            ? Number(
                (
                  reviews.reduce((sum, r) => sum + r.overallRating, 0) / reviews.length
                ).toFixed(1)
              )
            : 0;

        return {
          id: profile.id,
          userId: profile.userId,
          fullName: `${user.firstName} ${user.lastName}`,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          career: user.career,
          cycle: user.cycle,
          photoUrl: user.photoUrl,
          courses: profile.courses || [],
          modality: profile.modality,
          isActive: profile.isActive,
          status: profile.status,
          suspensionReason: profile.suspensionReason,
          suspendedAt: profile.suspendedAt,
          sessionsCount: tutorSessions.length,
          completedCount: tutorSessions.filter((s) => s.status === SESSION_STATUS.REALIZADA).length,
          noShowRate,
          averageRating: avgRating,
          reviewCount: reviews.length,
        };
      })
      .filter(Boolean);

    const summary = {
      activos: allTutors.filter((t) => t.status === TUTOR_STATUS.ACTIVO).length,
      enRevision: allTutors.filter((t) => t.status === TUTOR_STATUS.EN_REVISION).length,
      suspendidos: allTutors.filter((t) => t.status === TUTOR_STATUS.SUSPENDIDO).length,
    };

    let filtered = allTutors;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.fullName.toLowerCase().includes(q) ||
          t.email.toLowerCase().includes(q) ||
          t.courses.some((c) => c.courseCode.toLowerCase().includes(q))
      );
    }
    if (courseCode) {
      filtered = filtered.filter((t) => t.courses.some((c) => c.courseCode === courseCode));
    }
    if (status) {
      filtered = filtered.filter((t) => t.status === status);
    }

    filtered.sort((a, b) => b.sessionsCount - a.sessionsCount);

    return {
      items: filtered,
      summary,
      courses: db.coursesCatalog || [],
    };
  },

  async getTutorSupervisionDetail(tutorUserId) {
    const db = await storageRepository.getDatabase();
    const user = db.users.find((u) => u.id === tutorUserId);
    const profile = db.tutorProfiles.find((p) => p.userId === tutorUserId);
    if (!user || !profile) return null;

    const sessions = db.sessions
      .filter((s) => s.tutorId === tutorUserId)
      .map((s) => {
        const student = db.users.find((u) => u.id === s.studentId);
        return {
          ...s,
          studentName: student ? `${student.firstName} ${student.lastName}` : 'Estudiante',
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const reviews = db.reviews.filter((r) => r.tutorId === tutorUserId);
    const avgRating =
      reviews.length > 0
        ? Number(
            (reviews.reduce((sum, r) => sum + r.overallRating, 0) / reviews.length).toFixed(1)
          )
        : 0;

    return {
      user,
      profile,
      sessions,
      averageRating: avgRating,
      reviewCount: reviews.length,
    };
  },

  async suspendTutor(tutorUserId, { reason, note = '' }) {
    if (!reason?.trim()) {
      throw new Error('Selecciona o escribe el motivo de la suspensión.');
    }

    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === tutorUserId);
      if (!profile) throw new Error('Perfil de tutor no encontrado.');
      profile.status = TUTOR_STATUS.SUSPENDIDO;
      profile.suspensionReason = reason.trim();
      profile.suspensionNote = note.trim();
      profile.suspendedAt = new Date().toISOString();
      return profile;
    });
  },

  async reactivateTutor(tutorUserId) {
    return storageRepository.transact((db) => {
      const profile = db.tutorProfiles.find((p) => p.userId === tutorUserId);
      if (!profile) throw new Error('Perfil de tutor no encontrado.');
      profile.status = TUTOR_STATUS.ACTIVO;
      profile.suspensionReason = null;
      profile.suspensionNote = null;
      profile.suspendedAt = null;
      return profile;
    });
  },

  async getUsersList({ search = '', role = '', status = '', page = 1, pageSize = 10 } = {}) {
    const db = await storageRepository.getDatabase();
    const enriched = db.users.map((u) => {
      const profile = db.tutorProfiles.find((p) => p.userId === u.id);
      const roleLabel =
        u.role === USER_ROLES.COORDINADOR
          ? 'Coordinador'
          : u.isTutor
          ? 'Estudiante · Tutor'
          : 'Estudiante';
      return {
        id: u.id,
        fullName: `${u.firstName} ${u.lastName}`,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        career: u.career,
        role: u.role,
        isTutor: u.isTutor,
        roleLabel,
        createdAt: u.createdAt,
        accountStatus: u.accountStatus,
        tutorStatus: profile?.status || null,
      };
    });

    const summary = {
      totalAccounts: enriched.length,
      blockedAccounts: enriched.filter((u) => u.accountStatus === ACCOUNT_STATUS.BLOQUEADO).length,
    };

    let filtered = enriched;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.career.toLowerCase().includes(q)
      );
    }
    if (role === 'estudiante') {
      filtered = filtered.filter((u) => u.role === USER_ROLES.ESTUDIANTE && !u.isTutor);
    } else if (role === 'tutor') {
      filtered = filtered.filter((u) => u.isTutor);
    } else if (role === 'coordinador') {
      filtered = filtered.filter((u) => u.role === USER_ROLES.COORDINADOR);
    }

    if (status) {
      filtered = filtered.filter((u) => u.accountStatus === status);
    }

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return { items, total, page, pageSize, summary };
  },

  async toggleUserBlock(userId) {
    return storageRepository.transact((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new Error('Usuario no encontrado.');
      if (user.role === USER_ROLES.COORDINADOR) {
        throw new Error('No se puede bloquear una cuenta de coordinador.');
      }
      user.accountStatus =
        user.accountStatus === ACCOUNT_STATUS.BLOQUEADO
          ? ACCOUNT_STATUS.ACTIVO
          : ACCOUNT_STATUS.BLOQUEADO;
      return user.accountStatus;
    });
  },

  async getDashboardMetrics({ dateFrom = '2026-05-01', dateTo = '2026-09-30' } = {}) {
    const db = await storageRepository.getDatabase();

    const periodSessions = db.sessions.filter(
      (s) => (!dateFrom || s.date >= dateFrom) && (!dateTo || s.date <= dateTo)
    );

    const completed = periodSessions.filter((s) => s.status === SESSION_STATUS.REALIZADA);
    const cancelled = periodSessions.filter((s) => s.status === SESSION_STATUS.CANCELADA);
    const noShow = periodSessions.filter((s) => s.status === SESSION_STATUS.NO_ASISTIO);

    const closedDenominator = completed.length + noShow.length;
    const noShowRate =
      closedDenominator > 0 ? Math.round((noShow.length / closedDenominator) * 100) : 0;

    const totalHours = Number(
      (completed.reduce((acc, s) => acc + (s.durationMinutes || 60), 0) / 60).toFixed(1)
    );

    const activeTutorsCount = db.tutorProfiles.filter(
      (p) => p.isActive && p.status === TUTOR_STATUS.ACTIVO
    ).length;

    const periodReviews = db.reviews.filter((r) => {
      const d = r.createdAt.slice(0, 10);
      return (!dateFrom || d >= dateFrom) && (!dateTo || d <= dateTo);
    });
    const avgProgramRating =
      periodReviews.length > 0
        ? Number(
            (
              periodReviews.reduce((acc, r) => acc + r.overallRating, 0) / periodReviews.length
            ).toFixed(1)
          )
        : 0;

    // Distribución por curso
    const byCourseMap = new Map();
    periodSessions.forEach((s) => {
      const key = `${s.courseCode} ${s.courseName}`;
      byCourseMap.set(key, (byCourseMap.get(key) || 0) + 1);
    });
    const byCourse = Array.from(byCourseMap.entries())
      .map(([name, sesiones]) => ({ name, sesiones }))
      .sort((a, b) => b.sesiones - a.sesiones);

    // Distribución por carrera (del estudiante solicitante)
    const byCareerMap = new Map();
    periodSessions.forEach((s) => {
      const student = db.users.find((u) => u.id === s.studentId);
      const career = student?.career || 'Otra carrera';
      byCareerMap.set(career, (byCareerMap.get(career) || 0) + 1);
    });
    const byCareer = Array.from(byCareerMap.entries())
      .map(([name, sesiones]) => ({ name, sesiones }))
      .sort((a, b) => b.sesiones - a.sesiones);

    return {
      totalSessions: periodSessions.length,
      completedCount: completed.length,
      cancelledCount: cancelled.length,
      noShowCount: noShow.length,
      noShowRate,
      totalHours,
      activeTutorsCount,
      avgProgramRating,
      reviewCount: periodReviews.length,
      byCourse,
      byCareer,
    };
  },
};
