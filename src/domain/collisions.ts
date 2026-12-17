import { clamp } from './geometry';
import type { Footprint, Point, Rect, World } from './geometry';

const EPS = 1e-7;
interface Hit { time: number; x: boolean; y: boolean }
const expanded = (rect: Rect, foot: Footprint): Rect => ({
  x: rect.x - foot.halfWidth, y: rect.y - foot.halfHeight,
  width: rect.width + foot.halfWidth * 2, height: rect.height + foot.halfHeight * 2,
});

/** Un seul rectangle mobile, obstacles statiques sans rotation. Aucun moteur physique. */
export function isFree(point: Point, world: World, foot: Footprint): boolean {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
  if (point.x < foot.halfWidth || point.y < foot.halfHeight || point.x > world.width - foot.halfWidth || point.y > world.height - foot.halfHeight) return false;
  return world.obstacles.every((obstacle) => {
    const box = expanded(obstacle, foot);
    return point.x <= box.x + EPS || point.x >= box.x + box.width - EPS || point.y <= box.y + EPS || point.y >= box.y + box.height - EPS;
  });
}

function sweep(point: Point, delta: Point, box: Rect): Hit | null {
  let entry = -Infinity;
  let exit = Infinity;
  const entries = { x: -Infinity, y: -Infinity };
  for (const axis of ['x', 'y'] as const) {
    const minimum = box[axis];
    const maximum = minimum + (axis === 'x' ? box.width : box.height);
    if (Math.abs(delta[axis]) < EPS) {
      if (point[axis] <= minimum + EPS || point[axis] >= maximum - EPS) return null;
    } else {
      const first = (minimum - point[axis]) / delta[axis];
      const second = (maximum - point[axis]) / delta[axis];
      entries[axis] = Math.min(first, second);
      entry = Math.max(entry, entries[axis]);
      exit = Math.min(exit, Math.max(first, second));
    }
  }
  if (entry > 1 || entry < -EPS || exit <= EPS || entry >= exit - EPS) return null;
  return { time: Math.max(0, entry), x: Math.abs(entries.x - entry) < EPS, y: Math.abs(entries.y - entry) < EPS };
}

/** Vérifie le balayage de toute l'empreinte, y compris entre deux points éloignés. */
export function canTravel(from: Point, to: Point, world: World, foot: Footprint): boolean {
  if (!isFree(from, world, foot) || !isFree(to, world, foot)) return false;
  const delta = { x: to.x - from.x, y: to.y - from.y };
  return world.obstacles.every((obstacle) => sweep(from, delta, expanded(obstacle, foot)) === null);
}

export function moveAndSlide(from: Point, delta: Point, world: World, foot: Footprint): Point {
  if (!isFree(from, world, foot) || !Number.isFinite(delta.x) || !Number.isFinite(delta.y)) return from;
  let point = { ...from };
  let remaining = {
    x: clamp(from.x + delta.x, foot.halfWidth, world.width - foot.halfWidth) - from.x,
    y: clamp(from.y + delta.y, foot.halfHeight, world.height - foot.halfHeight) - from.y,
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    let hit: Hit | null = null;
    for (const obstacle of world.obstacles) {
      const candidate = sweep(point, remaining, expanded(obstacle, foot));
      if (candidate && (!hit || candidate.time < hit.time - EPS)) hit = candidate;
      else if (candidate && hit && Math.abs(candidate.time - hit.time) < EPS) {
        hit.x ||= candidate.x;
        hit.y ||= candidate.y;
      }
    }
    if (!hit) { point = { x: point.x + remaining.x, y: point.y + remaining.y }; break; }
    const fraction = Math.max(0, hit.time - EPS);
    point = { x: point.x + remaining.x * fraction, y: point.y + remaining.y * fraction };
    remaining = { x: hit.x ? 0 : remaining.x * (1 - fraction), y: hit.y ? 0 : remaining.y * (1 - fraction) };
    if (Math.hypot(remaining.x, remaining.y) < EPS) break;
  }
  return isFree(point, world, foot) ? point : from;
}
