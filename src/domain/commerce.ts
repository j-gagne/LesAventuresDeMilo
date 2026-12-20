import type { Good } from '../content/commerce';
import { cottage } from '../content/house';
import { addCopies, replaceHouse, starter } from './house';
import type { Save } from './inventory';

export type Mode = 'buy' | 'sell';

export function available(save: Save, good: Good): number {
  if (good.kind === 'resource') return save.inventory[good.id] ?? 0;
  const house = save.houses?.[cottage.id] ?? starter();
  return house.pieces.filter(p => p.id === good.id && !p.at).length;
}

export function quote(save: Save, good: Good, mode: Mode, quantity: number) {
  const owned = available(save, good);
  const total = good[mode] * quantity;
  const coins = save.coins + (mode === 'buy' ? -total : total);
  const valid = Number.isSafeInteger(quantity) && quantity > 0 && Number.isSafeInteger(total) &&
    total > 0 && Number.isSafeInteger(coins) && coins >= 0 &&
    (mode === 'sell' ? owned >= quantity : Number.isSafeInteger(owned + quantity));
  return { owned, total, coins, valid };
}

// Le prix vient du catalogue. Revalider le récapitulatif affiché dans la transaction IndexedDB.
export function trade(save: Save, catalog: readonly Good[], id: string, mode: Mode,
  quantity: number, expected: Save): Save {
  const good = catalog.find(g => g.id === id);
  if (!good || save.coins !== expected.coins) return save;
  const { valid, owned, coins } = quote(save, good, mode, quantity);
  if (!valid || owned !== available(expected, good)) return save;
  if (good.kind === 'resource') {
    const inventory = { ...save.inventory };
    const count = owned + (mode === 'buy' ? quantity : -quantity);
    if (count) inventory[good.id] = count;
    else delete inventory[good.id];
    return { ...save, coins, inventory };
  }
  const house = save.houses?.[cottage.id] ?? starter();
  if (house.revision !== (expected.houses?.[cottage.id]?.revision ?? 0)) return save;
  let remaining = quantity;
  const pieces = mode === 'buy' ? addCopies(house.pieces, id, quantity) : house.pieces.filter(p => {
    if (p.id !== id || p.at || !remaining) return true;
    remaining--;
    return false;
  });
  return replaceHouse({ ...save, coins }, { ...house, pieces });
}
