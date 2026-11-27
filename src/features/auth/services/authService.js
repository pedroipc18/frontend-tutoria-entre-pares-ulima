import { storageRepository } from '../../../services/storageRepository';
import {
  ACCOUNT_STATUS,
  COORDINATOR_EMAIL_REGEX,
  INSTITUTIONAL_EMAIL_REGEX,
  USER_ROLES,
} from '../../../data/dataContract';

/**
 * AuthService (HU-1)
 * Encapsula registro, inicio/cierre de sesión, edición de cuenta,
 * cambio de contraseña y recuperación de acceso sobre StorageRepository.
 */

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

export const authService = {
  async getCurrentSession() {
    const saved = storageRepository.getAuthSession();
    if (!saved?.userId) return null;
    const users = await storageRepository.getCollection('users');
    const found = users.find((u) => u.id === saved.userId);
    if (!found || found.accountStatus === ACCOUNT_STATUS.BLOQUEADO) {
      storageRepository.clearAuthSession();
      return null;
    }
    return {
      user: sanitizeUser(found),
      activeMode:
        found.role === USER_ROLES.COORDINADOR
          ? 'coordinador'
          : saved.activeMode === 'tutor'
          ? 'tutor'
          : 'estudiante',
    };
  },

  async login(email, password) {
    const normalizedEmail = email.trim().toLowerCase();
    return storageRepository.transact((db) => {
      const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!user) {
        const err = new Error(
          'Correo o contraseña incorrectos. Verifica tus datos e inténtalo otra vez.'
        );
        err.code = 'INVALID_CREDENTIALS';
        throw err;
      }

      if (user.accountStatus === ACCOUNT_STATUS.BLOQUEADO) {
        const err = new Error(
          'Tu cuenta se encuentra bloqueada. Contacta a tutorias@ulima.edu.pe para más información.'
        );
        err.code = 'ACCOUNT_BLOCKED';
        throw err;
      }

      if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
        const err = new Error(
          'Acceso temporalmente bloqueado por múltiples intentos fallidos. Inténtalo en 15 minutos.'
        );
        err.code = 'ACCOUNT_LOCKED';
        throw err;
      }

      if (user.password !== password) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        const remaining = MAX_LOGIN_ATTEMPTS - user.failedLoginAttempts;
        if (remaining <= 0) {
          user.lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000).toISOString();
          user.failedLoginAttempts = 0;
          const err = new Error(
            'Has superado el máximo de intentos. Tu acceso fue bloqueado temporalmente por 15 minutos.'
          );
          err.code = 'ACCOUNT_LOCKED';
          throw err;
        }
        const err = new Error(
          `Correo o contraseña incorrectos. Te quedan ${remaining} ${
            remaining === 1 ? 'intento' : 'intentos'
          } antes de bloquear el acceso por 15 minutos.`
        );
        err.code = 'INVALID_CREDENTIALS';
        err.remainingAttempts = remaining;
        throw err;
      }

      user.failedLoginAttempts = 0;
      user.lockedUntil = null;
      const activeMode =
        user.role === USER_ROLES.COORDINADOR ? 'coordinador' : 'estudiante';

      storageRepository.saveAuthSession({
        userId: user.id,
        activeMode,
      });

      return {
        user: sanitizeUser(user),
        activeMode,
      };
    });
  },

  async registerStudent(payload) {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (!INSTITUTIONAL_EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error('El correo institucional debe terminar en @aloe.ulima.edu.pe');
    }

    return storageRepository.transact((db) => {
      const exists = db.users.some((u) => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        throw new Error('Ya existe una cuenta registrada con este correo institucional.');
      }

      const newUser = {
        id: storageRepository.generateId('usr'),
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        email: normalizedEmail,
        password: payload.password,
        studentCode: payload.studentCode?.trim() || `2026${Math.floor(1000 + Math.random() * 8999)}`,
        career: payload.career,
        cycle: payload.cycle,
        phone: payload.phone?.trim() || '',
        photoUrl: payload.photoUrl?.trim() || '',
        role: USER_ROLES.ESTUDIANTE,
        isTutor: false,
        accountStatus: ACCOUNT_STATUS.ACTIVO,
        createdAt: new Date().toISOString(),
        failedLoginAttempts: 0,
        lockedUntil: null,
      };

      db.users.push(newUser);
      storageRepository.saveAuthSession({ userId: newUser.id, activeMode: 'estudiante' });
      return { user: sanitizeUser(newUser), activeMode: 'estudiante' };
    });
  },

  async registerCoordinator(payload) {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (!COORDINATOR_EMAIL_REGEX.test(normalizedEmail)) {
      throw new Error('El correo de coordinador debe terminar en @ulima.edu.pe');
    }

    return storageRepository.transact((db) => {
      const invitation = (db.coordinatorInvitations || []).find(
        (inv) =>
          inv.code.toUpperCase() === payload.invitationCode.trim().toUpperCase() && !inv.used
      );
      if (!invitation) {
        throw new Error(
          'Código de invitación inválido o ya utilizado. Solicita uno a la Dirección de Bienestar.'
        );
      }

      const exists = db.users.some((u) => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        throw new Error('Ya existe una cuenta registrada con este correo.');
      }

      invitation.used = true;
      const newCoord = {
        id: storageRepository.generateId('usr'),
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        email: normalizedEmail,
        password: payload.password,
        studentCode: `COORD-${Math.floor(100 + Math.random() * 899)}`,
        career: 'Dirección de Bienestar Universitario',
        cycle: 'Coordinación',
        phone: payload.phone?.trim() || '',
        photoUrl: '',
        role: USER_ROLES.COORDINADOR,
        isTutor: false,
        accountStatus: ACCOUNT_STATUS.ACTIVO,
        createdAt: new Date().toISOString(),
        failedLoginAttempts: 0,
        lockedUntil: null,
      };

      db.users.push(newCoord);
      storageRepository.saveAuthSession({ userId: newCoord.id, activeMode: 'coordinador' });
      return { user: sanitizeUser(newCoord), activeMode: 'coordinador' };
    });
  },

  async logout() {
    storageRepository.clearAuthSession();
  },

  setActiveMode(userId, activeMode) {
    storageRepository.saveAuthSession({ userId, activeMode });
  },

  async updateAccount(userId, updates) {
    return storageRepository.transact((db) => {
      const idx = db.users.findIndex((u) => u.id === userId);
      if (idx === -1) throw new Error('Usuario no encontrado.');

      const allowed = {
        firstName: updates.firstName?.trim() ?? db.users[idx].firstName,
        lastName: updates.lastName?.trim() ?? db.users[idx].lastName,
        career: updates.career ?? db.users[idx].career,
        cycle: updates.cycle ?? db.users[idx].cycle,
        phone: updates.phone?.trim() ?? db.users[idx].phone,
        photoUrl: updates.photoUrl?.trim() ?? db.users[idx].photoUrl,
      };

      db.users[idx] = { ...db.users[idx], ...allowed };
      return sanitizeUser(db.users[idx]);
    });
  },

  async changePassword(userId, currentPassword, newPassword) {
    return storageRepository.transact((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new Error('Usuario no encontrado.');
      if (user.password !== currentPassword) {
        throw new Error('La contraseña actual no es correcta.');
      }
      if (newPassword.length < 8) {
        throw new Error('La nueva contraseña debe tener al menos 8 caracteres.');
      }
      user.password = newPassword;
      return true;
    });
  },

  async requestPasswordRecovery(email) {
    const normalized = email.trim().toLowerCase();
    const users = await storageRepository.getCollection('users');
    const found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
      throw new Error('No encontramos una cuenta asociada a ese correo institucional.');
    }
    return { email: found.email, sentAt: new Date().toISOString() };
  },

  async resetPasswordWithToken(email, newPassword) {
    const normalized = email.trim().toLowerCase();
    return storageRepository.transact((db) => {
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) throw new Error('Cuenta no encontrada.');
      user.password = newPassword;
      user.failedLoginAttempts = 0;
      user.lockedUntil = null;
      return true;
    });
  },

  async resetDemoDatabase() {
    await storageRepository.resetToSeed();
  },
};
