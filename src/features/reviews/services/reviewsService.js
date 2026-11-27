import { storageRepository } from '../../../services/storageRepository';
import { ACCOUNT_STATUS, SESSION_STATUS, TUTOR_STATUS } from '../../../data/dataContract';

/**
 * ReviewsService (HU-6)
 * Calificaciones por sesión (relación 1:1), edición dentro de ventana de 7 días,
 * eliminación, listado de calificaciones del estudiante y ranking de tutores por curso.
 */

export const reviewsService = {
  async createReview(studentId, { sessionId, overallRating, aspects, comment }) {
    if (!overallRating || overallRating < 1 || overallRating > 5) {
      throw new Error('Selecciona una calificación general entre 1 y 5 estrellas.');
    }
    if (!comment || comment.trim().length < 10) {
      throw new Error('Escribe un breve comentario sobre la sesión (mínimo 10 caracteres).');
    }

    return storageRepository.transact((db) => {
      const ses = db.sessions.find((s) => s.id === sessionId && s.studentId === studentId);
      if (!ses) throw new Error('Sesión no encontrada.');
      if (ses.status !== SESSION_STATUS.REALIZADA) {
        throw new Error('Solo puedes calificar sesiones cerradas como realizadas.');
      }

      const exists = db.reviews.some((r) => r.sessionId === sessionId);
      if (exists) {
        throw new Error('Esta sesión ya cuenta con una calificación registrada.');
      }

      const newReview = {
        id: storageRepository.generateId('rev'),
        sessionId: ses.id,
        tutorId: ses.tutorId,
        studentId,
        courseCode: ses.courseCode,
        courseName: ses.courseName,
        overallRating: Number(overallRating),
        aspects: {
          clarity: Number(aspects?.clarity || overallRating),
          punctuality: Number(aspects?.punctuality || overallRating),
          mastery: Number(aspects?.mastery || overallRating),
        },
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
        updatedAt: null,
      };

      db.reviews.unshift(newReview);
      return newReview;
    });
  },

  async updateReview(studentId, reviewId, { overallRating, aspects, comment }) {
    if (!comment || comment.trim().length < 10) {
      throw new Error('Escribe un comentario de al menos 10 caracteres.');
    }

    return storageRepository.transact((db) => {
      const rev = db.reviews.find((r) => r.id === reviewId && r.studentId === studentId);
      if (!rev) throw new Error('Calificación no encontrada.');

      rev.overallRating = Number(overallRating);
      rev.aspects = {
        clarity: Number(aspects?.clarity || overallRating),
        punctuality: Number(aspects?.punctuality || overallRating),
        mastery: Number(aspects?.mastery || overallRating),
      };
      rev.comment = comment.trim();
      rev.updatedAt = new Date().toISOString();
      return rev;
    });
  },

  async deleteReview(studentId, reviewId) {
    return storageRepository.transact((db) => {
      const exists = db.reviews.some((r) => r.id === reviewId && r.studentId === studentId);
      if (!exists) throw new Error('Calificación no encontrada.');
      db.reviews = db.reviews.filter((r) => r.id !== reviewId);
      return true;
    });
  },

  async getStudentReviews(studentId, courseCode = '') {
    const db = await storageRepository.getDatabase();
    let list = db.reviews.filter((r) => r.studentId === studentId);
    if (courseCode) {
      list = list.filter((r) => r.courseCode === courseCode);
    }

    return list
      .map((r) => {
        const tutor = db.users.find((u) => u.id === r.tutorId);
        const ses = db.sessions.find((s) => s.id === r.sessionId);
        return {
          ...r,
          tutorName: tutor ? `${tutor.firstName} ${tutor.lastName}` : 'Tutor ULima',
          tutorPhoto: tutor?.photoUrl || '',
          sessionDate: ses?.date || r.createdAt.slice(0, 10),
          sessionCode: ses?.code || '',
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getTutorRanking({ courseCode = '', career = '', minReviews = 5 } = {}) {
    const db = await storageRepository.getDatabase();
    const published = db.tutorProfiles.filter((p) => {
      const u = db.users.find((user) => user.id === p.userId);
      return (
        u &&
        u.accountStatus === ACCOUNT_STATUS.ACTIVO &&
        p.isActive &&
        p.status !== TUTOR_STATUS.SUSPENDIDO
      );
    });

    let ranked = published
      .map((p) => {
        const u = db.users.find((user) => user.id === p.userId);
        const tutorReviews = db.reviews.filter((r) => r.tutorId === p.userId);
        const completedCount = db.sessions.filter(
          (s) => s.tutorId === p.userId && s.status === SESSION_STATUS.REALIZADA
        ).length;

        const avg =
          tutorReviews.length > 0
            ? tutorReviews.reduce((acc, r) => acc + r.overallRating, 0) / tutorReviews.length
            : 0;

        return {
          userId: p.userId,
          fullName: `${u.firstName} ${u.lastName}`,
          firstName: u.firstName,
          lastName: u.lastName,
          photoUrl: u.photoUrl,
          career: u.career,
          cycle: u.cycle,
          modality: p.modality,
          courses: p.courses,
          reviewCount: tutorReviews.length,
          completedSessions: Math.max(completedCount, tutorReviews.length),
          averageRating: Number(avg.toFixed(1)),
        };
      })
      .filter((t) => t.reviewCount >= minReviews);

    if (courseCode) {
      ranked = ranked.filter((t) => t.courses.some((c) => c.courseCode === courseCode));
    }
    if (career) {
      ranked = ranked.filter((t) => t.career === career);
    }

    ranked.sort(
      (a, b) => b.averageRating - a.averageRating || b.reviewCount - a.reviewCount
    );

    return {
      items: ranked,
      courses: db.coursesCatalog || [],
    };
  },
};
