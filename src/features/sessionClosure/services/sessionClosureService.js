import { apiClient } from '../../../services/apiClient';

/**
 * SessionClosureService (HU-5) — Conectado al API REST (/api/sessions/*)
 */
export const sessionClosureService = {
  async saveDraft(sessionId, _tutorId, { studentAttended, tutorAttended, durationMinutes, workedOn, pendingTopics }) {
    const data = await apiClient.put(`/sessions/${encodeURIComponent(sessionId)}/closure-draft`, {
      studentAttended,
      tutorAttended,
      durationMinutes,
      workedOn,
      pendingTopics,
    });
    return data.session;
  },

  async closeSession(
    sessionId,
    _tutorId,
    { studentAttended, tutorAttended, durationMinutes, workedOn, pendingTopics }
  ) {
    const data = await apiClient.post(`/sessions/${encodeURIComponent(sessionId)}/close`, {
      studentAttended,
      tutorAttended,
      durationMinutes,
      workedOn,
      pendingTopics,
    });
    return data.session;
  },

  async addMaterial(sessionId, _tutorId, { title, description, url }) {
    const data = await apiClient.post(`/sessions/${encodeURIComponent(sessionId)}/materials`, {
      title,
      description,
      url,
    });
    return data.materials || [];
  },

  async updateMaterial(sessionId, _tutorId, materialId, { title, description, url }) {
    const data = await apiClient.put(
      `/sessions/${encodeURIComponent(sessionId)}/materials/${encodeURIComponent(materialId)}`,
      { title, description, url }
    );
    return data.materials || [];
  },

  async removeMaterial(sessionId, _tutorId, materialId) {
    const data = await apiClient.delete(
      `/sessions/${encodeURIComponent(sessionId)}/materials/${encodeURIComponent(materialId)}`
    );
    return data.materials || [];
  },

  async getTutorHoursSummary(_tutorId, { dateFrom = '2026-05-01', dateTo = '2026-12-31' } = {}) {
    return apiClient.get('/sessions/hours-summary', {
      params: { dateFrom, dateTo },
    });
  },
};
