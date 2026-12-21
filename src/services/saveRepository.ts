import { reconcile } from '../domain/journey';
import { practiceKey, recordPractice, type Outcome, type Practice } from '../domain/practice';
import { emptySave, parseSave, type Save } from '../domain/inventory';

export interface SaveRepository {
  load(): Promise<Save>;
  update(change: (current: Save) => Save): Promise<Save>;
}

// Une transaction relit toujours le dernier état, même avec deux onglets ouverts.
async function transact<T>(key: string, write: boolean, resolveValue: (raw: unknown) => T): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('aventures-milo', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('saves');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('saves', write ? 'readwrite' : 'readonly');
      const store = tx.objectStore('saves');
      const read = store.get(key);
      let result: T;
      read.onsuccess = () => {
        try {
          result = resolveValue(read.result);
          if (write) store.put(result, key);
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

const loadGame = (raw: unknown) => raw === undefined ? emptySave() : parseSave(raw);
export const localSave: SaveRepository = {
  load: () => transact('local', false, loadGame),
  update: change => transact('local', true, raw => {
    const before = loadGame(raw);
    return parseSave(reconcile(before, change(before)));
  }),
};

export function savePractice(activity: Practice, outcome: Outcome) {
  const date = new Date().toISOString();
  return transact(practiceKey(activity), true, raw => recordPractice(raw, activity, outcome, date));
}
