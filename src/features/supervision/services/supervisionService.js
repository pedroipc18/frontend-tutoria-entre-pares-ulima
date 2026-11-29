import { apiClient } from '../../../services/apiClient';

/**
 * SupervisionService (HU-7) — Conectado al API REST (/api/supervision/*)
 */
export const supervisionService = {
  async getTutorsList({ search = '', courseCode = '', status = '' } = {}) {
    return apiClient.get('/supervision/tutors', {
      params: { search, courseCode, status },
    });
  },

  async getTutorSupervisionDetail(tutorUserId) {
    try {
      return await apiClient.get(`/supervision/tutors/${encodeURIComponent(tutorUserId)}`);
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },

  async suspendTutor(tutorUserId, { reason, note = '' }) {
    const data = await apiClient.patch(
      `/supervision/tutors/${encodeURIComponent(tutorUserId)}/suspend`,
      { reason, note }
    );
    return data.profile;
  },

  async reactivateTutor(tutorUserId) {
    const data = await apiClient.patch(
      `/supervision/tutors/${encodeURIComponent(tutorUserId)}/reactivate`,
      {}
    );
    return data.profile;
  },

  async getUsersList({ search = '', role = '', status = '', page = 1, pageSize = 10 } = {}) {
    return apiClient.get('/supervision/users', {
      params: { search, role, status, page, pageSize },
    });
  },

  async toggleUserBlock(userId) {
    const data = await apiClient.patch(
      `/supervision/users/${encodeURIComponent(userId)}/toggle-block`,
      {}
    );
    return data.accountStatus;
  },

  async getDashboardMetrics({ dateFrom = '2026-05-01', dateTo = '2026-09-30' } = {}) {
    return apiClient.get('/supervision/metrics', {
      params: { dateFrom, dateTo },
    });
  },
};
