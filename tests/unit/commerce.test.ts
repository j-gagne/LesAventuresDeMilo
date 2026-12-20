import { expect, test } from 'vitest';
import { mathi } from '../../src/content/commerce';
import { cottage, furnishing } from '../../src/content/house';
import { items } from '../../src/content/catalog';
import { recipes } from '../../src/content/recipes';
import { available, trade, type Mode } from '../../src/domain/commerce';
import { decorate, pieceKey } from '../../src/domain/house';
import { emptySave, parseSave, type Save } from '../../src/domain/inventory';

function order(s: Save, id: string, mode: Mode, n = 1, expected = s) {
  return parseSave(trade(s, mathi, id, mode, n, expected));
}

test('Mathi propose uniquement des ressources et des décorations ordinaires', () => {
  expect(new Set(mathi.map(g => g.id)).size).toBe(28);
  for (const g of mathi) {
    if (g.kind === 'resource') expect(['materials', 'food']).toContain(items.get(g.id)?.category);
    else {
      expect(furnishing.get(g.id)?.movable).toBe(true);
      expect(g.sell).toBe(Math.floor(g.buy / 2));
      expect(recipes.some(r => r.furniture === g.id)).toBe(false);
    }
    const start = { ...emptySave(), coins: g.buy };
    const bought = order(start, g.id, 'buy');
    expect(bought.coins).toBe(0);
    expect(available(bought, g)).toBe(available(start, g) + 1);
    expect(order(bought, g.id, 'sell').coins).toBe(g.sell);
  }
});

test('le sac et les pièces changent ensemble, une seule fois par confirmation', () => {
  const s = { ...emptySave(), coins: 40 };
  const next = order(s, 'apple', 'buy', 3);
  expect(next.inventory.apple).toBe(3);
  expect(next.coins).toBe(25);
  expect(s.inventory.apple).toBeUndefined();
  expect(order(next, 'apple', 'buy', 3, s)).toBe(next);
  expect(order(next, 'apple', 'sell', 4)).toBe(next);
  expect(order(next, 'apple', 'sell', 3)).toMatchObject({ coins: 31, inventory: {} });
  expect(order(next, 'apple', 'sell', 3).inventory.apple).toBeUndefined();
  const changed = { ...next, inventory: { apple: 1 } };
  expect(order(changed, 'apple', 'sell', 1, next)).toBe(changed);
  for (const n of [0, -1, 1.5, NaN, Infinity, 9]) expect(order(s, 'apple', 'buy', n)).toBe(s);
});

test('seuls les exemplaires rangés sont vendus, même après plusieurs achats', () => {
  const start = { ...emptySave(), coins: 100 };
  const two = order(start, 'plant', 'buy', 2);
  const three = order(two, 'plant', 'buy');
  const house = (s: Save) => s.houses![cottage.id]!;
  const player = { x: 240, y: 112 };
  const plant = { id: 'plant', copy: 2, at: { x: 160, y: 240 } };
  const placed = decorate(three, plant, player, house(three).revision);
  expect(order(placed, 'plant', 'sell', 1, three)).toBe(placed);
  const oneSold = order(placed, 'plant', 'sell');
  expect(house(oneSold).pieces.filter(p => p.id === 'plant').map(pieceKey)).toEqual(['plant:2', 'plant:3']);
  const last = order(oneSold, 'plant', 'sell');
  expect(order(last, 'plant', 'sell')).toBe(last);
  expect(house(last).pieces).toContainEqual(plant);
  const stored = decorate(last, { id: 'plant', copy: 2 }, player, house(last).revision);
  expect(order(stored, 'plant', 'sell').coins).toBe(70);
});

test('outils, trésors, trophées et meubles protégés sont exclus', () => {
  const s = order({ ...emptySave(), inventory: { axe: 1, ruby: 1 }, coins: 80 }, 'clock', 'buy');
  s.houses![cottage.id]!.pieces.push({ id: 'gold-trophy' }, { id: 'globe' });
  for (const id of ['chair', 'bed', 'chest-closed', 'axe', 'ruby', 'gold-trophy', 'globe', 'coin']) {
    expect(order(s, id, 'sell')).toBe(s);
    expect(order(s, id, 'buy')).toBe(s);
  }
});
