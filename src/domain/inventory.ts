import { catalog, items, type Filter, type ItemId } from '../content/catalog';
import type { Point } from './geometry';

type Collectible = Exclude<ItemId, 'coin-stack'>;
export interface Pickup extends Point {
  id: string;
  item: Collectible;
  quantity: number;
}
export interface Save {
  schemaVersion: 1;
  inventory: Partial<Record<Exclude<Collectible, 'coin'>, number>>;
  coins: number;
  collected: string[];
}

export function emptySave(): Save {
  return { schemaVersion: 1, inventory: {}, coins: 0, collected: [] };
}

export function parseSave(raw: unknown): Save {
  const state = raw as Partial<Save> | null;
  if (!state || state.schemaVersion !== 1 || typeof state.coins !== 'number' || !Number.isSafeInteger(state.coins) || state.coins < 0 ||
      !Array.isArray(state.collected) || !state.collected.every(id => typeof id === 'string' && id.length > 0) ||
      new Set(state.collected).size !== state.collected.length ||
      !state.inventory || Object.getPrototypeOf(state.inventory) !== Object.prototype ||
      !Object.entries(state.inventory).every(([id, n]) => items.has(id) && id !== 'coin' &&
        id !== 'coin-stack' && Number.isSafeInteger(n) && n > 0)) {
    throw new Error('Sauvegarde invalide ou incompatible');
  }
  return state as Save;
}

export function collect(state: Save, pickup: Pickup): Save {
  if (state.collected.includes(pickup.id)) return state;
  const { item, quantity } = pickup;
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error('Quantité incorrecte');
  const next = { ...state, inventory: { ...state.inventory }, collected: [...state.collected, pickup.id] };
  if (item === 'coin') next.coins += quantity;
  else next.inventory[item] = (state.inventory[item] ?? 0) + quantity;
  return parseSave(next);
}

export function stacks(state: Save, filter: Filter) {
  return catalog.flatMap(item => {
    if (item.id === 'coin-stack' || item.id === 'coin' || (filter !== 'all' && filter !== item.category)) return [];
    const count = state.inventory[item.id];
    return count ? [{ item, count }] : [];
  });
}
