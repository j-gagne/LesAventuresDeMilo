import { erablesChests } from '../erables-chests';
import goldOpen from '../../../art/incoming/coffres/manifest.json';
import kit from '../../../art/incoming/erables-extension/manifest.json';
import type { Obstacle, World } from '../../domain/geometry';
import { tileSize } from './erables';
import { bridge, columns, riverObstacles, rows, villageFrame } from './erables-terrain';

export const extensionImages = kit.assets.map(({ id, file }) => ['ext.' + id, 'extension/' + file] as const);
export const chestArt = {
  ordinary: ['ext.chest.closed', 'ext.chest.open'],
  gold: ['ext.chest.gold', goldOpen.id],
} as const;
export const chestImage = [goldOpen.id, 'objects/chest.gold.open.png'] as const;
const anchors = new Map(kit.assets.map(a => [a.id, a.anchorPx]));
anchors.set(goldOpen.id, goldOpen.anchorPx);
export function chestAnchor(key: string) {
  const [x, y] = anchors.get(key.replace(/^ext\./, ''))!;
  return { x: x!, y: y! };
}
anchors.set('maple.autumn', [182, 357]);
anchors.set('cottage.green', [145, 294]);

export interface Placement {
  key: string;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  depth: number;
}

const objects: Placement[] = [];
const obstacles: Obstacle[] = riverObstacles();
function place(name: string, x: number, y: number, width = 0, height = 0, depth = y): void {
  const anchor = anchors.get(name);
  if (!anchor) throw new Error('Ancrage absent : ' + name);
  const key = name === 'maple.autumn' || name === 'cottage.green' ? name : 'ext.' + name;
  objects.push({ key, x, y, anchorX: anchor[0]!, anchorY: anchor[1]!, depth });
  if (width) obstacles.push({ id: name + '-' + x + '-' + y, x: x - width / 2, y: y - height, width, height });
}

type Pair = readonly [number, number];
function scatter(name: string, width: number, height: number, points: readonly Pair[]): void {
  for (const [x, y] of points) place(name, x, y, width, height, width ? y : 1);
}

// Rue des artisans, place de la fontaine et promenade du sud.
place('bakery', 848, 1008, 300, 112);
place('carpenter', 1456, 1008, 340, 112);
place('general-store', 2064, 1008, 308, 112);
place('library', 3184, 1010, 410, 120);
place('town-hall', 2016, 1848, 420, 130);
place('cottage.green', 848, 1830, 234, 96);
place('fountain', 1552, 1360, 136, 66);
scatter('bench', 94, 26, [[1340, 1370], [1764, 1370], [1176, 1872], [3338, 1138], [2180, 2054]]);
scatter('lantern.post', 24, 16, [[650, 1190], [1070, 1190], [1212, 1156], [1902, 1172],
  [2260, 1190], [1272, 1496], [1836, 1496], [705, 1930], [1776, 1930], [2250, 1930],
  [2916, 1188], [3430, 1188], [2978, 1660]]);
scatter('sign.direction', 28, 18, [[570, 1364], [2434, 1196], [2898, 1370], [1414, 1914]]);
scatter('crate', 44, 30, [[1266, 1040], [1310, 1064], [2200, 1040], [3610, 1930]]);
for (const { id, x, y, kind } of erablesChests) {
  const width = kind === 'gold' ? 52 : 44;
  obstacles.push({ id, x: x - width / 2, y: y - 24, width, height: 24 });
}

// Potager accessible par l'ouest. La porte automatique du côté sud reste traversable pour la navigation.
for (let i = 0; i < 6; i++) {
  place(i === 3 ? 'gate.closed' : 'fence.horizontal', 3060 + i * 92, 2020, i === 3 ? 0 : 94, 14);
}
place('fence.corner', 3610, 2020, 94, 16);
for (let i = 0; i < 8; i++) place('fence.vertical', 3578, 1976 - i * 50, 24, 52);
scatter('apple-tree.ripe', 40, 25, [[3060, 1530], [3312, 1512], [3550, 1542], [3690, 1800]]);
place('apples.pair', 3070, 1560);
place('compost-bin', 3494, 1630, 68, 36);
place('planter.empty', 3480, 1740, 86, 32);
place('watering-can', 3060, 1920, 40, 22);
place('harvest-basket', 3460, 1924, 50, 23);
place('seeds.packet', 3400, 1930);
const crops = [
  ['carrot.young', 'carrot.ripe', 'tomato.young', 'tomato.ripe'],
  ['cucumber.young', 'cucumber.ripe', 'green-bean.young', 'green-bean.ripe'],
  ['broccoli.young', 'broccoli.ripe', 'strawberry.young', 'strawberry.ripe'],
  ['soil.patch', 'lettuce.ripe', 'pumpkin.ripe'],
];
crops.forEach((row, j) => row.forEach((crop, i) => place(crop, 3110 + i * 92, 1630 + j * 93)));

