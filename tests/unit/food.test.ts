import { expect, it } from 'vitest';
import { foodIds, foods } from '../../src/content/food';
import { boosted, consume, power } from '../../src/domain/food';
import { emptySave, parseSave } from '../../src/domain/inventory';
import { villageWorld } from '../../src/content/maps/erables-village';
import { canTravel } from '../../src/domain/collisions';
import { settings } from '../../src/content/prototype-settings';

it('additionne les durées sans cumuler les vitesses et rejette un double retrait', () => {
  const s = { ...emptySave(), inventory: { apple: 2, pear: 1, carrot: 1 } };
  const next = consume(s, 'apple', s);
  expect(consume(next, 'apple', s)).toBe(next);
  expect(consume(next, 'carrot', next)).toBe(next);
  const twice = consume(next, 'apple', next);
  const saved = parseSave(JSON.parse(JSON.stringify(consume(twice, 'pear', twice))));
  expect(saved.inventory).toEqual({ carrot: 1 });
  expect(power(saved.powers, 0, 'speed')).toBe(25);
  expect(power(saved.powers, 120000, 'speed')).toBe(20);
  expect(power(saved.powers, 240000, 'speed')).toBe(0);
  expect(() => parseSave({ ...s, powers: { apple: -1 } })).toThrow();
});

it('garde les pouvoirs indépendants et cible les produits récoltés', () => {
  let s = emptySave();
  for (const id of foodIds) {
    s.inventory[id] = 1;
    s = consume(s, id, s);
    if (id !== 'carrot') expect(s.powers?.[id]).toBe(foods[id].minutes * 60000);
  }
  expect(Object.keys(s.powers!)).toHaveLength(15);
  for (const item of ['apple', 'strawberry', 'broccoli', 'log', 'stone'] as const) {
    expect(boosted(s, { item, quantity: 2 }).quantity).toBe(4);
  }
  expect(boosted(s, { item: 'iron-ore', quantity: 1 }).quantity).toBe(1);
  expect(power(s.powers, 0, 'radar')).toBe(300);
});

it('laisse traverser la porte dans les deux sens et garde la clôture', () => {
  const pass = (x: number, from: number, to: number) =>
    canTravel({ x, y: from }, { x, y: to }, villageWorld, settings.footprint);
  expect(pass(3336, 1960, 2070)).toBe(true);
  expect(pass(3336, 2070, 1960)).toBe(true);
  expect(pass(3244, 1960, 2070)).toBe(false);
});
