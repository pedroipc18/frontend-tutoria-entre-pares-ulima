import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../features/auth/services/authService';
import { USER_ROLES } from '../data/dataContract';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [activeMode, setActiveMode] = useState('estudiante'); // 'estudiante' | 'tutor' | 'coordinador'
  const [initializing, setInitializing] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const session = await authService.getCurrentSession();
      if (session) {
        setUser(session.user);
        setActiveMode(session.activeMode);
      } else {
        setUser(null);
        setActiveMode('estudiante');
      }
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async (email, password) => {
    const result = await authService.login(email, password);
    setUser(result.user);
    setActiveMode(result.activeMode);
    return result;
  }, []);

  const registerStudent = useCallback(async (payload) => {
    const result = await authService.registerStudent(payload);
    if (!result.requiresVerification && result.user) {
      setUser(result.user);
      setActiveMode(result.activeMode);
    }
    return result;
  }, []);

  const registerCoordinator = useCallback(async (payload) => {
    const result = await authService.registerCoordinator(payload);
    if (!result.requiresVerification && result.user) {
      setUser(result.user);
      setActiveMode(result.activeMode);
    }
    return result;
  }, []);

  const verifyEmail = useCallback(async (email, code) => {
    const result = await authService.verifyEmail(email, code);
    setUser(result.user);
    setActiveMode(result.activeMode);
    return result;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setActiveMode('estudiante');
  }, []);

  const switchMode = useCallback(
    (nextMode) => {
      if (!user || user.role === USER_ROLES.COORDINADOR) return;
      const valid = nextMode === 'tutor' ? 'tutor' : 'estudiante';
      setActiveMode(valid);
      authService.setActiveMode(user.id, valid);
    },
    [user]
  );

  const updateCurrentUser = useCallback((updatedUser) => {
    setUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser));
  }, []);

  const value = {
    user,
    activeMode,
    initializing,
    isAuthenticated: Boolean(user),
    isCoordinator: user?.role === USER_ROLES.COORDINADOR,
    isTutorMode: user?.role === USER_ROLES.ESTUDIANTE && activeMode === 'tutor',
    login,
    registerStudent,
    registerCoordinator,
    verifyEmail,
    logout,
    switchMode,
    updateCurrentUser,
    refreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
}
