const DB_NAME = 'musicplay-device-library';
const STORE = 'library';
const RECORD = 'current';

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Database blocked'));
  });
}

async function transact(mode, value) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const store = tx.objectStore(STORE);
      const request = mode === 'readwrite' ? store.put(value, RECORD) : store.get(RECORD);
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
    });
  } finally { db.close(); }
}

export async function readDeviceLibrary(parse) {
  try { return parse(JSON.stringify(await transact('readonly'))); }
  catch { return null; }
}

export async function saveDeviceLibrary(library, saveLocal) {
  library.savedAt = Math.max(Date.now(), (Number(library.savedAt) || 0) + 1);
  const snapshot = JSON.parse(JSON.stringify(library));
  const localSaved = saveLocal();
  try {
    await transact('readwrite', snapshot);
    return true;
  } catch { return localSaved; }
}
