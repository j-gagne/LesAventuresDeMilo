import { expect, it } from 'vitest';
import { chestId, colors, cottage, furnishing, houseCatalog, room } from '../../src/content/house';
import { arrange, decorate, enterHouse, insideWorld, snap, starter, transfer, trial } from '../../src/domain/house';
import { emptySave, parseSave } from '../../src/domain/inventory';
import { tintTextile } from '../../src/domain/textile';
import { isFree } from '../../src/domain/collisions';
import { settings } from '../../src/content/prototype-settings';

it('décrit les 62 éléments, les quatre textiles et les huit couleurs', () => {
  expect(furnishing.size).toBe(62);
  expect(houseCatalog.filter(a => a.colorMask)).toHaveLength(4);
  expect(Object.keys(colors)).toHaveLength(8);
  for (const a of houseCatalog) {
    expect(a.name).toBeTruthy();
    expect(a.anchor.x).toBe(a.width / 2);
    expect(a.anchor.y).toBeLessThanOrEqual(a.height);
    expect(a.collision?.width ?? 0).toBeLessThanOrEqual(a.width);
    expect(a.collision?.height ?? 0).toBeLessThanOrEqual(a.height);
  }
  const home = starter();
  expect(home.pieces.filter(p => p.at).map(p => p.id)).toEqual(['bed', chestId]);
  expect(trial(home).pieces.length).toBe(houseCatalog.filter(a => a.movable).length);
  expect(home.pieces.some(p => p.id === 'aquarium')).toBe(false);
});

it('migre les sacs v1 et v2 sans écraser les coffres, récoltes et couleurs', () => {
  const old = parseSave({ schemaVersion: 1, inventory: { ruby: 2 }, coins: 33, collected: ['old'] });
  const saved = parseSave({ ...old, activeMs: 123, chests: { gold: null }, harvest: { tree: { hits: 1, revision: 1, due: 0 } } });
  const start = enterHouse(saved);
  const change = { id: 'bed', at: { x: 96, y: 224 }, color: 'Bleu' } as const;
  const reloaded = parseSave(JSON.parse(JSON.stringify(decorate(start, change, room.door, 0))));
  expect(enterHouse(reloaded)).toBe(reloaded);
  expect(reloaded).toMatchObject(saved);
  expect(reloaded.houses![cottage.id]!.pieces).toContainEqual(change);
  expect(() => decorate(reloaded, change, room.door, 0)).toThrow();
  expect(() => parseSave({ ...saved, houses: { bad: { ...starter(), storage: { ruby: -1 } } } })).toThrow();
});

it('transfère exactement une quantité, refuse le double envoi, le découvert et les outils', () => {
  const start = enterHouse({ ...emptySave(), inventory: { ruby: 3, axe: 1 } });
  const stored = transfer(start, 'ruby', true, 2, 0);
  expect(stored.inventory.ruby).toBe(1);
  expect(stored.houses![cottage.id]!.storage.ruby).toBe(2);
  expect(() => transfer(stored, 'ruby', true, 1, 0)).toThrow();
  expect(() => transfer(stored, 'ruby', false, 3, 1)).toThrow();
  expect(() => transfer(stored, 'axe', true, 1, 1)).toThrow();
  const next = transfer(stored, 'ruby', false, 2, 1);
  expect(next.inventory).toEqual(start.inventory);
  expect(next.houses![cottage.id]!.storage).toEqual({});
});

it('protège le passage, les meubles, les limites et les pieds de Milo', () => {
  const home = starter();
  const place = (x: number, y: number) => arrange(home, { id: 'chair', at: { x, y } }, { x: 320, y: 240 });
  for (const [x, y] of [[240, 128], [64, 176], [400, 160], [464, 192], [320, 240], [145, 192]] as const) {
    expect(place(x, y)).toBeUndefined();
  }
  expect(place(144, 192)).toBeDefined();
  const rug = arrange(home, { id: 'rug-leaf', at: { x: 64, y: 192 } }, room.door)!;
  const world = insideWorld(rug.pieces);
  expect(isFree({ x: 64, y: 160 }, world, settings.footprint)).toBe(false);
  const stored = arrange(rug, { id: 'bed' }, room.door)!;
  expect(isFree({ x: 64, y: 160 }, insideWorld(stored.pieces), settings.footprint)).toBe(true);
  expect(arrange(home, { id: 'boat' }, room.door)).toBeUndefined();
});

it('pose et range les petits objets sans meuble dans la maison initiale', () => {
  for (const { id } of houseCatalog.filter(a => a.placement === 'surface')) {
    const home = starter();
    const item = { id, copy: 2 };
    home.pieces.push(item);
    const placed = arrange(home, snap(item, { x: 240, y: 208 }, home.pieces), room.door)!;
    const stored = arrange(placed, item, room.door)!;
    expect(stored).toEqual(home);
    expect(arrange(stored, snap(item, { x: 320, y: 240 }, stored.pieces), room.door)).toBeDefined();
  }
});

it('accroche les rideaux et garde les objets sur leur support', () => {
  const home = trial(starter());
  const curtains = snap({ id: 'window-curtains' }, room.door, home.pieces);
  expect(curtains.at).toEqual({ x: room.window, y: 40 });
  const table = arrange(home, { id: 'table', at: { x: 320, y: 240 } }, room.door)!;
  const books = snap({ id: 'books' }, { x: 310, y: 210 }, table.pieces);
  const full = arrange(table, books, room.door)!;
  expect(full).toBeDefined();
  expect(arrange(full, { id: 'table' }, room.door)).toBeUndefined();
  expect(arrange(full, { id: 'lantern', at: books.at! }, room.door)).toBeUndefined();
});

it('préserve le bois et les valeurs alpha et conserve les nuances du tissu', () => {
  const pixels = new Uint8ClampedArray([190, 75, 5, 252, 165, 150, 45, 253, 85, 81, 25, 201]);
  tintTextile('rug-leaf', pixels, new Uint8ClampedArray(12).fill(255), 3, colors.Bleu);
  expect([...pixels.slice(0, 4)]).toEqual([190, 75, 5, 252]);
  expect(pixels[6]).toBeGreaterThan(pixels[4]!);
  expect(pixels[6]).toBeGreaterThan(pixels[10]!);
  expect([pixels[7], pixels[11]]).toEqual([253, 201]);
});
