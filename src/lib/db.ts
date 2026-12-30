import type {
  JuzSummary,
  SurahCacheRecord,
  SurahSummary,
  TafsirCacheRecord,
  WordsCacheRecord,
} from '../types/quran';

const DB_NAME = 'quran_majid_offline_db';
const DB_VERSION = 1;

const STORES = {
  meta: 'meta',
  surahs: 'surahs',
  words: 'words',
  tafsir: 'tafsir',
  bnTranslit: 'bn_translit',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.meta)) db.createObjectStore(STORES.meta);
      if (!db.objectStoreNames.contains(STORES.surahs)) db.createObjectStore(STORES.surahs);
      if (!db.objectStoreNames.contains(STORES.words)) db.createObjectStore(STORES.words);
      if (!db.objectStoreNames.contains(STORES.tafsir)) db.createObjectStore(STORES.tafsir);
      if (!db.objectStoreNames.contains(STORES.bnTranslit)) db.createObjectStore(STORES.bnTranslit);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function idbGet<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbPut<T>(storeName: string, key: IDBValidKey, value: T): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore storage quota errors gracefully
  }
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function idbGetAllKeys(storeName: string): Promise<IDBValidKey[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAllKeys();
      req.onsuccess = () => resolve(req.result ?? []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function idbClearStore(storeName: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export const offlineDB = {
  getSurahIndex: () => idbGet<SurahSummary[]>(STORES.meta, 'surah_index'),
  saveSurahIndex: (items: SurahSummary[]) => idbPut(STORES.meta, 'surah_index', items),

  getJuzIndex: () => idbGet<JuzSummary[]>(STORES.meta, 'juz_index'),
  saveJuzIndex: (items: JuzSummary[]) => idbPut(STORES.meta, 'juz_index', items),

  getSurah: (key: string) => idbGet<SurahCacheRecord>(STORES.surahs, key),
  saveSurah: (key: string, rec: SurahCacheRecord) => idbPut(STORES.surahs, key, rec),
  getAllCachedSurahs: () => idbGetAll<SurahCacheRecord>(STORES.surahs),
  getCachedSurahKeys: () => idbGetAllKeys(STORES.surahs),

  getWords: (surahId: number) => idbGet<WordsCacheRecord>(STORES.words, surahId),
  saveWords: (rec: WordsCacheRecord) => idbPut(STORES.words, rec.surahId, rec),

  getTafsir: (key: string) => idbGet<TafsirCacheRecord>(STORES.tafsir, key),
  saveTafsir: (rec: TafsirCacheRecord) => idbPut(STORES.tafsir, rec.key, rec),

  getBnTranslitMap: () => idbGet<Record<string, string>>(STORES.bnTranslit, 'map'),
  saveBnTranslitMap: (map: Record<string, string>) => idbPut(STORES.bnTranslit, 'map', map),
  clearBnTranslitMap: () => idbClearStore(STORES.bnTranslit),

  clearContentCache: async () => {
    await Promise.all([
      idbClearStore(STORES.surahs),
      idbClearStore(STORES.words),
      idbClearStore(STORES.tafsir),
    ]);
  },

  deleteSurahKey: async (key: string): Promise<void> => {
    try {
      const db = await openDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORES.surahs, 'readwrite');
        tx.objectStore(STORES.surahs).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore
    }
  },

  async estimateStorageMB(): Promise<number> {
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        return Math.round(((est.usage || 0) / (1024 * 1024)) * 100) / 100;
      } catch {
        return 0;
      }
    }
    return 0;
  },
};
