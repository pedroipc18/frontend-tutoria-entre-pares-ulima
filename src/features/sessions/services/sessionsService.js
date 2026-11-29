import { apiClient } from '../../../services/apiClient';

/**
 * SessionsService (HU-4) — Conectado al API REST (/api/sessions/*)
 */
export const sessionsService = {
  async checkOverlap({ studentId, tutorId, date, startHour, durationMinutes = 60, excludeSessionId = null }) {
    return apiClient.get('/sessions/check-overlap', {
      params: {
        studentId,
        tutorId,
        date,
        startHour,
        durationMinutes,
        excludeSessionId,
      },
    });
  },

  async createSessionRequest({ tutorId, courseCode, topic, modality, date, startHour, durationMinutes = 60 }) {
    const data = await apiClient.post('/sessions', {
      tutorId,
      courseCode,
      topic,
      modality,
      date,
      startHour,
      durationMinutes,
    });
    return data.session;
  },

  async getSessionsForUser(_userId, viewMode = 'estudiante', filters = {}) {
    const data = await apiClient.get('/sessions', {
      params: {
        viewMode,
        status: filters.status,
        courseCode: filters.courseCode,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      },
    });
    return data.items || [];
  },

  async getTutorRequests(_tutorId) {
    return apiClient.get('/sessions/requests');
  },

  async acceptRequest(sessionId) {
    const data = await apiClient.patch(`/sessions/${encodeURIComponent(sessionId)}/accept`, {});
    return data.session;
  },

  async rejectRequest(sessionId, _tutorId, reason) {
    const data = await apiClient.patch(`/sessions/${encodeURIComponent(sessionId)}/reject`, {
      reason,
    });
    return data.session;
  },

  async proposeAlternative(sessionId, _tutorId, { date, startHour, note }) {
    const data = await apiClient.patch(`/sessions/${encodeURIComponent(sessionId)}/propose`, {
      date,
      startHour,
      note,
    });
    return data.session;
  },

  async respondToProposedSlot(sessionId, _studentId, accept) {
    const data = await apiClient.patch(
      `/sessions/${encodeURIComponent(sessionId)}/respond-proposal`,
      { accept }
    );
    return data.session;
  },

  async cancelSession(sessionId, _actorId, reason = '') {
    const data = await apiClient.patch(`/sessions/${encodeURIComponent(sessionId)}/cancel`, {
      reason,
    });
    return data.session;
  },

  async getSessionDetail(sessionId) {
    try {
      const data = await apiClient.get(`/sessions/${encodeURIComponent(sessionId)}`);
      return data.session;
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },
};
