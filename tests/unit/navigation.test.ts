import { describe, expect, it } from 'vitest';
import { canTravel, isFree, moveAndSlide } from '../../src/domain/collisions';
import { Navigation, simplifyPath } from '../../src/domain/navigation';
import { distance, type World } from '../../src/domain/geometry';
import { movementTestWorld as world } from '../../src/content/maps/movement-test';
import { settings } from '../../src/content/prototype-settings';

const foot = settings.footprint;
const navigation = new Navigation(world, foot, settings.navigation.cellSize);
const simple: World = { id: 'test', width: 500, height: 500, spawn: { x: 40, y: 100 }, obstacles: [{ id: 'wall', x: 100, y: 40, width: 10, height: 300 }] };

describe('collisions limitées aux rectangles statiques', () => {
  it('prend en compte toute l’empreinte et les limites de carte', () => {
    expect(isFree({ x: 95, y: 100 }, simple, foot)).toBe(false);
    expect(isFree({ x: 88, y: 100 }, simple, foot)).toBe(true);
    expect(isFree({ x: 11, y: 100 }, simple, foot)).toBe(false);
    expect(isFree({ x: NaN, y: 100 }, simple, foot)).toBe(false);
  });
  it('empêche le tunneling même pour un déplacement très grand', () => {
    const result = moveAndSlide(simple.spawn, { x: 400, y: 0 }, simple, foot);
    expect(result.x).toBeCloseTo(88, 3);
    expect(canTravel(simple.spawn, { x: 400, y: 100 }, simple, foot)).toBe(false);
  });
  it('glisse le long d’un mur et permet de s’en éloigner', () => {
    const result = moveAndSlide(simple.spawn, { x: 120, y: 120 }, simple, foot);
    expect(result.x).toBeCloseTo(88, 3);
    expect(result.y).toBeCloseTo(220, 3);
    const away = moveAndSlide(result, { x: -30, y: 0 }, simple, foot);
    expect(away.x).toBeCloseTo(58, 3);
  });
  it('bloque un passage plus étroit que l’empreinte', () => {
    expect(canTravel({ x: 1200, y: 906 }, { x: 1550, y: 906 }, world, foot)).toBe(false);
    expect(canTravel({ x: 600, y: 910 }, { x: 1100, y: 910 }, world, foot)).toBe(true);
  });
  it('empêche de couper le coin avec le bord du personnage', () => {
    expect(canTravel({ x: 80, y: 40 }, { x: 100, y: 24 }, simple, foot)).toBe(false);
    expect(canTravel({ x: 80, y: 20 }, { x: 140, y: 20 }, simple, foot)).toBe(true);
  });
  it('maintient une empreinte libre pendant 2000 déplacements variés', () => {
    let point = world.spawn;
    let seed = 713;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 2000; i++) {
      point = moveAndSlide(point, { x: (random() - 0.5) * 350, y: (random() - 0.5) * 350 }, world, foot);
      expect(isFree(point, world, foot)).toBe(true);
    }
  });
});

describe('navigation A* et simplification', () => {
  it('utilise directement une trajectoire libre sans contrainte de grille', () => {
    const target = { x: 413, y: 371 };
    const route = navigation.findPath(world.spawn, target, 72);
    expect(route.status).toBe('found');
    expect(route.path).toEqual([world.spawn, target]);
    expect(route.expanded).toBe(0);
  });
  it.each([{ x: 640, y: 320 }, { x: 1040, y: 400 }, { x: 2100, y: 1350 }])('contourne les obstacles vers $x,$y avec des segments praticables', (target) => {
    const route = navigation.findPath(world.spawn, target, 72);
    expect(route.status).toBe('found');
    expect(route.path.at(-1)).toEqual(target);
    expect(route.path.length).toBeLessThan(route.rawPath.length);
    for (const points of [route.path, route.rawPath]) for (let i = 1; i < points.length; i++) {
      expect(canTravel(points[i - 1]!, points[i]!, world, foot)).toBe(true);
    }
  });
  it('refuse une zone isolée sans déplacer le joueur de l’autre côté', () => {
    const route = navigation.findPath(world.spawn, { x: 1660, y: 420 }, 72);
    expect(route.status).toBe('unreachable');
    expect(route.path).toEqual([]);
  });
  it('ajuste une cible proche bloquée à une position accessible bornée', () => {
    const requested = { x: 535, y: 320 };
    const route = navigation.findPath(world.spawn, requested, 72);
    expect(route.status).toBe('adjusted');
    expect(distance(requested, route.path.at(-1)!)).toBeLessThanOrEqual(72);
    expect(isFree(route.path.at(-1)!, world, foot)).toBe(true);
    expect(navigation.findPath(world.spawn, requested, 1).status).toBe('unreachable');
  });
  it('refuse une cible invalide et un départ bloqué', () => {
    expect(navigation.findPath(world.spawn, { x: Infinity, y: 0 }, 72).status).toBe('unreachable');
    expect(navigation.findPath({ x: 535, y: 320 }, world.spawn, 72).status).toBe('unreachable');
  });
  it('ne simplifie jamais à travers une empreinte bloquée', () => {
    expect(simplifyPath([simple.spawn, { x: 400, y: 100 }], simple, foot)).toEqual([]);
  });
  it('borne la grille et rejette une résolution invalide', () => {
    expect(() => new Navigation(world, foot, 0)).toThrow();
    expect(() => new Navigation(world, foot, 1)).toThrow();
  });
  it('valide les identifiants, limites et départ de la carte temporaire', () => {
    expect(new Set(world.obstacles.map((item) => item.id)).size).toBe(world.obstacles.length);
    expect(isFree(world.spawn, world, foot)).toBe(true);
    for (const obstacle of world.obstacles) {
      expect(obstacle.width).toBeGreaterThan(0);
      expect(obstacle.height).toBeGreaterThan(0);
      expect(obstacle.x).toBeGreaterThanOrEqual(0);
      expect(obstacle.y).toBeGreaterThanOrEqual(0);
      expect(obstacle.x + obstacle.width).toBeLessThanOrEqual(world.width);
      expect(obstacle.y + obstacle.height).toBeLessThanOrEqual(world.height);
    }
  });
});
