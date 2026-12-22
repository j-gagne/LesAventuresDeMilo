import { reconcile } from '../domain/journey';
import { practiceKey, recordPractice, type Outcome, type Practice, type Statistics } from '../domain/practice';
import { emptySave, parseSave, type Save } from '../domain/inventory';
import { archive, validateSnapshot, type Archive, type Position, type Snapshot } from '../domain/portableSave';
import { checkpoint } from '../domain/chests';
import type { ZonePosition } from '../domain/zonePosition';

export interface SaveRepository {
  load(): Promise<Save>;
  update(change: (current: Save) => Save): Promise<Save>;
}

interface Stamp { generation: number; revision: number }
type Read = (store: IDBObjectStore) => IDBRequest<unknown> | IDBRequest<unknown[]>;
const get = (key: string): Read => store => store.get(key);
const historyRange = () => IDBKeyRange.bound('education.v1:', 'education.v1;', false, true);
let generation: number | undefined;
let tail = Promise.resolve();

// La file couvre aussi les ouvertures de base et les écritures pédagogiques lancées sans await.
function transact<T>(write: boolean, reads: Read[],
  execute: (store: IDBObjectStore, stamp: Stamp, values: unknown[]) => T): Promise<T> {
  const result = tail.then(() => new Promise<T>((resolve, reject) => {
    const request = indexedDB.open('aventures-milo', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('saves');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction('saves', write ? 'readwrite' : 'readonly');
        const store = tx.objectStore('saves');
        const meta = store.get('stamp');
        const requests = reads.map(read => read(store));
        let value: T;
        // Les requêtes IndexedDB se terminent dans l'ordre de soumission.
        (requests.at(-1) ?? meta).onsuccess = () => {
          try {
            const stamp: Stamp = meta.result ?? { generation: 0, revision: 0 };
            generation ??= stamp.generation;
            if (generation !== stamp.generation) throw Error('Partie remplacée. Recharge la page.');
            value = execute(store, stamp, requests.map(r => r.result));
            if (write) store.put({ ...stamp, revision: stamp.revision + 1 }, 'stamp');
          } catch (error) {
            tx.abort();
            reject(error);
          }
        };
        tx.onabort = () => reject(tx.error);
        tx.oncomplete = () => resolve(value);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  }));
  tail = result.then(() => {}, () => {});
  return result;
}

const loadGame = (raw: unknown) => raw === undefined ? emptySave() : parseSave(raw);
function updateGame(store: IDBObjectStore, raw: unknown, change: (s: Save) => Save) {
  const before = loadGame(raw);
  const result = parseSave(reconcile(before, change(before)));
  store.put(result, 'local');
  return result;
}
export const localSave: SaveRepository = {
  load: () => transact(false, [get('local')], (_, __, [raw]) => loadGame(raw)),
  update: change => transact(true, [get('local')], (store, _, [raw]) => updateGame(store, raw, change)),
};

// Le point de reprise technique reste local. Un transfert a toujours priorité.
export function readZone() {
  return transact(false, [get('resume'), get('zone.v1')], (_, __, [resume, zone]) => resume ? undefined : zone);
}

export function writeZone(position: ZonePosition) {
  return transact(true, [], store => { store.put(position, 'zone.v1'); });
}

// Seul le premier démarrage après un transfert doit reprendre à cet endroit.
export function startGame(change: (s: Save) => Save) {
  return transact(true, [get('local'), get('resume')], (store, _, [raw, resume]) => {
    const game = updateGame(store, raw, change);
    if (resume) store.delete('resume');
    return { game, position: resume as Position | undefined };
  });
}

export function savePractice(activity: Practice, outcome: Outcome) {
  const date = new Date().toISOString();
  const key = practiceKey(activity);
  return transact(true, [get(key)], (store, _, [raw]) => {
    const stats = recordPractice(raw, activity, outcome, date);
    store.put(stats, key);
    return stats;
  });
}

export function snapshot(position: Position, elapsed: number) {
  return transact(false, [get('local'), store => store.getAll(historyRange()), get('backup')],
    (_, stamp, [raw, records, backup]) => {
      const game = checkpoint(loadGame(raw), elapsed);
      const current = archive({ game, position, practice: records as Statistics[] });
      return { current, revision: stamp.revision, backup: backup as Archive | undefined };
    });
}

export function replaceGame(preview: Awaited<ReturnType<typeof snapshot>>, next?: Snapshot) {
  return transact(true, [], (store, stamp) => {
    if (stamp.revision !== preview.revision) throw Error('Partie modifiée. Rouvre les paramètres.');
    if (next) validateSnapshot(next);
    store.put(preview.current, 'backup');
    store.delete('zone.v1');
    store.delete(historyRange());
    store.put(next?.game ?? emptySave(), 'local');
    if (next) {
      store.put(next.position, 'resume');
      for (const stats of next.practice) store.put(stats, practiceKey(stats));
    } else store.delete('resume');
    // La session qui a demandé le remplacement conserve elle aussi l'ancienne génération.
    stamp.generation++;
  });
}
