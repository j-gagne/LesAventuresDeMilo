import type { Item } from './catalog';

export type Food = Extract<Item, { category: 'food' }>['id'];
function effect(capacity: string, value: number, minutes: number, label: string) {
  return { capacity, value, minutes, label };
}
export const foods = {
  apple: effect('speed', 20, 2, 'Vitesse'),
  pear: effect('speed', 25, 2, 'Vitesse'),
  strawberry: effect('fruit', 2, 2, 'Fruits'),
  blueberry: effect('radar', 300, 2, 'Coffres'),
  carrot: effect('night', 0, 3, 'Vision nocturne à venir'),
  tomato: effect('axe', 30, 3, 'Coupe'),
  cucumber: effect('watering-can', 30, 3, 'Arrosage'),
  'green-bean': effect('vegetable', 2, 2, 'Légumes'),
  broccoli: effect('pickaxe', 30, 3, 'Minage'),
  lettuce: effect('speed', 15, 4, 'Vitesse'),
  pumpkin: effect('wood', 2, 2, 'Bois'),
  potato: effect('stone', 2, 2, 'Pierre'),
  bread: effect('speed', 30, 4, 'Vitesse'),
  'bread-roll': effect('speed', 25, 3, 'Vitesse'),
  sandwich: effect('tools', 40, 5, 'Outils'),
  'apple-juice': effect('speed', 40, 3, 'Vitesse'),
} satisfies Record<Food, ReturnType<typeof effect>>;
export const foodIds = Object.keys(foods) as Food[];
export type Powers = Partial<Record<Food, number>>;
