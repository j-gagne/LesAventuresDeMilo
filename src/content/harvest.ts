import type { Reward } from '../domain/inventory';
import type { Placement } from './maps/erables-village';

export const tools = {
  axe: { from: 'za', name: 'Za', label: 'Couper', gift: 'Je t’offre une hache pour couper les érables !' },
  pickaxe: { from: 'jo', name: 'Jo', label: 'Casser', gift: 'Voici ta pioche pour trouver des pierres et du fer !' },
  'watering-can': { from: 'flo', name: 'Flo', label: 'Arroser', gift: 'Cet arrosoir est pour toi. Arrose les pousses du potager !' },
};
export type Tool = keyof typeof tools;
export const toolIds = Object.keys(tools) as Tool[];

export const harvestRules = {
  hand: { blows: 1, delay: 60_000 },
  axe: { blows: 3, delay: 90_000, rewards: [{ item: 'log', quantity: 2 }, { item: 'branches', quantity: 1 }] },
  pickaxe: { blows: 3, delay: 60_000, rewards: [{ item: 'stone', quantity: 2 }] },
  iron: [{ item: 'iron-ore', quantity: 1 }],
  'watering-can': { blows: 1, delay: 30_000, quantity: 1 },
} as const;

export interface Resource extends Placement {
  id: string;
  base: string;
  tool: Tool | 'hand';
  rewards: readonly Reward[];
  mandatory?: boolean;
  iron?: boolean;
  ripe?: boolean;
}

const crops = ['carrot', 'tomato', 'green-bean', 'cucumber', 'strawberry', 'broccoli', 'lettuce', 'pumpkin'] as const;
const ironSites = new Set(['1258.450', '1750.2155', '2980.2168']);

export function resourceAt(place: Placement): Resource | undefined {
  const base = place.key.replace(/^ext\./, '');
  const site = place.x + '.' + place.y;
  const data = { ...place, base, id: 'erables.' + base.split('.')[0] + '.' + site };
  if (['maple.green', 'maple.autumn', 'maple.young'].includes(base)) {
    return { ...data, tool: 'axe', rewards: harvestRules.axe.rewards };
  }
  if (base === 'rocks.mossy' || base === 'rocks.small') {
    const iron = ironSites.has(site);
    return { ...data, tool: 'pickaxe', iron, rewards: iron ? harvestRules.iron : harvestRules.pickaxe.rewards };
  }
  const crop = crops.find(id => base === id + '.young' || base === id + '.ripe');
  if (crop) return { ...data, base: crop, tool: 'watering-can', ripe: base.endsWith('.ripe'),
    rewards: [{ item: crop, quantity: harvestRules['watering-can'].quantity }] };
}
