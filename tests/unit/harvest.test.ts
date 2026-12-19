import { expect, it } from 'vitest';
import { harvestRules, resourceAt } from '../../src/content/harvest';
import { villageObjects, villageWorld } from '../../src/content/maps/erables-village';
import { settings } from '../../src/content/prototype-settings';
import { isFree } from '../../src/domain/collisions';
import { harvest, offer, resourceApproach, stage } from '../../src/domain/harvest';
import { emptySave, parseSave } from '../../src/domain/inventory';

const resources = villageObjects.flatMap(place => resourceAt(place) ?? []);

it('conserve le sac v2 et offre chaque outil une seule fois', () => {
  const old = parseSave({ ...emptySave(), coins: 9, inventory: { apple: 3 }, chests: { gold: null } });
  const save = ['za', 'jo', 'flo', 'za', 'jo', 'flo'].reduce(offer, old);
  expect(save).toEqual({ ...old, inventory: { apple: 3, axe: 1, pickaxe: 1, 'watering-can': 1 } });
  expect(() => parseSave({ ...save, harvest: { x: { revision: 1, due: -1, hits: 1 } } })).toThrow();
});

it('utilise des identifiants uniques et des points libres devant les ressources', () => {
  expect(new Set(resources.map(r => r.id)).size).toBe(resources.length);
  for (const r of resources) {
    expect(isFree(resourceApproach(r, villageWorld)!, villageWorld, settings.footprint), r.id).toBe(true);
  }
});

it.each([
  ['maple.young', { log: 2, branches: 1 }],
  ['rocks.small', { stone: 2 }],
  ['rocks.mossy', { 'iron-ore': 1 }],
] as const)('trois coups, rechargement et renouvellement de %s', (base, reward) => {
  const r = resources.find(r => r.base === base && (base !== 'rocks.mossy' || r.iron))!;
  const old = emptySave();
  expect(harvest(old, r, 0)).toBe(old);
  let save = offer(old, r.tool === 'axe' ? 'za' : 'jo');
  for (let i = 0; i < 3; i++) {
    expect(save.inventory).toEqual({ [r.tool]: 1 });
    save = parseSave(JSON.parse(JSON.stringify(harvest(save, r, i))));
    expect(harvest(save, r, i)).toBe(save);
  }
  expect(save.inventory).toEqual({ [r.tool]: 1, ...reward });
  expect(harvest(save, r, 3)).toBe(save);
  expect(stage({ ...save, activeMs: harvestRules[r.tool].delay }, r)).toBe('ready');
});

it('attend le temps actif après arrosage et redonne une pousse après récolte', () => {
  const r = resources.find(r => r.base === 'carrot' && !r.ripe)!;
  const wet = harvest(offer(emptySave(), 'flo'), r, 0);
  const delay = harvestRules['watering-can'].delay;
  expect(stage({ ...wet, activeMs: delay - 1 }, r)).toBe('waiting');
  expect(harvest(wet, r, 1)).toBe(wet);
  const ripe = { ...wet, activeMs: delay };
  expect(stage(ripe, r)).toBe('ripe');
  const dry = harvest(ripe, r, 1);
  expect(dry.inventory.carrot).toBe(1);
  expect(stage(dry, r)).toBe('ready');
  expect(harvest(dry, r, 1)).toBe(dry);
});
