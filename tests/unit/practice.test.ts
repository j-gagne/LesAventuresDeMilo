import { it, expect } from 'vitest';
import { practiceKey, recordPractice, type Practice } from '../../src/domain/practice';
import { schoolCatalog } from '../../src/domain/challenge';
import bundled from '../../src/content/school.json';

const word: Practice = { type: 'spell', skill: 'orthographe', contentId: 'word-lama' };

it('sépare les compétences et cumule les tentatives sans muter la précédente', () => {
  const first = recordPractice(undefined, word, 'error', '2026-12-18');
  const second = recordPractice(first, word, 'assisted', '2026-12-19');
  expect(recordPractice(second, word, 'independent', '2026-12-20')).toMatchObject({
    attempts: 3, independent: 1, assisted: 1, errors: 1, lastPractice: '2026-12-20',
  });
  expect(first.attempts).toBe(1);
  expect(practiceKey(word)).not.toBe(practiceKey({ ...word, type: 'complete', skill: 'segments' }));
  expect(() => recordPractice(first, { ...word, contentId: 'autre' }, 'error', '')).toThrow();
});

it('une lecture orale ne prouve jamais une réussite', () => {
  const oral = { ...word, type: 'reading', skill: 'lecture-orale' } as const;
  expect(recordPractice(undefined, oral, 'independent', '2026-12-20')).toMatchObject({
    attempts: 1, guided: 1, independent: 0, assisted: 0, errors: 0,
  });
});

it('respecte les semaines choisies pour Je lis et ne répète pas de page', () => {
  const { pages } = schoolCatalog({ ...bundled, defaults: { activeWeek: 4,
    exerciseScope: { mode: 'selected-weeks', selectedWeeks: [3] } } }, () => 0).reading();
  expect(pages.length).toBeGreaterThan(0);
  expect(pages.every(p => p.introducedInWeek === 3)).toBe(true);
  expect(new Set(pages.map(p => p.id)).size).toBe(pages.length);
});
