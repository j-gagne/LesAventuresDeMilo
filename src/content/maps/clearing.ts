import type { Obstacle, World } from '../../domain/geometry';
import { tileSize } from './erables';
import { trailFrame } from './erables-terrain';
import type { Placement } from './erables-village';

export const undergrowth = { key: 'region.sous-bois', path: 'assets/sous-bois.png', cell: 128, anchor: [64, 120] } as const;
const columns = 64, rows = 44;
const obstacles: Obstacle[] = [];
const objects: (Placement & { frame?: number })[] = [];

function grove(key: string, anchorX: number, anchorY: number, width: number, height: number, points: [number, number][]) {
  for (const [x, y] of points) {
    objects.push({ key, x, y, anchorX, anchorY, depth: y });
    obstacles.push({ id: key + '-' + x + '-' + y, x: x - width / 2, y: y - height, width, height });
  }
}

// Clairière technique. Les troncs, et non les frondaisons, bloquent Milo.
grove('ext.maple.green', 218, 363, 66, 38, [
  [170, 366], [578, 500], [910, 330], [1430, 516], [1834, 380],
  [292, 1136], [624, 1270], [1344, 1200], [1830, 1352],
]);
grove('ext.spruce.adult', 122, 333, 44, 30, [
  [34, 490], [370, 408], [734, 426], [1312, 300], [1634, 446], [2010, 566],
  [92, 996], [476, 1064], [798, 1160], [1170, 1296], [1550, 1088], [1980, 1192],
]);
grove('ext.rocks.mossy', 79, 92, 114, 44, [
  [290, 530], [758, 580], [1290, 490], [1680, 940], [1024, 848], [564, 936], [376, 1260],
]);

function path(x: number, y: number) {
  const lane = x < 21 ? 18 + Math.floor(x / 5) : x > 44 ? 22 - Math.floor((x - 44) / 4) : 22;
  return Math.abs(y - lane) <= 1 || (y <= 22 && Math.abs(x - 34 - Math.round(3 * Math.cos(y / 6))) <= 1);
}
export function clearingFrame(x: number, y: number) {
  return trailFrame(x, y, path, Math.imul(x * 379 ^ y * 113, 2654435761) >>> 16);
}

// Petits bouquets irréguliers hors du sentier, répartis sans hasard à chaque visite.
const clusters = [
  [106, 370], [420, 248], [672, 488], [1166, 524], [1280, 334], [1576, 508], [1870, 424],
  [118, 786], [400, 850], [662, 988], [836, 854], [1200, 890], [1440, 918], [1850, 800],
  [144, 1260], [556, 1188], [930, 1326], [1216, 1098], [1500, 1268], [1880, 1140],
] as const;
clusters.forEach(([cx, cy], i) => {
  const [anchorX, anchorY] = undergrowth.anchor;
  for (const [j, dx] of [-78, 12, 88].entries()) {
    const x = cx + dx, y = cy + (i * 47 + j * 29) % 76;
    const frame = (i * 5 + j * 9) % 24;
    objects.push({ key: undergrowth.key, frame, x, y, anchorX, anchorY, depth: y });
  }
});

export const clearingObjects = objects;
export const clearingWorld: World = {
  id: 'test-clearing', width: columns * tileSize, height: rows * tileSize,
  spawn: { x: 1024, y: 704 }, obstacles,
};
