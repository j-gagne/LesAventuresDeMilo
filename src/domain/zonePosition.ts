import { clearingWorld } from '../content/maps/clearing';
import { villageWorld } from '../content/maps/erables-village';
import { settings } from '../content/prototype-settings';
import { isFree } from './collisions';
import type { Point, World } from './geometry';
import type { Facing } from './movement';

export interface ZonePosition {
  zone: string;
  point: Point;
  facing: Facing;
  villageReturn: Point;
}

function safe(point: Point | undefined, world: World): Point {
  return point && isFree(point, world, settings.footprint) ? { x: point.x, y: point.y } : world.spawn;
}

// Aucun identifiant lu dans le stockage ne sert de chemin de fichier ou de clé de scène.
export function resumeZone(raw: unknown, debug: boolean): ZonePosition {
  const data = raw as Partial<ZonePosition> | null;
  const clearing = data?.zone === clearingWorld.id;
  const villageReturn = safe(clearing ? data.villageReturn : data?.zone === villageWorld.id ? data.point : undefined, villageWorld);
  const facing = data?.facing;
  return {
    zone: clearing && debug ? clearingWorld.id : villageWorld.id,
    point: clearing && debug ? safe(data.point, clearingWorld) : villageReturn,
    facing: facing === 'north' || facing === 'west' || facing === 'east' ? facing : 'south',
    villageReturn,
  };
}
