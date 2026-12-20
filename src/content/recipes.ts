import type { Item } from './catalog';
import { chestId } from './house';

export type Material = Extract<Item, { category: 'materials' }>['id'];
export interface Recipe {
  furniture: string;
  cost: Partial<Record<Material, number>>;
}

export const recipes: readonly Recipe[] = [
  { furniture: 'stool', cost: { log: 3 } },
  { furniture: 'chair', cost: { log: 4 } },
  { furniture: 'nightstand', cost: { log: 4 } },
  { furniture: 'low-shelf', cost: { log: 5 } },
  { furniture: 'table', cost: { log: 6 } },
  { furniture: 'bench', cost: { log: 6 } },
  { furniture: chestId, cost: { log: 8 } },
  { furniture: 'dresser', cost: { log: 8 } },
  { furniture: 'bed', cost: { log: 8 } },
  { furniture: 'bookcase', cost: { log: 10 } },
  { furniture: 'wardrobe', cost: { log: 12 } },
  { furniture: 'mini-fountain', cost: { stone: 12 } },
];
