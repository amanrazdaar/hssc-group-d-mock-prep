const DB_NAME = 'hssc_group_d_db';
const DB_VERSION = 1;

export const DEFAULT_SETTINGS = {
  language: 'en',
  category: 'general',
  screenProtect: true,
  license: null,
};

let cachedDb = null;

function openDb() {
  if (cachedDb) return Promise.resolve(cachedDb);
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
      if (!db.objectStoreNames.contains('attempts')) {
        const store = db.createObjectStore('attempts', { keyPath: 'id' });
        store.createIndex('by-date', 'submittedAt', { unique: false });
      }
    };
    req.onsuccess = () => {
      cachedDb = req.result;
      resolve(cachedDb);
    };
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

function runTx(storeName, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

export async function loadSettings() {
  try {
    const saved = await runTx('meta', 'readonly', (s) => s.get('settings'));
    return { ...DEFAULT_SETTINGS, ...(saved || {}) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings) {
  return runTx('meta', 'readwrite', (s) => s.put(settings, 'settings'));
}

export async function loadDraft() {
  try {
    return (await runTx('meta', 'readonly', (s) => s.get('activeDraft'))) || null;
  } catch {
    return null;
  }
}

export async function saveDraft(draft) {
  return runTx('meta', 'readwrite', (s) => s.put(draft, 'activeDraft'));
}

export async function clearDraft() {
  return runTx('meta', 'readwrite', (s) => s.delete('activeDraft'));
}

export async function listAttempts() {
  try {
    const rows = await runTx('attempts', 'readonly', (s) => s.getAll());
    return (rows || []).sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  } catch {
    return [];
  }
}

export async function saveAttempt(attempt) {
  await runTx('attempts', 'readwrite', (s) => s.put(attempt));
  return attempt;
}

export async function clearAllAttempts() {
  return runTx('attempts', 'readwrite', (s) => s.clear());
}

export async function exportBackupJson() {
  const [settings, attempts] = await Promise.all([loadSettings(), listAttempts()]);
  return JSON.stringify(
    {
      app: 'HSSC Group D Mock Prep',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      settings: { language: settings.language, category: settings.category },
      attempts,
    },
    null,
    2
  );
}

export async function importBackupJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed?.attempts)) {
    throw new Error('Invalid backup JSON file.');
  }
  for (const att of parsed.attempts) {
    if (att && att.id && att.testId && att.report) {
      await saveAttempt(att);
    }
  }
  return parsed.attempts.length;
}
