import type { Obstacle } from '../../domain/geometry';
import { tileSize } from './erables';

export const columns = 120;
export const rows = 80;
export const bridge = { x: 2640, y: 1264, halfLane: 16 };

// Coordonnées des sommets inclusifs. La rive s'élargit au sud pour le quai.
function banks(row: number): [number, number] {
  const bend = row < 12 ? -3 : row < 15 ? row - 15 : row < 24 ? 0 :
    row < 26 ? row - 24 : row < 31 ? 2 : row < 33 ? 33 - row :
    row < 49 ? 0 : row < 52 ? 49 - row : row < 59 ? -3 : row < 62 ? row - 62 : 0;
  const inlet = row >= 66 && row <= 74;
  return [inlet ? 70 : 80 + bend, 85 + bend];
}

function wet(x: number, y: number): boolean {
  const [left, right] = banks(y);
  return x >= left && x <= right;
}

const paths = [
  [53, 4, 56, 39], [3, 38, 14, 41], [108, 38, 113, 41], [47, 63, 50, 77],
  [14, 38, 78, 41], [87, 38, 108, 41], // rue principale et pont
  [40, 34, 57, 46], [47, 46, 50, 63], // place et promenade
  [25, 31, 28, 38], [44, 31, 46, 34], [63, 31, 66, 38],
  [98, 31, 101, 38], [90, 41, 92, 64], [92, 54, 95, 56],
  [14, 41, 16, 63], [14, 61, 73, 63], [25, 56, 28, 61], [62, 57, 64, 61],
] as const;

function dirt(x: number, y: number): boolean {
  return paths.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b);
}

function mask(x: number, y: number, test: (x: number, y: number) => boolean): number {
  return +test(x, y) + 2 * +test(x + 1, y) + 4 * +test(x + 1, y + 1) + 8 * +test(x, y + 1);
}

export const waterFrames = ['water.00', 'water.01',
  ...Array.from({ length: 14 }, (_, i) => 'water-edge.' + String(i + 1).padStart(2, '0'))];

export function villageFrame(x: number, y: number): number {
  const variant = Math.imul(Math.imul(x, 73856093) ^ Math.imul(y, 19349663), 2654435761) >>> 16;
  const water = mask(x, y, wet);
  if (water) return water === 15 ? 21 + variant % 2 : 22 + water;
  return trailFrame(x, y, dirt, variant);
}

export function trailFrame(x: number, y: number, path: (x: number, y: number) => boolean, variant: number) {
  const road = mask(x, y, path);
  if (road === 0) return 3 + variant % 4;
  return road === 15 ? variant % 3 : 6 + road;
}

// Bloquer aussi les tuiles mixtes. Fusionner les bandes identiques pour limiter
// le nombre de rectangles utilisés par le déplacement et la navigation.
export function riverObstacles(): Obstacle[] {
  const bands: Obstacle[] = [];
  for (let row = 0; row < rows; row++) {
    const [left, right] = banks(row);
    const [nextLeft, nextRight] = banks(row + 1);
    const x = (Math.min(left, nextLeft) - 1) * tileSize;
    const width = (Math.max(right, nextRight) + 1) * tileSize - x;
    const y = row * tileSize;
    if (y >= bridge.y - bridge.halfLane && y + tileSize <= bridge.y + bridge.halfLane) continue;
    const last = bands.at(-1);
    if (last && last.x === x && last.width === width && last.y + last.height === y) {
      bands[bands.length - 1] = { ...last, height: last.height + tileSize };
    } else bands.push({ id: 'bank-' + row, x, y, width, height: tileSize });
  }
  return bands;
}
