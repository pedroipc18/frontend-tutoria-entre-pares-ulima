import { apiClient } from '../../../services/apiClient';

/**
 * DirectoryService (HU-3) — Conectado al API REST (/api/directory/*)
 */
export const directoryService = {
  async getFilterMetadata() {
    return apiClient.get('/directory/metadata', { auth: false });
  },

  async getFeaturedTutors(limit = 4) {
    const data = await apiClient.get('/directory/featured', {
      params: { limit },
      auth: false,
    });
    return data.items || [];
  },

  async searchTutors(filters = {}) {
    return apiClient.get('/directory/tutors', {
      params: {
        query: filters.query,
        courseCode: filters.courseCode,
        career: filters.career,
        modality: filters.modality,
        day: filters.day,
        sortBy: filters.sortBy || 'promedio',
        page: filters.page || 1,
        pageSize: filters.pageSize || 8,
      },
      auth: false,
    });
  },

  async getTutorDetail(tutorUserId, { weekStart } = {}) {
    try {
      return await apiClient.get(`/directory/tutors/${encodeURIComponent(tutorUserId)}`, {
        params: weekStart ? { weekStart } : undefined,
        auth: true,
      });
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },
};
