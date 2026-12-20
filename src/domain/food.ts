import { foodIds, foods, type Food, type Powers } from '../content/food';
import type { Reward, Save } from './inventory';

export function validPowers(p: Powers): boolean {
  return !!p && Object.getPrototypeOf(p) === Object.prototype &&
    Object.entries(p).every(([id, end]) => Object.hasOwn(foods, id) && Number.isSafeInteger(end) && end > 0);
}

export function consume(save: Save, id: Food, expected: Save): Save {
  const count = save.inventory[id];
  if (!count || !foods[id]?.value || count !== expected.inventory[id] || save.powers?.[id] !== expected.powers?.[id]) return save;
  const end = Math.max(save.activeMs, save.powers?.[id] ?? 0) + foods[id].minutes * 60000;
  if (!Number.isSafeInteger(end)) return save;
  const inventory = { ...save.inventory };
  if (count === 1) delete inventory[id];
  else inventory[id] = count - 1;
  return { ...save, inventory, powers: { ...save.powers, [id]: end } };
}

export function power(powers: Powers | undefined, now: number, capacity: string): number {
  let best = 0;
  if (powers) for (const id of foodIds) {
    const f = foods[id];
    if ((powers[id] ?? 0) > now && f.capacity === capacity) best = Math.max(best, f.value);
  }
  return best;
}

export function yieldType(item: Reward['item']) {
  return ['apple', 'pear', 'blueberry', 'strawberry'].includes(item) ? 'fruit'
    : ['carrot', 'tomato', 'cucumber', 'green-bean', 'broccoli', 'lettuce', 'pumpkin', 'potato'].includes(item)
      ? 'vegetable' : item === 'log' || item === 'branches' ? 'wood' : item === 'stone' ? 'stone' : '';
}

export function boosted(save: Save, reward: Reward): Reward {
  const { item, quantity } = reward;
  const capacity = yieldType(item);
  return { item, quantity: quantity * (power(save.powers, save.activeMs, capacity) || 1) };
}
