import {
  apiClient,
  clearAuthStorage,
  getAuthToken,
  getStoredActiveMode,
  setAuthToken,
  setStoredActiveMode,
} from '../../../services/apiClient';
import { USER_ROLES } from '../../../data/dataContract';

/**
 * AuthService (HU-1) — Conectado al API REST (/api/auth/*)
 */
export const authService = {
  async getCurrentSession() {
    const token = getAuthToken();
    if (!token) return null;

    try {
      const { user } = await apiClient.get('/auth/me');
      if (!user) {
        clearAuthStorage();
        return null;
      }

      const savedMode = getStoredActiveMode();
      const activeMode =
        user.role === USER_ROLES.COORDINADOR
          ? 'coordinador'
          : savedMode === 'tutor'
          ? 'tutor'
          : 'estudiante';

      return { user, activeMode };
    } catch {
      clearAuthStorage();
      return null;
    }
  },

  async login(email, password) {
    const data = await apiClient.post(
      '/auth/login',
      { email: email.trim().toLowerCase(), password },
      { auth: false }
    );
    setAuthToken(data.token);
    setStoredActiveMode(data.activeMode);
    return {
      user: data.user,
      activeMode: data.activeMode,
    };
  },

  async registerStudent(payload) {
    const data = await apiClient.post(
      '/auth/register',
      {
        firstName: payload.firstName,
        lastName: payload.lastName,
        email: payload.email,
        password: payload.password,
        studentCode: payload.studentCode,
        career: payload.career,
        cycle: payload.cycle,
        phone: payload.phone,
        photoUrl: payload.photoUrl,
      },
      { auth: false }
    );
    if (data.token) {
      setAuthToken(data.token);
      setStoredActiveMode(data.activeMode);
    }
    return data;
  },

  async registerCoordinator(payload) {
    const data = await apiClient.post(
      '/auth/register-coordinator',
      {
        firstName: payload.firstName,
        lastName: payload.lastName,
        email: payload.email,
        password: payload.password,
        invitationCode: payload.invitationCode,
        phone: payload.phone,
      },
      { auth: false }
    );
    if (data.token) {
      setAuthToken(data.token);
      setStoredActiveMode(data.activeMode);
    }
    return data;
  },

  async verifyEmail(email, code) {
    const data = await apiClient.post(
      '/auth/verify-email',
      {
        email: email.trim().toLowerCase(),
        code: String(code || '').trim(),
      },
      { auth: false }
    );
    setAuthToken(data.token);
    setStoredActiveMode(data.activeMode);
    return {
      user: data.user,
      activeMode: data.activeMode,
      message: data.message,
    };
  },

  async resendVerificationCode(email) {
    return apiClient.post(
      '/auth/resend-verification',
      { email: email.trim().toLowerCase() },
      { auth: false }
    );
  },

  async logout() {
    clearAuthStorage();
  },

  setActiveMode(_userId, activeMode) {
    setStoredActiveMode(activeMode);
  },

  async updateAccount(_userId, updates) {
    const data = await apiClient.put('/auth/me', {
      firstName: updates.firstName,
      lastName: updates.lastName,
      career: updates.career,
      cycle: updates.cycle,
      phone: updates.phone,
      photoUrl: updates.photoUrl,
    });
    return data.user;
  },

  async changePassword(_userId, currentPassword, newPassword) {
    await apiClient.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return true;
  },

  async requestPasswordRecovery(email) {
    return apiClient.post(
      '/auth/forgot-password',
      { email: email.trim().toLowerCase() },
      { auth: false }
    );
  },

  async resetPasswordWithToken(email, newPassword, code) {
    await apiClient.post(
      '/auth/reset-password',
      {
        email: email.trim().toLowerCase(),
        code: String(code || '').trim(),
        newPassword,
      },
      { auth: false }
    );
    return true;
  },
};
