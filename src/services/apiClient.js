/**
 * Cliente HTTP centralizado para comunicación con el API REST (Entrega 2).
 * Usa import.meta.env.VITE_API_URL, adjunta el token JWT en Authorization: Bearer
 * y normaliza los errores del servidor para los servicios y hooks de React.
 */

const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'ulima_tutorias_jwt_v2';
const MODE_STORAGE_KEY = 'ulima_tutorias_mode_v2';

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento del navegador
  }
}

export function clearAuthStorage() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(MODE_STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento del navegador
  }
}

export function getStoredActiveMode() {
  try {
    return window.localStorage.getItem(MODE_STORAGE_KEY) || 'estudiante';
  } catch {
    return 'estudiante';
  }
}

export function setStoredActiveMode(mode) {
  try {
    if (mode) {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    }
  } catch {
    // Ignorar errores de almacenamiento del navegador
  }
}

export function buildQueryString(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      sp.set(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

async function request(method, path, { body = undefined, params = undefined, auth = true } = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}${params ? buildQueryString(params) : ''}`;

  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor API. Verifica que el backend esté en ejecución.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const serverErr = data?.error || {};
    const message =
      serverErr.message ||
      data?.message ||
      `Error al comunicarse con el servidor (HTTP ${response.status}).`;

    // Si el token expiró o la cuenta fue bloqueada en una ruta protegida, limpiar sesión local
    if (
      auth &&
      (response.status === 401 || serverErr.code === 'ACCOUNT_BLOCKED') &&
      normalizedPath !== '/auth/login'
    ) {
      clearAuthStorage();
    }

    throw new ApiError(message, {
      status: response.status,
      code: serverErr.code || 'HTTP_ERROR',
      details: serverErr.details || null,
    });
  }

  return data;
}

export const apiClient = {
  get: (path, options = {}) => request('GET', path, options),
  post: (path, body, options = {}) => request('POST', path, { ...options, body }),
  put: (path, body, options = {}) => request('PUT', path, { ...options, body }),
  patch: (path, body, options = {}) => request('PATCH', path, { ...options, body }),
  delete: (path, options = {}) => request('DELETE', path, options),
};
