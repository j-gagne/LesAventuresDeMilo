export interface Point { readonly x: number; readonly y: number }
export interface Rect { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
export interface Footprint { readonly halfWidth: number; readonly halfHeight: number }
export interface Obstacle extends Rect { readonly id: string }
export interface World {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly spawn: Point;
  readonly obstacles: readonly Obstacle[];
}
export const distance = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);
export const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
