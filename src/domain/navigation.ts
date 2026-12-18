import { canTravel, isFree } from './collisions';
import { distance } from './geometry';
import type { Footprint, Point, World } from './geometry';

export interface Route {
  readonly status: 'found' | 'adjusted' | 'unreachable';
  readonly requested: Point;
  readonly path: readonly Point[];
  readonly rawPath: readonly Point[];
  readonly expanded: number;
}

class Frontier {
  private readonly entries: { id: number; score: number }[] = [];
  push(id: number, score: number): void {
    const item = { id, score };
    let index = this.entries.length;
    this.entries.push(item);
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      const parent = this.entries[parentIndex];
      if (!parent || parent.score <= score) break;
      this.entries[index] = parent;
      index = parentIndex;
    }
    this.entries[index] = item;
  }
  pop(): number | undefined {
    const first = this.entries[0];
    const last = this.entries.pop();
    if (!first || !last) return undefined;
    if (this.entries.length > 0) {
      let index = 0;
      while (index * 2 + 1 < this.entries.length) {
        let childIndex = index * 2 + 1;
        const right = this.entries[childIndex + 1];
        if (right && right.score < (this.entries[childIndex]?.score ?? Infinity)) childIndex++;
        const child = this.entries[childIndex];
        if (!child || child.score >= last.score) break;
        this.entries[index] = child;
        index = childIndex;
      }
      this.entries[index] = last;
    }
    return first.id;
  }
}

export function simplifyPath(path: readonly Point[], world: World, foot: Footprint): Point[] {
  if (path.length < 2) return [...path];
  const result: Point[] = [path[0]!];
  let current = 0;
  while (current < path.length - 1) {
    let next = path.length - 1;
    while (next > current + 1 && !canTravel(path[current]!, path[next]!, world, foot)) next--;
    if (!canTravel(path[current]!, path[next]!, world, foot)) return [];
    result.push(path[next]!);
    current = next;
  }
  return result;
}

/** Carte statique normalisée : aucune dépendance à Phaser, aux sprites ou à Tiled. */
export class Navigation {
  private readonly points: Point[] = [];
  private readonly edges: number[][] = [];
  private readonly components: number[] = [];
  private readonly columns: number;

  constructor(readonly world: World, readonly foot: Footprint, readonly cellSize: number) {
    if (!(cellSize > 0) || !Number.isFinite(cellSize)) throw new Error('Taille de navigation invalide');
    this.columns = Math.ceil(world.width / cellSize);
    const rows = Math.ceil(world.height / cellSize);
    if (this.columns * rows > 20000) throw new Error('Carte technique trop grande pour cette grille');
    for (let y = 0; y < rows; y++) for (let x = 0; x < this.columns; x++) {
      this.points.push({ x: (x + 0.5) * cellSize, y: (y + 0.5) * cellSize });
      this.edges.push([]);
      this.components.push(-1);
    }
    const free = this.points.map((point) => isFree(point, world, foot));
    for (let id = 0; id < this.points.length; id++) {
      if (!free[id]) continue;
      // Les 8 voisins se trouvent à une cellule au plus sur chaque axe.
      // Ne rejeter que les obstacles hors du balayage maximal des pieds.
      const center = this.points[id]!;
      const dxMax = cellSize + foot.halfWidth;
      const dyMax = cellSize + foot.halfHeight;
      const nearby = world.obstacles.filter(o =>
        o.x <= center.x + dxMax && o.x + o.width >= center.x - dxMax &&
        o.y <= center.y + dyMax && o.y + o.height >= center.y - dyMax);
      const local = { ...world, obstacles: nearby };
      const x = id % this.columns;
      const y = Math.floor(id / this.columns);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || x + dx >= this.columns || y + dy < 0 || y + dy >= rows) continue;
        const next = id + dy * this.columns + dx;
        if (!free[next] || (dx && dy && (!free[id + dx] || !free[id + dy * this.columns]))) continue;
        if (canTravel(center, this.points[next]!, local, foot)) this.edges[id]!.push(next);
      }
    }
    // Composantes calculées une fois : pas de recherche répétée vers une zone isolée.
    for (let id = 0; id < this.points.length; id++) {
      if (!free[id] || this.components[id] !== -1) continue;
      const queue = [id];
      this.components[id] = id;
      for (let i = 0; i < queue.length; i++) for (const next of this.edges[queue[i]!]!) {
        if (this.components[next] !== -1) continue;
        this.components[next] = id;
        queue.push(next);
      }
    }
  }

  private connectors(point: Point): number[] {
    const result: number[] = [];
    const x = Math.floor(point.x / this.cellSize);
    const y = Math.floor(point.y / this.cellSize);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (x + dx < 0 || x + dx >= this.columns || y + dy < 0) continue;
      const id = (y + dy) * this.columns + x + dx;
      const target = this.points[id];
      if (target && this.components[id] !== -1 && canTravel(point, target, this.world, this.foot)) result.push(id);
    }
    return result.sort((a, b) => distance(point, this.points[a]!) - distance(point, this.points[b]!));
  }

  findPath(start: Point, requested: Point, fallbackRadius: number): Route {
    const failure: Route = { status: 'unreachable', requested, path: [], rawPath: [], expanded: 0 };
    if (!isFree(start, this.world, this.foot) || !Number.isFinite(requested.x) || !Number.isFinite(requested.y)) return failure;
    if (canTravel(start, requested, this.world, this.foot)) {
      return { ...failure, status: 'found', path: [start, requested], rawPath: [start, requested] };
    }
    const starts = this.connectors(start);
    const reachable = new Set(starts.map((id) => this.components[id]));
    let target = requested;
    let goals = isFree(target, this.world, this.foot) ? this.connectors(target).filter((id) => reachable.has(this.components[id])) : [];
    let status: Route['status'] = 'found';
    if (goals.length === 0) {
      let nearest = -1;
      let bestDistance = fallbackRadius;
      this.points.forEach((point, id) => {
        const separation = distance(point, requested);
        if (this.components[id] !== -1 && reachable.has(this.components[id]) && separation <= bestDistance) {
          nearest = id;
          bestDistance = separation;
        }
      });
      if (nearest < 0) return failure;
      target = this.points[nearest]!;
      goals = [nearest];
      status = 'adjusted';
    }
    const goal = goals[0]!;
    const first = starts.find((id) => this.components[id] === this.components[goal]);
    if (first === undefined) return failure;
    const frontier = new Frontier();
    const costs = new Map<number, number>([[first, 0]]);
    const parents = new Map<number, number>();
    const closed = new Set<number>();
    frontier.push(first, distance(this.points[first]!, this.points[goal]!));
    let current: number | undefined;
    while ((current = frontier.pop()) !== undefined) {
      if (closed.has(current)) continue;
      closed.add(current);
      if (current === goal) {
        const nodes = [goal];
        while (nodes[0] !== first) nodes.unshift(parents.get(nodes[0]!)!);
        const rawPath = [start, ...nodes.map((id) => this.points[id]!), target];
        const path = simplifyPath(rawPath, this.world, this.foot);
        return path.length ? { status, requested, path, rawPath, expanded: closed.size } : failure;
      }
      for (const next of this.edges[current]!) {
        const cost = costs.get(current)! + distance(this.points[current]!, this.points[next]!);
        if (cost >= (costs.get(next) ?? Infinity)) continue;
        costs.set(next, cost);
        parents.set(next, current);
        frontier.push(next, cost + distance(this.points[next]!, this.points[goal]!));
      }
    }
    return { ...failure, expanded: closed.size };
  }
}