// Les éléments aquatiques restent sous les pieds. Le quai est un décor de rive.
place('bridge.wood', bridge.x, bridge.y + 52, 0, 0, 2);
place('dock.fishing', 2336, 2156, 0, 0, 2);
scatter('lilies', 0, 0, [[2524, 200], [2676, 723], [2620, 1092], [2680, 1490],
  [2520, 1810], [2420, 2224], [2648, 2354]]);
scatter('river.rocks', 0, 0, [[2486, 300], [2702, 624], [2586, 967], [2570, 1448],
  [2614, 1732], [2264, 2140], [2690, 2264]]);
scatter('reeds', 0, 0, [[2440, 224], [2740, 536], [2800, 874], [2548, 1142],
  [2732, 1428], [2448, 1750], [2654, 1844], [2244, 2090], [2726, 2274], [2448, 2394]]);

// Bosquets à la périphérie, clairières et espaces entre les quartiers.
scatter('maple.autumn', 60, 34, [[535, 1020], [1126, 1560], [343, 1850], [1830, 547],
  [2270, 720], [340, 2330], [1410, 2325], [3670, 956], [3070, 2490]]);
scatter('maple.green', 66, 38, [[290, 684], [1024, 540], [1160, 940], [251, 1590],
  [1284, 1812], [2078, 2496], [3030, 492], [3614, 2448]]);
scatter('maple.young', 34, 20, [[658, 617], [1812, 987], [990, 1150], [2364, 1502],
  [752, 1460], [1676, 1690], [1170, 2160], [2908, 854], [3540, 1192], [3406, 2268]]);
scatter('spruce.adult', 44, 30, [[128, 418], [436, 497], [825, 401], [1438, 487],
  [2112, 460], [2422, 971], [188, 1068], [131, 2055], [650, 2402], [1886, 2260],
  [2340, 1896], [3346, 454], [3710, 510], [3724, 1426], [2840, 2334]]);
scatter('bush.low', 72, 24, [[540, 1110], [1150, 1000], [1682, 1048], [1936, 1440],
  [2320, 1850], [1092, 1756], [580, 2116], [3032, 1044], [3540, 1370], [3506, 593]]);
scatter('bush.berries', 80, 30, [[228, 780], [632, 938], [1040, 1850], [1814, 1036],
  [2240, 1470], [1328, 2100], [3024, 635], [3660, 1142], [3280, 2256]]);
scatter('rocks.mossy', 114, 44, [[316, 1430], [1258, 450], [2272, 880], [1750, 2155],
  [2980, 2168], [3640, 700]]);
scatter('rocks.small', 64, 26, [[282, 1190], [990, 647], [1752, 1570], [780, 2180],
  [2380, 1580], [3060, 1392], [3570, 2380]]);

scatter('flowers.purple', 0, 0, [[1232, 1190], [1862, 1192], [1882, 1412], [1044, 1840], [2996, 1042], [3404, 1044]]);
scatter('flowers.white', 0, 0, [[1210, 1170], [1876, 1152], [1904, 1440], [1716, 1530], [672, 1820], [995, 1825], [2954, 1058]]);

// Petits détails déterministes, seulement sur les tuiles d'herbe.
const accents = ['flowers.white', 'flowers.purple', 'grass.tuft.01', 'flowers.yellow',
  'leaves.mixed', 'grass.tuft.02', 'stones.small', 'leaves.orange'];
let seed = 947;
function random(limit: number): number {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor(seed / 4294967296 * limit);
}
for (let y = 1; y < rows - 2; y += 4) for (let x = 1; x < columns - 2; x += 4) {
  const tx = x + random(3), ty = y + random(3);
  const frame = villageFrame(tx, ty);
  if (frame < 3 || frame > 6 || (tx >= 94 && tx <= 112 && ty >= 48 && ty <= 63)) continue;
  const key = accents[random(accents.length)]!;
  if (anchors.has(key)) place(key, tx * tileSize + 16, ty * tileSize + 30, 0, 0, 1);
  else objects.push({ key, x: tx * tileSize, y: ty * tileSize, anchorX: 0, anchorY: 0, depth: 1 });
}

export const villageObjects: readonly Placement[] = objects;
export const villageWorld: World = {
  id: 'erables-village', width: columns * tileSize, height: rows * tileSize,
  spawn: { x: 1672, y: bridge.y }, obstacles,
};
