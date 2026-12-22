import { validJourney, type Journey } from './journey';
import type { Powers } from '../content/food';
import { validPowers } from './food';
import { validHouse, type House } from './house';
import { catalog, items, type Filter, type ItemId } from '../content/catalog';
import type { Point } from './geometry';

type Collectible = Exclude<ItemId, 'coin-stack'>;
export interface Reward {
  item: Collectible;
  quantity: number;
}
export interface Pickup extends Point, Reward { id: string }
export interface Progress { revision: number; hits: number; due: number }
export interface Ticket {
  subject?: 'math' | 'fr';
  serial: number;
  seed: number;
  guide: string;
  avoid: string;
  helped: boolean;
}
export interface AdventureState {
  flags: Record<string, boolean>;
  pending: Record<string, Ticket>;
  serial: number;
  last: string;
  recentFrench?: string[];
}
function validAdventure(a: AdventureState) {
  return a && Number.isSafeInteger(a.serial) && a.serial >= 0 && typeof a.last === 'string' &&
    (a.recentFrench === undefined || (Array.isArray(a.recentFrench) && a.recentFrench.length <= 5 &&
      a.recentFrench.every(id => typeof id === 'string'))) &&
    a.flags && Object.getPrototypeOf(a.flags) === Object.prototype && Object.values(a.flags).every(v => typeof v === 'boolean') &&
    a.pending && Object.getPrototypeOf(a.pending) === Object.prototype && Object.values(a.pending).every(t =>
      t && (t.subject === undefined || t.subject === 'math' || t.subject === 'fr') && Number.isSafeInteger(t.serial) && t.serial > 0 && t.serial <= a.serial && Number.isSafeInteger(t.seed) &&
      typeof t.guide === 'string' && typeof t.avoid === 'string' && typeof t.helped === 'boolean');
}

export interface Save {
  journey?: Journey;
  adventure?: AdventureState;
  powers?: Powers;
  houses?: Record<string, House>;
  harvest?: Record<string, Progress>;
  schemaVersion: 2;
  activeMs: number;
  // Échéance en temps de jeu actif, ou null pour une ouverture définitive.
  chests: Record<string, number | null>;
  inventory: Partial<Record<Exclude<Collectible, 'coin'>, number>>;
  coins: number;
  collected: string[];
}

export function emptySave(): Save {
  return { schemaVersion: 2, activeMs: 0, chests: {}, inventory: {}, coins: 0, collected: [] };
}

export function parseSave(raw: unknown): Save {
  if (raw && typeof raw === 'object' && 'schemaVersion' in raw && raw.schemaVersion === 1) {
    if ('chests' in raw || 'activeMs' in raw) throw new Error('Version incohérente');
    return parseSave({ ...raw, schemaVersion: 2, activeMs: 0, chests: {} });
  }
  const state = raw as Partial<Save> | null;
  if (!state || state.schemaVersion !== 2 ||
      (state.journey !== undefined && !validJourney(state.journey)) ||
      (state.adventure !== undefined && !validAdventure(state.adventure)) ||
      (state.powers !== undefined && !validPowers(state.powers)) ||
      typeof state.activeMs !== 'number' || !Number.isSafeInteger(state.activeMs) || state.activeMs < 0 ||
      (state.houses !== undefined && (!state.houses || Object.getPrototypeOf(state.houses) !== Object.prototype ||
        !Object.entries(state.houses).every(([id, house]) => id && validHouse(house)))) ||
      (state.harvest !== undefined && (!state.harvest || Object.getPrototypeOf(state.harvest) !== Object.prototype ||
        !Object.entries(state.harvest).every(([id, p]) => id && p && Number.isSafeInteger(p.revision) && p.revision > 0 &&
          Number.isSafeInteger(p.hits) && p.hits >= 0 && p.hits < 3 && Number.isSafeInteger(p.due) && p.due >= 0 &&
          !(p.hits && p.due)))) ||
      !state.chests || Object.getPrototypeOf(state.chests) !== Object.prototype ||
      !Object.entries(state.chests).every(([id, due]) => id.length > 0 && (due === null || (Number.isSafeInteger(due) && due > 0))) || typeof state.coins !== 'number' || !Number.isSafeInteger(state.coins) || state.coins < 0 ||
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
  return grant({ ...state, collected: [...state.collected, pickup.id] }, [pickup]);
}

export function grant(state: Save, rewards: readonly Reward[]): Save {
  const next = { ...state, inventory: { ...state.inventory } };
  for (const { item, quantity } of rewards) {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new Error('Quantité incorrecte');
    if (item === 'coin') next.coins += quantity;
    else next.inventory[item] = (next.inventory[item] ?? 0) + quantity;
  }
  return parseSave(next);
}

export function stacks(state: Save, filter: Filter) {
  return catalog.flatMap(item => {
    if (item.id === 'coin-stack' || item.id === 'coin' || (filter !== 'all' && filter !== item.category)) return [];
    const count = state.inventory[item.id];
    return count ? [{ item, count }] : [];
  });
}
