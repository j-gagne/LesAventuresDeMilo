import { describe, expect, it } from 'vitest';
import { Movement, facingFor } from '../../src/domain/movement';
import { Navigation } from '../../src/domain/navigation';
import { isFree } from '../../src/domain/collisions';
import { distance, type World } from '../../src/domain/geometry';
import { settings } from '../../src/content/prototype-settings';
import { movementTestWorld } from '../../src/content/maps/movement-test';
import { joystickResponse } from '../../src/domain/joystick';

const empty: World = { id: 'empty', width: 3000, height: 3000, spawn: { x: 400, y: 400 }, obstacles: [] };
const make = (world = empty) => new Movement(world, settings.footprint, settings.movement);

describe('déplacement à pas fixe', () => {
  it.each([30, 60, 90, 120, 144])('parcourt la même distance à %i Hz', (hz) => {
    const movement = make();
    movement.setManual({ x: 1, y: 0 });
    for (let i = 0; i < hz * 3; i++) movement.advance(1000 / hz);
    expect(movement.position.x - empty.spawn.x).toBeCloseTo(settings.movement.speed * 3, 6);
  });
  it.each([[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]])('normalise la direction %i, %i', (x, y) => {
    const movement = make();
    movement.setManual({ x, y });
    for (let i = 0; i < 60; i++) movement.advance(1000 / 60);
    expect(distance(empty.spawn, movement.position)).toBeCloseTo(settings.movement.speed, 6);
  });
  it('conserve la vitesse analogique et ignore les données non finies', () => {
    const movement = make();
    movement.setManual({ x: 0.5, y: 0 });
    for (let i = 0; i < 60; i++) movement.advance(1000 / 60);
    expect(distance(empty.spawn, movement.position)).toBeCloseTo(settings.movement.speed / 2, 6);
    movement.advance(NaN);
    movement.setManual({ x: Infinity, y: 0 });
    expect(movement.mode).toBe('idle');
  });
  it('suit un chemin simplifié sans traversée ni dépassement', () => {
    const movement = make(movementTestWorld);
    const target = { x: 640, y: 320 };
    const route = new Navigation(movementTestWorld, settings.footprint, 32).findPath(movement.position, target, 72);
    expect(route.status).toBe('found');
    movement.follow(route);
    for (let i = 0; i < 600; i++) {
      movement.advance(1000 / 60);
      expect(isFree(movement.position, movementTestWorld, settings.footprint)).toBe(true);
      expect(isFree(movement.renderPosition, movementTestWorld, settings.footprint)).toBe(true);
    }
    expect(distance(movement.position, target)).toBeLessThan(1e-6);
    expect(movement.mode).toBe('idle');
  });
  it('annule immédiatement le trajet même si le joystick est dans sa zone morte', () => {
    const movement = make();
    movement.follow(new Navigation(empty, settings.footprint, 32).findPath(movement.position, { x: 700, y: 400 }, 72));
    expect(movement.mode).toBe('auto');
    movement.setManual({ x: 0, y: 0 }, true);
    movement.advance(100);
    expect(movement.mode).toBe('idle');
    expect(movement.position).toEqual(empty.spawn);
  });
  it('arrête une interruption longue sans rattrapage ni reprise spontanée', () => {
    const movement = make();
    movement.setManual({ x: 1, y: 0 });
    movement.advance(2000);
    movement.advance(100);
    expect(movement.mode).toBe('idle');
    expect(movement.position).toEqual(empty.spawn);
  });
  it('refuse un itinéraire erroné qui traverse un obstacle', () => {
    const movement = make(movementTestWorld);
    const target = { x: 650, y: 320 };
    movement.follow({ status: 'found', requested: target, path: [movement.position, target], rawPath: [], expanded: 0 });
    for (let i = 0; i < 240; i++) movement.advance(1000 / 60);
    expect(movement.position.x).toBeLessThanOrEqual(508);
    expect(movement.mode).toBe('idle');
  });
  it('stabilise les quatre orientations près des frontières', () => {
    expect(facingFor({ x: 1, y: 1.01 }, 'east', 0.18)).toBe('east');
    expect(facingFor({ x: 1, y: 1.01 }, 'south', 0.18)).toBe('south');
    expect(facingFor({ x: 0.2, y: -1 }, 'east', 0.18)).toBe('north');
    expect(facingFor({ x: 0, y: 0 }, 'west', 0.18)).toBe('west');
  });
});

describe('joystick réglable', () => {
  it('tolère les petits déplacements et plafonne le déplacement hors zone', () => {
    expect(joystickResponse({ x: 4, y: 0 }, 50, null, settings.joystick).vector).toEqual({ x: 0, y: 0 });
    const vector = joystickResponse({ x: 500, y: 0 }, 50, null, settings.joystick).vector;
    expect(vector).toEqual({ x: 1, y: 0 });
  });
  it('ne bascule pas de secteur à la moindre oscillation', () => {
    const offset = (angle: number) => ({ x: 50 * Math.cos(angle), y: 50 * Math.sin(angle) });
    expect(joystickResponse(offset(Math.PI / 8 + 0.01), 50, 0, settings.joystick).sector).toBe(0);
    expect(joystickResponse(offset(Math.PI / 8 + 0.15), 50, 0, settings.joystick).sector).toBe(1);
  });
  it('applique la sensibilité configurable', () => {
    const normal = joystickResponse({ x: 25, y: 0 }, 50, null, settings.joystick).vector.x;
    const gentle = joystickResponse({ x: 25, y: 0 }, 50, null, { ...settings.joystick, sensitivity: 0.5 }).vector.x;
    expect(gentle).toBeCloseTo(normal / 2);
  });
});
