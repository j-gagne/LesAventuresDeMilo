import { items } from '../content/catalog';
import { chestId, colors, cottage, furnishing, houseCatalog, room, supports, type Color } from '../content/house';
import { settings } from '../content/prototype-settings';
import { isFree } from './collisions';
import type { Point, Rect, World } from './geometry';
import type { Save } from './inventory';
import { Navigation } from './navigation';

export interface Piece {
  id: string;
  // Les meubles des sauvegardes 4A sont le premier exemplaire de leur modèle.
  copy?: number;
  at?: Point;
  color?: Color;
}
export const pieceKey = (p: Piece) => p.id + ':' + (p.copy ?? 1);

export function addCopies(stock: Piece[], id: string, quantity: number): Piece[] {
  let copy = 1;
  for (const p of stock) if (p.id === id) copy = Math.max(copy, (p.copy ?? 1) + 1);
  const pieces = [...stock];
  for (let i = 0; i < quantity; i++) pieces.push({ id, copy: copy++ });
  return pieces;
}

export interface House {
  version: 1;
  revision: number;
  pieces: Piece[];
  storage: Save['inventory'];
}
export type StoredItem = keyof Save['inventory'];

export function starter(): House {
  return { version: 1, revision: 0, storage: {}, pieces: [
    { id: 'bed', at: { x: 64, y: 192 } },
    { id: chestId, at: { x: 400, y: 144 } },
    { id: 'chair' }, { id: 'rug-leaf' }, { id: 'window-curtains' },
  ] };
}

// Extension additive du schéma v2, initialisée à la première entrée.
export function enterHouse(save: Save): Save {
  if (save.houses?.[cottage.id]) return save;
  return { ...save, houses: { ...save.houses, [cottage.id]: starter() } };
}

export function trial(house: House): House {
  const extras = houseCatalog.filter(a => a.movable && !house.pieces.some(p => p.id === a.id));
  return { ...house, pieces: [...house.pieces, ...extras.map(a => ({ id: a.id }))] };
}

export function canStore(id: string): id is StoredItem {
  const item = items.get(id);
  return !!item && item.category !== 'tools' && id !== 'coin' && id !== 'coin-stack';
}

export function replaceHouse(save: Save, house: House): Save {
  return { ...save, houses: { ...save.houses, [cottage.id]: { ...house, revision: house.revision + 1 } } };
}

export function transfer(save: Save, id: StoredItem, deposit: boolean, quantity: number, revision: number): Save {
  const house = save.houses?.[cottage.id];
  if (!house || house.revision !== revision || !canStore(id) || !Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error('Transfert invalide');
  }
  const inventory = { ...save.inventory }, storage = { ...house.storage };
  const [from, to] = deposit ? [inventory, storage] : [storage, inventory];
  const remaining = (from[id] ?? 0) - quantity;
  const total = (to[id] ?? 0) + quantity;
  if (remaining < 0 || !Number.isSafeInteger(total)) throw new Error('Quantité impossible');
  if (remaining) from[id] = remaining;
  else delete from[id];
  to[id] = total;
  return replaceHouse({ ...save, inventory }, { ...house, storage });
}

export function bounds(piece: Piece): Rect {
  const asset = furnishing.get(piece.id)!;
  const { x, y } = piece.at!;
  return { x: x - asset.anchor.x, y: y - asset.anchor.y, width: asset.width, height: asset.height };
}

function footprint(piece: Piece): Rect {
  const a = furnishing.get(piece.id)!;
  if (!a.collision) return bounds(piece);
  const { x, y } = piece.at!;
  // La couverture du lit occupe aussi le sol, contrairement au dossier d'une chaise.
  const height = piece.id === 'bed' ? 72 : a.collision.height;
  return { x: x - a.collision.width / 2, y: y - height, width: a.collision.width, height };
}

export function insideWorld(pieces: Piece[]): World {
  const obstacles = pieces.flatMap(p => p.at && furnishing.get(p.id)!.collision ? [{ ...footprint(p), id: pieceKey(p) }] : []);
  obstacles.push({ id: 'wall', x: 0, y: 0, width: room.width, height: room.wall });
  return { id: cottage.id, width: room.width, height: room.height, spawn: room.door, obstacles };
}

export function chestAccess(pieces: Piece[]) {
  return pieces.flatMap(piece => piece.id === chestId && piece.at
    ? [{ piece, x: piece.at.x, y: piece.at.y + 24 }] : []);
}

function tabletop(p: Piece): Point | undefined {
  const height = supports.get(p.id);
  return height && p.at ? { x: p.at.x, y: p.at.y - height } : undefined;
}

