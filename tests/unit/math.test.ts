import { expect, it } from 'vitest';
import { attempt } from '../../src/domain/adventure';
import { schoolCatalog } from '../../src/domain/challenge';
import { emptySave, parseSave } from '../../src/domain/inventory';
import { recordPractice } from '../../src/domain/practice';
import { education } from '../../src/content/education';
import program from '../../src/content/school.json';

it('sépare le tirage de matière et les probabilités de récompenses', () => {
  const s = emptySave(), action = { resident: 'flo' };
  const at = (r: number) => attempt(s, s, action, undefined, () => r);
  expect(at(0.5).ticket?.subject).toBe('fr');
  const first = at(0.49);
  expect(first.ticket?.subject).toBe('math');
  const saved = parseSave(structuredClone(first.save));
  expect(attempt(saved, saved, action).ticket).toEqual(first.ticket);
  const ticket = first.ticket!;
  const q = schoolCatalog(program).math(ticket.seed)!;
  expect(schoolCatalog(program).math(ticket.seed)).toEqual(q);
  const solved = { word: q.id, serial: ticket.serial };
  const done = attempt(saved, s, action, solved);
  expect(done.save.coins).toBe(education.coins.resident);
  expect(attempt(done.save, s, action, solved).save).toBe(done.save);
  const activity = { contentId: q.id, type: 'math', skill: q.type } as const;
  const missed = recordPractice(undefined, activity, 'error', '2026-12-20');
  expect(recordPractice(missed, activity, 'assisted', '2026-12-20')).toMatchObject({
    attempts: 2, errors: 1, assisted: 1, independent: 0,
  });
});

it('conserve les défis français en attente et applique les semaines du programme', () => {
  const s = emptySave();
  const a = { resident: 'za' };
  const saved = attempt(s, s, a).save;
  delete saved.adventure!.pending['resident.za']!.subject;
  expect(attempt(parseSave(saved), s, a).ticket?.subject).toBeUndefined();
  const school = schoolCatalog({ ...program, defaults: { activeWeek: 10,
    exerciseScope: { mode: 'selected-weeks', selectedWeeks: [10] } } });
  expect(school.math(7, '', 'ADD')).toBeUndefined();
  const hear = school.math(7, '', 'HEAR_NUMBER');
  expect(hear?.type === 'HEAR_NUMBER' && hear.choices.every(n => n >= 11 && n <= 15)).toBe(true);
});
