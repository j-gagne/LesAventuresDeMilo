import { education } from '../content/education';
import bundled from '../content/school.json';
import { schoolCatalog } from '../domain/challenge';

const url = 'https://raw.githubusercontent.com/j-gagne/MiloApprend-Content/refs/heads/main/program.json';
const key = 'aventures-milo.school.v1';

export function schoolSource(storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage,
  request: typeof fetch = fetch) {
  let current: ReturnType<typeof schoolCatalog> | undefined;
  let updating: Promise<void> | undefined;
  let accepted = '';

  function accept(raw: unknown) {
    if (!raw || typeof raw !== 'object' || !('programId' in raw) || raw.programId !== bundled.programId) {
      throw new Error('Programme inconnu');
    }
    const encoded = JSON.stringify(raw);
    if (encoded === accepted) return;
    current = schoolCatalog(raw);
    accepted = encoded;
  }

  async function refresh() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), education.programTimeout);
    try {
      const response = await request(url, { signal: controller.signal, cache: 'no-store', credentials: 'omit' });
      if (!response.ok) return;
      const raw: unknown = await response.json();
      accept(raw);
      storage().setItem(key, accepted);
    } catch { /* Hors ligne, cache plein ou données invalides : garder le catalogue utilisable. */ }
    finally { clearTimeout(timeout); }
  }

  return {
    open() {
      if (!current) {
        try { accept(JSON.parse(storage().getItem(key) ?? 'null')); } catch { /* Repli embarqué. */ }
        if (!current) accept(bundled);
      }
      updating ??= refresh();
      return current!;
    },
    refreshed: () => updating,
  };
}
