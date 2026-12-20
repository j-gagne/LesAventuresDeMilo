import { items } from '../content/catalog';
import { cottage, furnishing } from '../content/house';
import { recipes, type Material, type Recipe } from '../content/recipes';
import { enterHouse, replaceHouse } from './house';
import type { Save } from './inventory';

export function requirements(recipe: Recipe, inventory: Save['inventory']) {
  return (Object.keys(recipe.cost) as Material[]).map(item => {
    const required = recipe.cost[item]!;
    if (items.get(item)?.category !== 'materials' || !Number.isSafeInteger(required) || required <= 0) {
      throw new Error('Recette invalide');
    }
    const owned = inventory[item] ?? 0;
    return { item, required, owned, missing: Math.max(0, required - owned) };
  });
}

export function revision(save: Save): number {
  return save.houses?.[cottage.id]?.revision ?? 0;
}

// Toujours relire le sac dans la transaction. Deux demandes basées sur la même
// révision ne peuvent pas toutes deux ajouter un meuble.
export function craft(save: Save, furniture: string, expected: number): Save {
  const recipe = recipes.find(r => r.furniture === furniture);
  if (!recipe || !furnishing.get(furniture)?.movable || revision(save) !== expected) return save;
  const costs = requirements(recipe, save.inventory);
  if (!costs.length || costs.some(c => c.missing)) return save;
  const inventory = { ...save.inventory };
  for (const { item, required, owned } of costs) {
    if (owned === required) delete inventory[item];
    else inventory[item] = owned - required;
  }
  const current = enterHouse(save);
  const house = current.houses![cottage.id]!;
  let copy = 1;
  for (const p of house.pieces) if (p.id === furniture) copy = Math.max(copy, (p.copy ?? 1) + 1);
  const pieces = [...house.pieces, { id: furniture, copy }];
  return replaceHouse({ ...current, inventory }, { ...house, pieces });
}
