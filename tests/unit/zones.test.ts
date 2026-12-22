import { expect, it } from 'vitest';
import { clearingFrame, clearingObjects, clearingWorld, undergrowth } from '../../src/content/maps/clearing';
import { villageWorld } from '../../src/content/maps/erables-village';
import { settings } from '../../src/content/prototype-settings';
import { canTravel, isFree } from '../../src/domain/collisions';
import { Navigation } from '../../src/domain/navigation';
import { resumeZone } from '../../src/domain/zonePosition';

it('borne le point de reprise et réserve la clairière au mode technique', () => {
  const villageReturn = { x: 1672, y: 1320 };
  const saved = { zone: clearingWorld.id, point: { x: 1200, y: 704 }, facing: 'west', villageReturn };
  expect(resumeZone(saved, true)).toEqual(saved);
  expect(resumeZone(saved, false)).toMatchObject({ zone: villageWorld.id, point: villageReturn });
  for (const raw of [undefined, {}, { zone: 'inconnue', point: villageReturn }]) {
    expect(resumeZone(raw, true)).toMatchObject({ zone: villageWorld.id, point: villageWorld.spawn });
  }
  for (const point of [{ x: 1024, y: 825 }, { x: NaN, y: 704 }, { x: 2048, y: 704 }]) {
    expect(resumeZone({ ...saved, point }, true).point).toEqual(clearingWorld.spawn);
  }
  expect(resumeZone({ ...saved, villageReturn: { x: 1552, y: 1350 } }, false).point).toEqual(villageWorld.spawn);
});

it('la route contourne le rocher et la profondeur suit la base du décor', () => {
  const { spawn } = clearingWorld;
  const target = { x: 1024, y: 940 };
  const foot = settings.footprint;
  expect(isFree(spawn, clearingWorld, foot)).toBe(true);
  expect(canTravel(spawn, target, clearingWorld, foot)).toBe(false);
  const nav = new Navigation(clearingWorld, foot, settings.navigation.cellSize);
  const route = nav.findPath(spawn, target, settings.navigation.fallbackRadius);
  expect(route.status).toBe('found');
  expect(route.path.length).toBeGreaterThan(2);
  route.path.slice(1).forEach((p, i) => expect(canTravel(route.path[i]!, p, clearingWorld, foot)).toBe(true));
  const rock = clearingObjects.find(o => o.x === 1024 && o.y === 848)!;
  expect(rock.depth).toBeGreaterThan(spawn.y);
  expect(rock.depth).toBeLessThan(target.y);
});

it('respecte les cellules et ancrages du kit ainsi que les 21 tuiles du terrain commun', () => {
  const plants = clearingObjects.filter(o => o.key === undergrowth.key);
  expect(new Set(plants.map(p => p.frame))).toEqual(new Set(Array.from({ length: 24 }, (_, i) => i)));
  expect(plants.every(p => p.anchorX === 64 && p.anchorY === 120 && p.depth === p.y)).toBe(true);
  expect(plants.every(({ x, y }) => {
    const tile = clearingFrame(Math.floor(x / 32), Math.floor(y / 32));
    return tile >= 3 && tile <= 6;
  })).toBe(true);
  const frames = new Set<number>();
  for (let y = 0; y < clearingWorld.height / 32; y++) {
    for (let x = 0; x < clearingWorld.width / 32; x++) frames.add(clearingFrame(x, y));
  }
  expect([...frames].every(frame => Number.isInteger(frame) && frame >= 0 && frame < 21)).toBe(true);
});
