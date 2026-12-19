import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import manifest from '../../art/incoming/coffres/manifest.json';
import { chestDelayMs, erablesChests } from '../../src/content/erables-chests';
import { chestAnchor, chestArt, villageWorld } from '../../src/content/maps/erables-village';
import { settings } from '../../src/content/prototype-settings';
import { available, approach, checkpoint, claim } from '../../src/domain/chests';
import { isFree } from '../../src/domain/collisions';
import { collect, emptySave, parseSave } from '../../src/domain/inventory';
import { Navigation } from '../../src/domain/navigation';

const ordinary = erablesChests.find(c => c.kind === 'ordinary')!;
const gold = erablesChests.find(c => c.kind === 'gold')!;

it('préserve la progression v1 et attribue une seule fois les gains de chaque cycle', () => {
  const before = parseSave({ schemaVersion: 1, coins: 9, inventory: { apple: 1 }, collected: ['old'] });
  const after = claim(before, ordinary, undefined, chestDelayMs);
  expect(after).toMatchObject({ schemaVersion: 2, coins: 12, inventory: { apple: 3 }, collected: ['old'] });
  expect(before.coins).toBe(9);
  const loaded = parseSave(JSON.parse(JSON.stringify(after)));
  expect(claim(loaded, ordinary, undefined, chestDelayMs)).toBe(loaded);
  const due = loaded.chests[ordinary.id];
  const waiting = checkpoint(loaded, chestDelayMs - 1);
  expect(claim(waiting, ordinary, due, chestDelayMs)).toBe(waiting);
  const ready = checkpoint(waiting, chestDelayMs);
  expect(available(ready, ordinary)).toBe(true);
  expect(claim(ready, ordinary, undefined, chestDelayMs)).toBe(ready);
  const renewed = claim(ready, ordinary, due, chestDelayMs);
  expect(renewed.coins).toBe(15);
  expect(renewed.inventory.apple).toBe(5);
  expect(checkpoint(renewed, 0).activeMs).toBe(chestDelayMs);
});

it('conserve le coffre doré ouvert après une collecte, un rechargement et un long délai', () => {
  const opened = claim(emptySave(), gold, undefined, chestDelayMs);
  const saved = collect(opened, { id: 'other', x: 0, y: 0, item: 'coin', quantity: 1 });
  const later = checkpoint(parseSave(JSON.parse(JSON.stringify(saved))), chestDelayMs * 100);
  expect(later.coins).toBe(16);
  expect(later.inventory).toEqual({ ammonite: 1, emerald: 1 });
  expect(claim(later, gold, null, chestDelayMs)).toBe(later);
  expect(available(later, gold)).toBe(false);
});

it('refuse une table invalide sans gain partiel', () => {
  const before = emptySave();
  expect(() => claim(before, { ...gold, rewards: [...gold.rewards, { item: 'apple', quantity: 0 }] }, undefined, chestDelayMs)).toThrow();
  expect(before).toEqual(emptySave());
});

it('garantit une approche praticable et une emprise solide pour chaque coffre', () => {
  const nav = new Navigation(villageWorld, settings.footprint, settings.navigation.cellSize);
  expect(new Set(erablesChests.map(c => c.id)).size).toBe(erablesChests.length);
  for (const chest of erablesChests) {
    expect(isFree(chest, villageWorld, settings.footprint)).toBe(false);
    expect(nav.findPath(villageWorld.spawn, approach(chest), 0).status, chest.id).toBe('found');
    expect(claim(emptySave(), chest, undefined, chestDelayMs).coins).toBeGreaterThan(0);
  }
});

it('vérifie le sprite doré ouvert, ses dimensions et les bases alignées', () => {
  const png = readFileSync('public/assets/erables/objects/chest.gold.open.png');
  expect(createHash('sha256').update(png).digest('hex')).toBe(manifest.sha256);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([60, 76]);
  expect(chestArt.gold.map(chestAnchor)).toEqual([{ x: 30, y: 45 }, { x: 30, y: 72 }]);
  expect(chestArt.ordinary.map(chestAnchor)).toEqual([{ x: 26, y: 43 }, { x: 26, y: 55 }]);
});
