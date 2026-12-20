import { canTravel, moveAndSlide } from './collisions';
import { distance } from './geometry';
import type { Footprint, Point, World } from './geometry';
import type { Route } from './navigation';

export type Facing = 'north' | 'south' | 'east' | 'west';
export interface MovementSettings { speed: number; stepSeconds: number; maxSteps: number; interruptionMs: number; facingBias: number }

export function normalized(vector: Point): Point {
  const length = Math.hypot(vector.x, vector.y);
  if (!Number.isFinite(length) || length < 1e-8) return { x: 0, y: 0 };
  return length > 1 ? { x: vector.x / length, y: vector.y / length } : vector;
}

export function facingFor(vector: Point, previous: Facing, bias: number): Facing {
  if (Math.hypot(vector.x, vector.y) < 1e-8) return previous;
  const length = Math.hypot(vector.x, vector.y);
  const x = vector.x / length;
  const y = vector.y / length;
  const alignment = { east: x, west: -x, south: y, north: -y };
  const candidate = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'east' : 'west') : (y > 0 ? 'south' : 'north');
  return alignment[candidate] > alignment[previous] + bias ? candidate : previous;
}

export class Movement {
  position: Point;
  facing: Facing = 'south';
  moving = false;
  route: Route | null = null;
  private previous: Point;
  speedFactor = 1;
  private manual: Point = { x: 0, y: 0 };
  private waypoint = 1;
  private accumulator = 0;

  constructor(readonly world: World, readonly foot: Footprint, readonly config: MovementSettings) {
    this.position = { ...world.spawn };
    this.previous = this.position;
  }

  get mode(): 'manual' | 'auto' | 'idle' {
    return Math.hypot(this.manual.x, this.manual.y) > 0 ? 'manual' : this.route ? 'auto' : 'idle';
  }

  setManual(vector: Point, takeControl = false): void {
    this.manual = normalized(vector);
    if (takeControl || Math.hypot(vector.x, vector.y) > 0) this.route = null;
    if (this.mode === 'idle') { this.previous = this.position; this.moving = false; }
  }

  follow(route: Route): void {
    this.stop();
    if (route.status !== 'unreachable' && route.path.length > 1) this.route = route;
    this.waypoint = 1;
  }

  stop(): void {
    this.route = null;
    this.manual = { x: 0, y: 0 };
    this.accumulator = 0;
    this.previous = this.position;
    this.moving = false;
  }

  advance(milliseconds: number): void {
    if (!Number.isFinite(milliseconds) || milliseconds < 0) return;
    if (milliseconds > this.config.interruptionMs) { this.stop(); return; }
    this.accumulator += milliseconds / 1000;
    let steps = 0;
    while (this.accumulator + 1e-10 >= this.config.stepSeconds && steps < this.config.maxSteps) {
      this.tick(this.config.stepSeconds);
      this.accumulator = Math.max(0, this.accumulator - this.config.stepSeconds);
      steps++;
    }
    if (steps === this.config.maxSteps && this.accumulator >= this.config.stepSeconds) this.accumulator = 0;
  }

  get renderPosition(): Point {
    const alpha = Math.min(1, this.accumulator / this.config.stepSeconds);
    if (!canTravel(this.previous, this.position, this.world, this.foot)) return this.position;
    return { x: this.previous.x + (this.position.x - this.previous.x) * alpha, y: this.previous.y + (this.position.y - this.previous.y) * alpha };
  }

  private tick(seconds: number): void {
    this.previous = this.position;
    let budget = this.config.speed * this.speedFactor * seconds;
    if (this.mode === 'manual') {
      this.facing = facingFor(this.manual, this.facing, this.config.facingBias);
      this.position = moveAndSlide(this.position, { x: this.manual.x * budget, y: this.manual.y * budget }, this.world, this.foot);
    } else {
      while (this.route && budget > 1e-8) {
        const target = this.route.path[this.waypoint];
        if (!target) { this.route = null; break; }
        const length = distance(this.position, target);
        if (length < 1e-6) { this.waypoint++; continue; }
        const stride = Math.min(budget, length);
        const vector = { x: (target.x - this.position.x) / length, y: (target.y - this.position.y) / length };
        const next = { x: this.position.x + vector.x * stride, y: this.position.y + vector.y * stride };
        // Un itinéraire ne peut pas forcer une traversée, même si ses données sont erronées.
        if (!canTravel(this.position, next, this.world, this.foot)) { this.route = null; break; }
        this.facing = facingFor(vector, this.facing, this.config.facingBias);
        this.position = next;
        budget -= stride;
        if (length <= stride + 1e-6) this.waypoint++;
        if (this.waypoint >= this.route.path.length) this.route = null;
      }
    }
    this.moving = distance(this.previous, this.position) > 1e-6;
  }
}
