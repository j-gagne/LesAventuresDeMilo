import { expect, it } from 'vitest';
import { parseSchoolProgram, createAnswerBank, placeOccurrence, type OccurrencePlacements } from '@j-gagne/milo-learning-engine';
import { schoolCatalog } from '../../src/domain/challenge';
import { schoolSource } from '../../src/services/school';
import bundled from '../../src/content/school.json';
import { school } from '../school-fixture';

it('montre la lettre muette sans en faire une réponse ou un distracteur', () => {
  const silent = structuredClone(school);
  const word = silent.weeks[0]!.words[0]!;
  word.display = word.audioText = 'lamas';
  Object.assign(word.segmentations[0]!.segments, {
    2: { literal: 's', note: 'Pluriel', silent: true },
  });
  const catalog = schoolCatalog(silent, () => 0);
  const puzzle = catalog('complete')!;
  expect(puzzle.silentSegmentIndexes).toEqual([2]);
  expect(puzzle.segments[2]).toBe('s');
  expect(puzzle.slots.map(slot => slot.segmentIndex)).not.toContain(2);
  expect(puzzle.choices.map(choice => choice.text)).not.toContain('s');
  expect(catalog('spell')).toBeUndefined();
});

it('conserve la prononciation et les distracteurs du programme', () => {
  const puzzle = schoolCatalog(school, () => 0)('complete')!;
  expect(puzzle.spoken).toBe('mâ, comme dans lama');
  expect(puzzle.choices.map(c => c.text)).toEqual(['mi', 'ma', 'mo']);
});

it('épelle sans réutiliser une occurrence et respecte le périmètre scolaire', () => {
  const puzzle = schoolCatalog(school)('spell')!;
  const bank = createAnswerBank(puzzle);
  const a = bank.filter(t => t.text === 'a');
  expect(a).toHaveLength(2);
  let placed: OccurrencePlacements = {};
  for (const slot of puzzle.slots) {
    const tile = bank.find(t => t.text === slot.expected && !Object.values(placed).includes(t.id))!;
    const result = placeOccurrence(puzzle, bank, placed, slot.segmentIndex, tile.id);
    expect(result.accepted).toBe(true);
    placed = result.placements;
    if (slot.segmentIndex === 1) expect(placeOccurrence(puzzle, bank, placed, 3, tile.id).accepted).toBe(false);
    expect(result.complete).toBe(slot.segmentIndex === 3);
  }
  const restricted = schoolCatalog({ ...bundled, defaults: { activeWeek: 2,
    exerciseScope: { mode: 'selected-weeks', selectedWeeks: [1] } } });
  expect(restricted('spell')).toBeUndefined();
  expect(restricted('complete')).toBeUndefined();
});

it('charge le dernier programme valide et ne remplace jamais le défi en cours', async () => {
  let cached = 'invalide';
  const storage = () => ({ getItem: () => cached, setItem: (_: string, text: string) => { cached = text; } });
  const source = schoolSource(storage, async () => Response.json(school));
  const session = source.open();
  expect(session('complete')).toBeDefined();
  await source.refreshed();
  expect(source.open()).not.toBe(session);
  expect(source.open()('spell')?.word).toBe('lama');
  for (const raw of [{ ...school, weeks: [] }, { ...school, programId: 'autre' }]) {
    const next = schoolSource(storage, async () => Response.json(raw));
    expect(next.open()('spell')?.word).toBe('lama');
    await next.refreshed();
    expect(JSON.parse(cached)).toEqual(school);
  }
  const offline = schoolSource(() => { throw Error(); }, async () => { throw Error(); });
  expect(offline.open()('complete')).toBeDefined();
  await offline.refreshed();
});

it('pondère les dernières semaines actives et garde un défi reproductible', () => {
  const program = parseSchoolProgram(bundled);
  const weeks = new Map(program.units.map(u=>[u.id,u.introducedInWeek]));
  let rolls: number[] = [];
  const catalog = schoolCatalog(bundled, () => rolls.shift() ?? 0);
  const latest = bundled.defaults.activeWeek;
  const counts = [0,0,0];
  let syllable = false;
  for (let i=0;i<100;i++) {
    // Tirages indépendants pour la tranche, la difficulté et la variante.
    rolls = [(i+0.5)/100, 0.1, ((i*37)%100)/100];
    const { contentId } = catalog('complete')!;
    const age = latest-weeks.get(contentId)!;
    const bucket = age<3 ? 0 : age<6 ? 1 : 2;
    counts[bucket] = counts[bucket]! + 1;
    if (contentId.startsWith('syllable-')) syllable = true;
  }
  expect(counts).toEqual([70,20,10]);
  expect(syllable).toBe(true);
  const recent = [1,2,3].map(seed=>catalog.question(seed,'')!.puzzle.contentId);
  const q = catalog.question(1,recent.join('|'))!;
  expect(recent).not.toContain(q.puzzle.contentId);
  expect(q).toEqual(catalog.question(1,recent.join('|')));
});
