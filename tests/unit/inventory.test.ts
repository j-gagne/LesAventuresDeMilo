import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import manifest from '../../art/incoming/inventaire/manifest.json';
import { catalog } from '../../src/content/catalog';
import { erablesPickups } from '../../src/content/erables-pickups';
import { settings } from '../../src/content/prototype-settings';
import { villageWorld } from '../../src/content/maps/erables-village';
import { collect, emptySave, parseSave, stacks, type Pickup } from '../../src/domain/inventory';
import { isFree } from '../../src/domain/collisions';

it('associe les 52 références aux icônes originales, noms et catégories du kit', () => {
  expect(catalog).toHaveLength(52);
  expect(new Set(catalog.map(item => item.id)).size).toBe(52);
  for (const item of catalog) {
    const source = manifest.items.find(a => a.id === item.id)!;
    expect([source.category, source.nameFr]).toEqual([item.category, item.name]);
    expect(item.description.length).toBeGreaterThan(12);
    const bytes = readFileSync('public/assets/inventory/' + source.file);
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(source.sha256);
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20), bytes[25]]).toEqual([64, 64, 6]);
  }
});

it('conserve les quantités et un seul solde sans double attribution après rechargement', () => {
  const before = emptySave();
  const saved = erablesPickups.reduce(collect, before);
  const restored = parseSave(JSON.parse(JSON.stringify(saved)));
  expect(before).toEqual(emptySave());
  expect(restored.collected).toHaveLength(erablesPickups.length);
  expect(erablesPickups.reduce(collect, restored)).toEqual(saved);
  expect(saved.coins).toBe(5);
  expect(saved.inventory).toEqual({ branches: 3, stone: 2, apple: 2, 'maple-leaves': 2 });
  expect(stacks(saved, 'food').map(e => e.item.id)).toEqual(['apple']);
  expect(stacks(saved, 'tools')).toHaveLength(0);
  for (const drop of erablesPickups) expect(isFree(drop, villageWorld, settings.footprint), drop.id).toBe(true);
});

it('ne limite pas le nombre de piles aux 18 emplacements visibles', () => {
  const state = emptySave();
  for (const { id } of catalog) if (id !== 'coin' && id !== 'coin-stack') state.inventory[id] = 3;
  expect(stacks(parseSave(state), 'all')).toHaveLength(50);
});

it('refuse les versions inconnues, données invalides et quantités non positives', () => {
  for (const invalid of [{ schemaVersion: 3 }, { activeMs: -1 }, { chests: { bad: -1 } }, { inventory: { apple: -1 } }, { inventory: { coin: 1 } },
    { coins: 0.5 }, { collected: ['a', 'a'] }, { inventory: { inconnu: 2 } }]) {
    expect(() => parseSave({ ...emptySave(), ...invalid })).toThrow();
  }
  const invalid: Pickup = { ...erablesPickups[0]!, quantity: 0 };
  expect(() => collect(emptySave(), invalid)).toThrow();
});
