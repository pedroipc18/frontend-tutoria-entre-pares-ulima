import seedData from '../data/seedData.json';

/**
 * StorageRepository — Capa base de persistencia local (Patrón Repository).
 *
 * REGLA DE ORO:
 * Ningún componente React accede directamente a localStorage ni muta datos semilla.
 * Todos los servicios de cada feature (auth, tutorProfile, directory, sessions,
 * sessionClosure, reviews, supervision) leen y escriben a través de este repositorio.
 *
 * En la Entrega 2, cada servicio reemplazará estas llamadas por fetch/axios hacia
 * la API REST en Node.js/Express sin modificar los componentes ni los Custom Hooks.
 */

const STORAGE_KEY = 'ulima_tutorias_pares_db_v1';
const SESSION_AUTH_KEY = 'ulima_tutorias_pares_auth_v1';
const DEFAULT_DELAY_MS = 140;

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function simulateLatency(ms = DEFAULT_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readDbSync() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = deepClone(seedData);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.tutorProfiles)) {
      const initial = deepClone(seedData);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    return deepClone(seedData);
  }
}

function writeDbSync(nextDb) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDb));
  return deepClone(nextDb);
}

export const storageRepository = {
  async getDatabase() {
    await simulateLatency(90);
    return deepClone(readDbSync());
  },

  async getCollection(collectionName) {
    await simulateLatency(90);
    const db = readDbSync();
    return deepClone(db[collectionName] || []);
  },

  async saveCollection(collectionName, items) {
    await simulateLatency(120);
    const db = readDbSync();
    db[collectionName] = deepClone(items);
    writeDbSync(db);
    return deepClone(items);
  },

  async transact(mutatorFn) {
    await simulateLatency(120);
    const db = readDbSync();
    const result = mutatorFn(db);
    writeDbSync(db);
    return deepClone(result);
  },

  async resetToSeed() {
    await simulateLatency(120);
    const fresh = deepClone(seedData);
    writeDbSync(fresh);
    window.localStorage.removeItem(SESSION_AUTH_KEY);
    return fresh;
  },

  getAuthSession() {
    try {
      const raw = window.localStorage.getItem(SESSION_AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  saveAuthSession(sessionPayload) {
    if (!sessionPayload) {
      window.localStorage.removeItem(SESSION_AUTH_KEY);
      return;
    }
    window.localStorage.setItem(SESSION_AUTH_KEY, JSON.stringify(sessionPayload));
  },

  clearAuthSession() {
    window.localStorage.removeItem(SESSION_AUTH_KEY);
  },

  generateId(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  },
};
