import { levels, missions, type Level, type Mission } from '../content/journey';
import { cottage } from '../content/house';
import { villageObjects } from '../content/maps/erables-village';
import { resourceAt } from '../content/harvest';
import { addCopies, enterHouse, replaceHouse, starter, pieceKey } from './house';
import type { Save } from './inventory';

export interface Journey {
  xp: number;
  claimed: number[];
  completed: string[];
  seen: string[];
  tracking: string;
}

export function validJourney(p: Journey) {
  return !!p && Number.isSafeInteger(p.xp) && p.xp >= 0 && typeof p.tracking === 'string' &&
    Array.isArray(p.claimed) && p.claimed.every(n => Number.isSafeInteger(n) && n > 0) &&
    [p.completed, p.seen].every(a => Array.isArray(a) && a.every(v => typeof v === 'string'));
}

export function progress(xp: number) {
  const index = levels.reduce((i, l, n) => xp >= l.threshold ? n : i, 0);
  const level = levels[index]!, next = levels[index + 1];
  return { level, number: index + 1, next, remaining: next ? next.threshold - xp : 0,
    fraction: next ? (xp - level.threshold) / (next.threshold - level.threshold) : 1 };
}

function deliver(s: Save, reward: Level): Save {
  if (reward.coins) s = { ...s, coins: s.coins + reward.coins };
  if (!reward.furniture) return s;
  const state = enterHouse(s);
  const home = state.houses![cottage.id]!;
  return replaceHouse(state, { ...home, pieces: addCopies(home.pieces, reward.furniture, 1) });
}

export const villageResources = villageObjects.flatMap(p => resourceAt(p) ?? []);
const initial = starter().pieces;
function proof(s: Save, m: Mission) {
  const pieces = s.houses?.[cottage.id]?.pieces ?? [];
  switch (m.id) {
    case 'tree': return villageResources.some(r => r.tool === 'axe' && (s.harvest?.[r.id]?.revision ?? 0) >= 3);
    case 'vegetable': return villageResources.some(r => r.tool === 'watering-can' && r.base !== 'strawberry' &&
      (s.harvest?.[r.id]?.revision ?? 0) >= (r.ripe ? 1 : 2));
    case 'chair': return pieces.some(p => p.id === 'chair' && (p.copy ?? 1) > 1);
    case 'decorate': return pieces.some(p => {
      const old = initial.find(o => pieceKey(o) === pieceKey(p));
      return !!p.at && (!!p.color || old?.at?.x !== p.at.x || old?.at?.y !== p.at.y);
    });
    default: return !!s.inventory[m.id];
  }
}

export function journey(s: Save): Journey {
  return s.journey ?? { xp: 0, claimed: [], completed: missions.filter(m => proof(s, m)).map(m => m.id), seen: [], tracking: '' };
}

// Les preuves déjà présentes à la migration ne produisent aucune nouvelle récompense.
export function reconcile(before: Save, after: Save): Save {
  const previous = journey(before);
  const current = after.journey ?? previous;
  const completed = [...current.completed];
  for (const m of missions) {
    if (completed.includes(m.id) || !proof(after, m)) continue;
    completed.push(m.id);
    if ('bonus' in m && !previous.completed.includes(m.id)) after = deliver(after, { threshold: 0, furniture: m.bonus });
  }
  return { ...after, journey: { ...current, completed, tracking: completed.includes(current.tracking) ? '' : current.tracking } };
}

export function earn(s: Save, amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0) throw Error('Expérience invalide');
  const old = journey(s), xp = old.xp + amount;
  for (const level of levels) {
    if (level.threshold > old.xp && level.threshold <= xp && !level.gift) s = deliver(s, level);
  }
  return { ...s, journey: { ...old, xp } };
}

export function gifts(j: Journey, id: string) {
  return levels.flatMap((l, i) => l.gift && l.threshold <= j.xp && !j.claimed.includes(i + 1) &&
    (l.gift === id || (l.gift === 'both' && ['flo', 'za'].includes(id))) ? [i + 1] : []);
}

export function claimGift(s: Save, id: string, number: number): Save {
  const j = journey(s);
  if (!gifts(j, id).includes(number)) return s;
  return { ...deliver(s, levels[number - 1]!), journey: { ...j, claimed: [...j.claimed, number] } };
}

export function status(j: Journey, m: Mission) {
  if (j.completed.includes(m.id)) return 'Terminée';
  if ('requires' in m && !j.completed.includes(m.requires)) return 'Verrouillée';
  return j.tracking === m.id ? 'En cours' : 'À découvrir';
}
export function availableMissions(j: Journey) {
  return missions.filter(m => !['Terminée', 'Verrouillée'].includes(status(j, m)));
}
