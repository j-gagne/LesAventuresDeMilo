import { villageWorld } from '../content/maps/erables-village';
import { forestWorld } from '../content/maps/forest';
import { bankWorld } from '../content/maps/banks';
import { meadowWorld } from '../content/maps/meadow';
import { ruinWorld } from '../content/maps/ruins';
import { sanctuaryWorld } from '../content/maps/sanctuary';
import { tileSize } from '../content/maps/erables';
import type { Point, World } from './geometry';
import type { Facing } from './movement';
import type { Save } from './inventory';
import { journey, unlocked } from './journey';

export const zoneNames: Record<string,string> = {
  [villageWorld.id]: 'Village des Érables',
  [forestWorld.id]: 'Forêt des Érables',
  [bankWorld.id]: 'Berges de la rivière',
  [meadowWorld.id]: 'Prairie sauvage',
  [ruinWorld.id]: 'Ruines oubliées',
  [sanctuaryWorld.id]: 'Sanctuaire secret',
};

function end(world: World, x: number, y: number, direction: Facing, ax: number, ay: number) {
  return { zone: world.id, x: x*tileSize, y: y*tileSize, direction, entry: {x:ax*tileSize,y:ay*tileSize} };
}

// Un seul verrou par aller. Le retour vers la zone parente reste toujours possible.
function link(from: ReturnType<typeof end>, to: ReturnType<typeof end>, condition: 'tools' | 'adventure') {
  return { from, to, condition };
}
export const connections = [
  link(end(villageWorld,54.5,6,'north',54.5,9), end(forestWorld,52,97,'south',52,94), 'tools'),
  link(end(villageWorld,5,39.5,'west',8,39.5), end(bankWorld,92,52,'east',89,52), 'tools'),
  link(end(villageWorld,49,75,'south',49,72), end(meadowWorld,133,6,'north',132,10), 'tools'),
  link(end(villageWorld,111,39.5,'east',108,39.5), end(ruinWorld,4,48,'west',7,48), 'tools'),
  link(end(forestWorld,132,49,'north',130,52), end(sanctuaryWorld,7,45,'south',9,42), 'adventure'),
];

function accessible(c: typeof connections[number], save: Save) {
  if (c.condition === 'adventure') return unlocked(journey(save),'area',c.to.zone);
  return (['axe','pickaxe','watering-can'] as const).every(id => (save.inventory[id] ?? 0) > 0);
}

export function mayResume(zone: string, save: Save) {
  return connections.some(c => c.to.zone===zone && accessible(c, save));
}

export function passages(zone: string, save: Save, preview: boolean) {
  const result: Passage[] = [];
  for (const c of connections) {
    if (c.to.zone===zone) result.push(passage(c.to,c.from));
    else if (c.from.zone===zone && (preview || accessible(c, save))) result.push(passage(c.from,c.to));
  }
  return result;
}

function passage(from: ReturnType<typeof end>, to: ReturnType<typeof end>) {
  return {
    id:'passage.'+to.zone, name:zoneNames[to.zone]!, x:from.x, y:from.y,
    labelY:from.y+(from.direction==='south' ? 50 : -96),
    target:to.zone, entry:to.entry, retreat:from.entry, direction:from.direction,
  };
}
export type Passage = ReturnType<typeof passage>;

export function signAt(exits: Passage[], point: Point) {
  return exits.find(p => Math.hypot(p.x-point.x,p.y-point.y)<=36 ||
    (Math.abs(p.x-point.x)<=94 && Math.abs(p.labelY-point.y)<=23));
}
