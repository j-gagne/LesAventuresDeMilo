import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { erablesWorld as world, terrainFrame, tileSize } from '../../src/content/maps/erables';
import { settings } from '../../src/content/prototype-settings';
import { canTravel, isFree } from '../../src/domain/collisions';
import { Movement } from '../../src/domain/movement';
import { Navigation } from '../../src/domain/navigation';

const kit = 'art/incoming/erables/';
const manifest = JSON.parse(readFileSync(kit + 'manifest.json', 'utf8')) as {
  exampleMap: { terrain: string[][] };
  atlas: { file: string; order: string[] };
  objects: { file: string; width: number; height: number }[];
  decor: { file: string }[];
};

it('conserve les PNG originaux et les dimensions du kit', () => {
  const images = [
    { file: manifest.atlas.file, width: 224, height: 96 },
    ...manifest.objects,
    ...manifest.decor.map(({ file }) => ({ file, width: tileSize, height: tileSize })),
  ];
  expect(images).toHaveLength(11);
  for (const { file, width, height } of images) {
    const png = readFileSync('public/assets/erables/' + file);
    expect(png.equals(readFileSync(kit + file))).toBe(true);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height]);
  }
});

it('reproduit les transitions de la carte témoin et varie les deux sols', () => {
  const frames = new Set<number>();
  for (const [y, row] of manifest.exampleMap.terrain.entries()) {
    for (const [x, expected] of row.entries()) {
      const frame = terrainFrame(x, y);
      frames.add(frame);
      const actual = manifest.atlas.order[frame]!.replace('.png', '');
      expect(actual.replace(/^(grass|dirt)\.\d+$/, '$1')).toBe(expected.replace(/^(grass|dirt)\.\d+$/, '$1'));
    }
  }
  for (let frame = 0; frame < 7; frame++) expect(frames.has(frame)).toBe(true);
});

it('permet de contourner chaque emprise et de marcher derrière le décor', () => {
  const foot = settings.footprint;
  const navigation = new Navigation(world, foot, settings.navigation.cellSize);
  expect(isFree(world.spawn, world, foot)).toBe(true);
  for (const obstacle of world.obstacles) {
    const x = obstacle.x + obstacle.width / 2;
    const front = { x, y: obstacle.y + obstacle.height + 20 };
    const behind = { x, y: obstacle.y - 20 };
    expect(canTravel(front, behind, world, foot)).toBe(false);
    const route = navigation.findPath(front, behind, settings.navigation.fallbackRadius);
    expect(route.status).toBe('found');
    expect(route.path.at(-1)).toEqual(behind);
    for (let i = 1; i < route.path.length; i++) {
      expect(canTravel(route.path[i - 1]!, route.path[i]!, world, foot)).toBe(true);
    }
  }
});

it('distingue une interruption du trajet derrière le tronc d’une collision', () => {
  const target = { x: 725, y: 556 };
  const navigation = new Navigation(world, settings.footprint, settings.navigation.cellSize);
  const route = navigation.findPath(world.spawn, target, settings.navigation.fallbackRadius);
  expect(route.path).toEqual([world.spawn, target]);

  const stepMs = settings.movement.stepSeconds * 1000;
  const replay = () => {
    const movement = new Movement(world, settings.footprint, settings.movement);
    movement.follow(route);
    // Position relevée dans la trace WebKit après 84 pas de simulation.
    for (let i = 0; i < 84; i++) movement.advance(stepMs);
    expect(movement.position.x).toBeCloseTo(745.855, 3);
    expect(movement.position.y).toBeCloseTo(562.537, 3);
    expect(movement.mode).toBe('auto');
    return movement;
  };

  const normal = replay();
  for (let i = 0; i < 8; i++) normal.advance(stepMs);
  expect(normal.position).toEqual(target);
  expect(normal.mode).toBe('idle');

  const interrupted = replay();
  const before = { ...interrupted.position };
  interrupted.advance(350);
  interrupted.advance(stepMs);
  expect(interrupted.position).toEqual(before);
  expect(interrupted.mode).toBe('idle');
});
