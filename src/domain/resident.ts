import { distance, type Point, type World } from './geometry';
import { canTravel } from './collisions';
import { facingFor, type Facing } from './movement';

export interface ResidentDefinition {
  id: string;
  role: string;
  greeting: string;
  stops: readonly [number, number][];
  speed: number;
  firstPause: number;
}

export const residentFoot = { halfWidth: 13, halfHeight: 8 };
export const talkRange = 104;

export class Resident {
  position: Point;
  facing: Facing = 'south';
  walking = false;
  private next = 1;
  private wait: number;

  constructor(readonly data: ResidentDefinition, world: World) {
    const points = data.stops.map(([x, y]) => ({ x, y }));
    if (points.length < 2 || points.some((p, i) =>
      !canTravel(p, points[(i + 1) % points.length]!, world, residentFoot))) {
      throw new Error('Promenade impraticable : ' + data.id);
    }
    this.position = points[0]!;
    this.wait = data.firstPause;
  }

  face(player: Point): void {
    this.walking = false;
    this.facing = facingFor({ x: player.x - this.position.x, y: player.y - this.position.y }, this.facing, 0);
  }

  advance(ms: number, player: Point): void {
    this.walking = false;
    if (this.wait > 0) { this.wait -= ms; return; }
    const [x, y] = this.data.stops[this.next]!;
    const length = distance(this.position, { x, y });
    const step = Math.min(ms * this.data.speed / 1000, length);
    const delta = { x: x - this.position.x, y: y - this.position.y };
    const point = length === step ? { x, y } : {
      x: this.position.x + delta.x * step / length,
      y: this.position.y + delta.y * step / length,
    };
    // Les habitants cèdent le passage. Ils ne bloquent jamais une route de Milo.
    if (distance(point, player) < 44 && distance(point, player) < distance(this.position, player)) {
      this.face(player);
      this.wait = 450;
      return;
    }
    this.position = point;
    this.facing = facingFor(delta, this.facing, 0.12);
    this.walking = step > 0;
    if (length === step) {
      this.next = (this.next + 1) % this.data.stops.length;
      this.wait = 1400 + Math.random() * 3300;
    }
  }
}
