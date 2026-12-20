import { expect, it } from 'vitest';
import { erablesChests } from '../../src/content/erables-chests';
import { erablesPickups } from '../../src/content/erables-pickups';
import { resourceAt } from '../../src/content/harvest';
import { villageObjects } from '../../src/content/maps/erables-village';
import { recipes } from '../../src/content/recipes';
import { attempt, chooseGuide, keyOf, spawn, type Action } from '../../src/domain/adventure';
import { emptySave, parseSave, type Save } from '../../src/domain/inventory';
import { schoolCatalog } from '../../src/domain/challenge';
import bundled from '../../src/content/school.json';

const resources = villageObjects.flatMap(p => resourceAt(p) ?? []);
const reload = (s: Save) => parseSave(structuredClone(s));
const start = (a: Action, save = emptySave()) => spawn(save, [a], () => 0);
function challenge(a: Action, s: Save) {
  const first = attempt(s, s, a);
  const saved = reload(first.save);
  expect(first.ticket).toBeDefined();
  expect(first.rewards).toBeUndefined();
  expect(saved).toEqual({ ...s, adventure: first.save.adventure });
  const resumed = attempt(spawn(saved, [a], () => 0.99), saved, a);
  expect(resumed.ticket).toEqual(first.ticket);
  const answer = { serial: first.ticket!.serial, word: 'word-lama' };
  expect(attempt(saved, s, a, { ...answer, serial: 0 }).save).toBe(saved);
  const done = attempt(saved, s, a, answer);
  expect(done.earned).toBe(true);
  expect(done.save.adventure?.pending[keyOf(a)]).toBeUndefined();
  expect(attempt(done.save, s, a, answer).save).toBe(done.save);
  return { done: reload(done.save), saved, answer };
}

it.each(['axe', 'pickaxe'] as const)('garde le troisième coup de %s en attente et additionne les bonus', tool => {
  const resource = resources.find(r => r.tool === tool && !r.iron)!;
  const a = { resource };
  let s = start(a, { ...emptySave(), inventory: { [tool]: 1 }, powers: { pumpkin: 500, potato: 500 } });
  for (const hits of [1, 2]) {
    const result = attempt(s, s, a);
    expect(result.ticket).toBeUndefined();
    expect(result.save.harvest?.[resource.id]).toMatchObject({ hits, due: 0 });
    s = reload(result.save);
  }
  const { done } = challenge(a, s);
  expect(done.coins).toBe(3);
  expect(done.inventory).toMatchObject(tool === 'axe' ? { log: 6, branches: 3 } : { stone: 6 });
  expect(done.harvest?.[resource.id]?.due).toBeGreaterThan(0);
  expect(attempt(done, s, a).save).toBe(done);
});

it('ne bloque pas l’arrosage et réserve le légume mûr', () => {
  const resource = resources.find(r => r.tool === 'watering-can' && !r.ripe && r.base !== 'strawberry')!;
  const a = { resource };
  const s = start(a, { ...emptySave(), inventory: { 'watering-can': 1 } });
  const watered = attempt(s, s, a);
  expect(watered.ticket).toBeUndefined();
  const ripe = { ...watered.save, activeMs: 30000 };
  const { done } = challenge(a, ripe);
  expect(done).toMatchObject({ coins: 2, inventory: { [resource.base]: 2 } });
});

it('préserve le tirage de la pomme au rechargement et la collecte ordinaire', () => {
  const a = { pickup: erablesPickups.find(p => p.item === 'apple')! };
  const s = spawn(emptySave(), [a], () => 0.5);
  expect(spawn(reload(s), [a], () => 0)).toEqual(s);
  expect(attempt(s, s, a).save).toMatchObject({ coins: 0, inventory: { apple: 1 } });
  const { done } = challenge(a, start(a, { ...emptySave(), powers: { strawberry: 1000 } }));
  expect(done).toMatchObject({ coins: 2, inventory: { apple: 3 }, collected: [a.pickup.id] });
});

it.each(['ordinary', 'gold'] as const)('ne duplique jamais le contenu du coffre %s', kind => {
  const a = { chest: erablesChests.find(c => c.kind === kind)! };
  const { done } = challenge(a, start(a));
  expect(done.coins).toBe(kind === 'gold' ? 25 : 8);
  expect(done.inventory).toEqual(kind === 'gold' ? { emerald: 1, ammonite: 1 } : { apple: 2 });
});

it('revérifie le coût complet et rembourse après la fabrication seulement', () => {
  const a = { recipe: recipes.find(r => r.furniture === 'table')! };
  const s = start(a, { ...emptySave(), inventory: { log: 6 } });
  const { done, saved, answer } = challenge(a, s);
  expect(done).toMatchObject({ coins: 5, inventory: { log: 1 } });
  const short = { ...saved, inventory: { log: 5 } };
  expect(attempt(short, short, a).ticket).toBeUndefined();
  expect(attempt(short, s, a, answer).save).toBe(short);
});

it('renouvelle les défis des habitants et retrouve les tuiles sans répéter le dernier mot', () => {
  const a = { resident: 'za' };
  const { done } = challenge(a, start(a));
  const next = attempt(done, done, a).ticket!;
  expect(next).toMatchObject({ guide: 'za', serial: 2, avoid: 'word-lama' });
  expect(done.coins).toBe(5);
  const catalog = schoolCatalog(bundled);
  const q = catalog.question(next.seed, '')!;
  expect(q).toEqual(catalog.question(next.seed, ''));
  expect(catalog.question(next.seed, q.puzzle.contentId)!.puzzle.contentId).not.toBe(q.puzzle.contentId);
  expect([0, 0.349, 0.35, 0.699, 0.70].map(v => chooseGuide(() => v))).toEqual(['za', 'za', 'flo', 'flo', 'sophie']);
});
