import { mayResume } from './passages';
import type { Save } from './inventory';
import { sanctuaryWorld } from '../content/maps/sanctuary';
import { ruinWorld } from '../content/maps/ruins';
import { meadowWorld } from '../content/maps/meadow';
import { bankWorld } from '../content/maps/banks';
import { forestWorld } from '../content/maps/forest';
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
export function resumeZone(raw: unknown, debug: boolean, save?: Save): ZonePosition {
  const data = raw as Partial<ZonePosition> | null;
  const outside = [clearingWorld, forestWorld, bankWorld, meadowWorld, ruinWorld, sanctuaryWorld].find(world => world.id === data?.zone);
  const villageReturn = safe(outside ? data?.villageReturn : data?.zone === villageWorld.id ? data.point : undefined, villageWorld);
  const allowed = outside && (debug || (save && mayResume(outside.id,save)));
  const facing = data?.facing;
  return {
    zone: outside && allowed ? outside.id : villageWorld.id,
    point: outside && allowed ? safe(data?.point, outside) : villageReturn,
    facing: facing === 'north' || facing === 'west' || facing === 'east' ? facing : 'south',
    villageReturn,
  };
}
