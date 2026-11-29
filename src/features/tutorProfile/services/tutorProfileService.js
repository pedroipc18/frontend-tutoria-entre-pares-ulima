import { apiClient } from '../../../services/apiClient';

/**
 * TutorProfileService (HU-2) — Conectado al API REST (/api/tutors/*)
 */
export const tutorProfileService = {
  async getCatalog() {
    const data = await apiClient.get('/tutors/courses-catalog', { auth: false });
    return data.courses || [];
  },

  async getMyProfile(_userId) {
    return apiClient.get('/tutors/me');
  },

  async activateAsTutor(_userId) {
    const data = await apiClient.post('/tutors/me/activate', {});
    return data.profile;
  },

  async deactivateTutor(_userId) {
    const data = await apiClient.post('/tutors/me/deactivate', {});
    return data.profile;
  },

  async updateBioAndModality(_userId, { bio, modality, campus }) {
    const data = await apiClient.patch('/tutors/me', { bio, modality, campus });
    return data.profile;
  },

  async upsertCourse(_userId, courseData, editingCode = null) {
    if (editingCode) {
      const data = await apiClient.put(
        `/tutors/me/courses/${encodeURIComponent(editingCode)}`,
        {
          level: courseData.level,
          experience: courseData.experience,
        }
      );
      return data.profile;
    }

    const data = await apiClient.post('/tutors/me/courses', {
      courseCode: courseData.courseCode,
      level: courseData.level,
      experience: courseData.experience,
    });
    return data.profile;
  },

  async removeCourse(_userId, courseCode) {
    const data = await apiClient.delete(`/tutors/me/courses/${encodeURIComponent(courseCode)}`);
    return data.profile;
  },

  async saveWeeklyAvailability(_userId, blocks) {
    const data = await apiClient.put('/tutors/me/availability', { blocks });
    return data.profile;
  },

  async addException(_userId, { date, range, reason }) {
    const data = await apiClient.post('/tutors/me/exceptions', { date, range, reason });
    return {
      profile: data.profile,
      cancelledCount: data.cancelledCount || 0,
    };
  },

  async removeException(_userId, exceptionId) {
    const data = await apiClient.delete(`/tutors/me/exceptions/${encodeURIComponent(exceptionId)}`);
    return data.profile;
  },
};
