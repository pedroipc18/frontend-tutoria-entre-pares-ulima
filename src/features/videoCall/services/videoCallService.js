import { API_BASE_URL, apiClient } from '../../../services/apiClient';

/**
 * Servicio de la sala de videollamada propia (WebRTC).
 * La API REST valida el acceso y entrega servidores ICE (STUN/TURN) con credenciales temporales;
 * la señalización en tiempo real usa Socket.IO en el mismo servidor de Render.
 */

// Socket.IO vive en la raíz del servidor (no bajo /api)
export const SIGNALING_URL = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return 'http://localhost:4000';
  }
})();

export const videoCallService = {
  async getRoomAccess(sessionId) {
    return apiClient.get(`/video/${encodeURIComponent(sessionId)}/access`);
  },

  async getPresence(sessionId) {
    return apiClient.get(`/video/${encodeURIComponent(sessionId)}/presence`);
  },
};
