import { apiClient } from '../../../services/apiClient';

/**
 * ReviewsService (HU-6) — Conectado al API REST (/api/reviews/*)
 */
export const reviewsService = {
  async createReview(_studentId, { sessionId, overallRating, aspects, comment }) {
    const data = await apiClient.post('/reviews', {
      sessionId,
      overallRating,
      aspects,
      comment,
    });
    return data.review;
  },

  async updateReview(_studentId, reviewId, { overallRating, aspects, comment }) {
    const data = await apiClient.put(`/reviews/${encodeURIComponent(reviewId)}`, {
      overallRating,
      aspects,
      comment,
    });
    return data.review;
  },

  async deleteReview(_studentId, reviewId) {
    await apiClient.delete(`/reviews/${encodeURIComponent(reviewId)}`);
    return true;
  },

  async getStudentReviews(_studentId, courseCode = '') {
    const data = await apiClient.get('/reviews/me', {
      params: { courseCode },
    });
    return data.items || [];
  },

  async getTutorRanking({ courseCode = '', career = '', minReviews = 5 } = {}) {
    return apiClient.get('/reviews/ranking', {
      params: { courseCode, career, minReviews },
      auth: false,
    });
  },
};
