import { expect, it } from 'vitest';
import { harvestRules } from '../../src/content/harvest';
import { chestId, cottage, furnishing, room } from '../../src/content/house';
import { recipes } from '../../src/content/recipes';
import { craft, requirements, revision } from '../../src/domain/crafting';
import { chestAccess, decorate, enterHouse, transfer } from '../../src/domain/house';
import { emptySave, parseSave, type Save } from '../../src/domain/inventory';

const home = (s: Save) => s.houses![cottage.id]!;
const bag = (log: number, stone = 1): Save => ({
  ...emptySave(), coins: 9, inventory: { log, stone, planks: 17, branches: 12 },
});

it('limite les douze recettes aux matières récoltées et aux coûts validés', () => {
  expect(harvestRules.axe.rewards[0].item).toBe('log');
  expect(harvestRules.pickaxe.rewards[0].item).toBe('stone');
  expect(recipes).toHaveLength(12);
  expect(Object.fromEntries(recipes.map(r => [r.furniture, r.cost]))).toEqual({
    stool: { log: 3 }, chair: { log: 4 }, nightstand: { log: 4 }, 'low-shelf': { log: 5 },
    table: { log: 6 }, bench: { log: 6 }, 'chest-closed': { log: 8 }, dresser: { log: 8 },
    bed: { log: 8 }, bookcase: { log: 10 }, wardrobe: { log: 12 }, 'mini-fountain': { stone: 12 },
  });
  for (const r of recipes) expect(furnishing.get(r.furniture)?.movable).toBe(true);
});

it('refuse les matériaux insuffisants, les trophées et les objets rares sans mutation', () => {
  const s = bag(2, 11);
  for (const id of ['stool', 'mini-fountain', 'gold-trophy', 'aquarium']) expect(craft(s, id, 0)).toBe(s);
  expect(s).toEqual(bag(2, 11));
});

it('compare chaque matériau sans confondre réserve et quantité demandée', () => {
  expect(requirements({ furniture: 'bench', cost: { log: 4, stone: 2 } }, bag(7).inventory)).toEqual([
    { item: 'log', required: 4, owned: 7, missing: 0 },
    { item: 'stone', required: 2, owned: 1, missing: 1 },
  ]);
});

it('débite les pierres du sac et conserve les pièces et le bois', () => {
  const s = bag(8, 12);
  const next = craft(s, 'mini-fountain', 0);
  expect(next.inventory).toEqual({ log: 8, planks: 17, branches: 12 });
  expect(next.coins).toBe(9);
  expect(home(next).pieces.at(-1)).toEqual({ id: 'mini-fountain', copy: 1 });
  expect(s.inventory.stone).toBe(12);
});

it('refuse la répétition d’une transaction et conserve les exemplaires après rechargement', () => {
  const original = enterHouse(bag(10));
  const first = craft(original, 'chair', 0);
  expect(craft(first, 'chair', 0)).toBe(first);
  const second = craft(first, 'chair', revision(first));
  const placed = decorate(second, { id: 'chair', copy: 2, at: { x: 320, y: 240 }, color: 'Rose' }, room.door, 2);
  const restored = parseSave(JSON.parse(JSON.stringify(placed)));
  expect(restored.inventory.log).toBe(2);
  expect(home(restored).pieces.filter(p => p.id === 'chair')).toEqual([
    { id: 'chair' }, { id: 'chair', copy: 2, at: { x: 320, y: 240 }, color: 'Rose' }, { id: 'chair', copy: 3 },
  ]);
  expect(() => parseSave({ ...restored, houses: { [cottage.id]: { ...home(restored),
    pieces: [...home(restored).pieces, { id: 'chair', copy: 1 }] } } })).toThrow();
});

it('les coffres supplémentaires ont chacun un accès et partagent le même rangement', () => {
  const old = transfer(enterHouse(bag(9)), 'log', true, 1, 0);
  const made = craft(old, chestId, 1);
  const placed = decorate(made, { id: chestId, copy: 2, at: { x: 128, y: 256 } }, room.door, 2);
  expect(chestAccess(home(placed).pieces)).toMatchObject([{ x: 400, y: 168 }, { x: 128, y: 280 }]);
  expect(placed.inventory.log).toBeUndefined();
  expect(home(placed).storage.log).toBe(1);
  expect(transfer(placed, 'log', false, 1, 3).inventory.log).toBe(1);
});