export function supportAt(pieces: Piece[], point: Point): Piece | undefined {
  return pieces.find(s => tabletop(s)?.x === point.x && tabletop(s)?.y === point.y);
}

export function snap(piece: Piece, point: Point, pieces: Piece[]): Piece {
  const a = furnishing.get(piece.id)!;
  const align = (v: number) => Math.round(v / room.step) * room.step;
  let at = { x: align(point.x), y: align(point.y + a.anchor.y - a.height / 2) };
  if (a.placement === 'wall') at = { x: piece.id === 'window-curtains' ? room.window : at.x, y: 40 };
  if (a.placement === 'surface') {
    const support = pieces.find(p => {
      const top = tabletop(p);
      return top && Math.abs(top.x - point.x) <= 40 && Math.abs(top.y - point.y) <= 32;
    });
    if (support) at = tabletop(support)!;
    else {
      const margin = Math.ceil(a.width / 2 / room.step) * room.step;
      at.x = Math.max(margin, Math.min(room.width - margin, at.x));
      at.y = Math.max(room.wall + Math.ceil(a.height / room.step) * room.step, Math.min(room.height, at.y));
    }
  }
  return { ...piece, at };
}

function overlap(a: Rect, b: Rect) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

export function layoutValid(pieces: Piece[]): boolean {
  const occupied: { layer: string; rect: Rect }[] = [];
  for (const p of pieces) {
    if (!p.at) continue;
    const { x, y } = p.at;
    const a = furnishing.get(p.id)!;
    const box = bounds(p);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x % room.step || box.x < 0 || box.y < 0 ||
        box.x + box.width > room.width || box.y + box.height > room.height) return false;
    const rect = footprint(p);
    const layer = a.placement === 'surface' && !supportAt(pieces, p.at) ? 'floor-object' : a.placement;
    if (layer === 'wall') {
      if (y !== 40 || (p.id === 'window-curtains' ? x !== room.window : Math.abs(x - room.window) < 48 + a.width / 2) ||
          Math.abs(x - room.door.x) < 36 + a.width / 2) return false;
    } else if (layer !== 'surface') {
      if (y % room.step || rect.y < room.wall ||
          overlap(rect, { x: 192, y: 80, width: 96, height: 80 })) return false;
    }
    const area = { ...rect, x: box.x, width: box.width };
    if (occupied.some(o => o.layer === layer && overlap(o.rect, area))) return false;
    occupied.push({ layer, rect: area });
  }
  return true;
}

export function validHouse(h: House): boolean {
  return !!h && h.version === 1 && Number.isSafeInteger(h.revision) && h.revision >= 0 &&
    !!h.storage && Object.getPrototypeOf(h.storage) === Object.prototype &&
    Object.entries(h.storage).every(([id, n]) => canStore(id) && Number.isSafeInteger(n) && n > 0) &&
    Array.isArray(h.pieces) && h.pieces.every(p => p && furnishing.get(p.id)?.movable &&
      (p.copy === undefined || (Number.isSafeInteger(p.copy) && p.copy > 0)) &&
      (p.at === undefined || (p.at && typeof p.at === 'object')) &&
      (p.color === undefined || (typeof p.color === 'string' && Object.hasOwn(colors, p.color) && !!furnishing.get(p.id)?.colorMask))) &&
    new Set(h.pieces.map(pieceKey)).size === h.pieces.length && layoutValid(h.pieces);
}

export function arrange(house: House, change: Piece, player: Point): House | undefined {
  const key = pieceKey(change);
  if (!house.pieces.some(p => pieceKey(p) === key)) return;
  const pieces = house.pieces.map(p => pieceKey(p) === key ? change : p);
  if (supports.has(change.id)) {
    const previous = house.pieces.find(p => pieceKey(p) === key);
    if (house.pieces.some(p => p.at && furnishing.get(p.id)?.placement === 'surface' &&
      supportAt(house.pieces, p.at) === previous && !supportAt(pieces, p.at))) return;
  }
  const next = { ...house, pieces };
  if (!validHouse(next)) return;
  const world = insideWorld(pieces);
  const foot = settings.footprint;
  if (!isFree(player, world, foot)) return;
  const navigation = new Navigation(world, foot, room.step);
  if (navigation.findPath(player, room.door, 0).status !== 'found' ||
      chestAccess(pieces).some(chest => navigation.findPath(room.door, chest, 0).status !== 'found')) return;
  return next;
}

export function decorate(save: Save, piece: Piece, player: Point, revision: number): Save {
  const h = save.houses?.[cottage.id];
  const next = h?.revision === revision && arrange(h, piece, player);
  if (!next) throw new Error('Placement impossible');
  return replaceHouse(save, next);
}
