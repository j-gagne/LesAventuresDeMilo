import { emptySave, parseSave, type Save } from '../domain/inventory';

export interface SaveRepository {
  load(): Promise<Save>;
  update(change: (current: Save) => Save): Promise<Save>;
}

// Une transaction relit toujours le dernier état, même avec deux onglets ouverts.
async function transact(change?: (current: Save) => Save): Promise<Save> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('aventures-milo', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('saves');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<Save>((resolve, reject) => {
      const tx = db.transaction('saves', change ? 'readwrite' : 'readonly');
      const store = tx.objectStore('saves');
      const read = store.get('local');
      let result: Save;
      read.onsuccess = () => {
        try {
          const state = read.result === undefined ? emptySave() : parseSave(read.result);
          result = change ? parseSave(change(state)) : state;
          if (change) store.put(result, 'local');
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve(result);
    });
  } finally { db.close(); }
}

export const localSave: SaveRepository = { load: () => transact(), update: transact };
