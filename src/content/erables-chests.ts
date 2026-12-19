import type { Chest } from '../domain/chests';
import type { Reward } from '../domain/inventory';

export const chestDelayMs = 5 * 60_000;
const rewards = {
  orchard: [{ item: 'coin', quantity: 3 }, { item: 'apple', quantity: 2 }],
  forest: [{ item: 'coin', quantity: 4 }, { item: 'branches', quantity: 2 }],
  bank: [{ item: 'coin', quantity: 3 }, { item: 'stone', quantity: 2 }],
  plaza: [{ item: 'coin', quantity: 15 }, { item: 'ammonite', quantity: 1 }, { item: 'emerald', quantity: 1 }],
  grove: [{ item: 'coin', quantity: 15 }, { item: 'ruby', quantity: 1 }, { item: 'gold-maple-leaf', quantity: 1 }],
} as const satisfies Record<string, readonly Reward[]>;

export const erablesChests: Chest[] = [
  { id: 'erables.place.ouest', kind: 'ordinary', x: 1520, y: 1176, rewards: rewards.orchard },
  { id: 'erables.artisans', kind: 'ordinary', x: 1162, y: 1080, rewards: rewards.forest },
  { id: 'erables.rive', kind: 'ordinary', x: 611, y: 1824, rewards: rewards.bank },
  { id: 'erables.place.est', kind: 'gold', x: 1956, y: 1176, rewards: rewards.plaza },
  { id: 'erables.bosquet', kind: 'gold', x: 3550, y: 555, rewards: rewards.grove },
];
