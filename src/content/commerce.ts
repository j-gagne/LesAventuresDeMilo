import type { Item } from './catalog';

type Resource = Extract<Item, { category: 'materials' | 'food' }>['id'];
export type Good = ({ kind: 'resource'; id: Resource } | { kind: 'decor'; id: string }) & {
  name: string;
  plural: string;
  buy: number;
  sell: number;
};

function resource(id: Resource, name: string, buy: number, sell: number, plural = name + 's'): Good {
  return { kind: 'resource', id, name, plural, buy, sell };
}

function decor(id: string, name: string, buy: number, plural = name + 's'): Good {
  return { kind: 'decor', id, name, plural, buy, sell: Math.floor(buy / 2) };
}

export const mathi: readonly Good[] = [
  resource('branches', 'Branche', 3, 1),
  resource('maple-leaves', 'Feuille d’érable', 3, 1, 'Feuilles d’érable'),
  resource('log', 'Bûche', 5, 2),
  resource('stone', 'Pierre', 6, 3),
  resource('apple', 'Pomme', 5, 2),
  resource('pear', 'Poire', 5, 2),
  resource('strawberry', 'Fraise', 6, 3),
  resource('blueberry', 'Bleuet', 6, 3),
  resource('carrot', 'Carotte', 6, 3),
  resource('tomato', 'Tomate', 6, 3),
  resource('cucumber', 'Concombre', 6, 3),
  resource('green-bean', 'Haricot', 6, 3),
  resource('broccoli', 'Brocoli', 6, 3),
  resource('iron-ore', 'Minerai de fer', 12, 6, 'Minerais de fer'),
  decor('succulent', 'Plante succulente', 15, 'Plantes succulentes'),
  decor('bouquet', 'Bouquet de fleurs', 15, 'Bouquets de fleurs'),
  decor('plant', 'Plante en pot', 20, 'Plantes en pot'),
  decor('books', 'Lot de livres décoratifs', 20, 'Lots de livres décoratifs'),
  decor('lantern', 'Lanterne', 25),
  decor('rug-leaf', 'Tapis à feuilles', 30, 'Tapis à feuilles'),
  decor('rug-red', 'Tapis rouge', 30),
  decor('rug-yellow', 'Tapis jaune', 30),
  decor('rug-blue', 'Tapis bleu', 30),
  decor('table-lamp', 'Lampe de table', 35, 'Lampes de table'),
  decor('ivy', 'Plante suspendue', 35, 'Plantes suspendues'),
  decor('painting', 'Tableau', 40, 'Tableaux'),
  decor('clock', 'Horloge', 40),
  decor('floor-lamp', 'Lampadaire', 45),
];
