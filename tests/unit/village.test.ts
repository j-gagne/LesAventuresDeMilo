import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import kit from '../../art/incoming/erables-extension/manifest.json';
import { chestArt, villageWorld as world, villageObjects } from '../../src/content/maps/erables-village';
import { bridge, columns, rows, villageFrame, waterFrames } from '../../src/content/maps/erables-terrain';
import { settings } from '../../src/content/prototype-settings';
import { canTravel, isFree } from '../../src/domain/collisions';
import { Navigation } from '../../src/domain/navigation';

const foot = settings.footprint;

it('limite la production aux 69 fichiers intacts et référence tous les sprites', () => {
  const root = 'public/assets/erables/extension/';
  const files = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile());
  expect(files).toHaveLength(69);
  expect(new Set(kit.assets.map(a => a.id)).size).toBe(69);
  const used = new Set([...villageObjects.map(o => o.key), ...Object.values(chestArt).flat(), ...waterFrames.map(id => 'ext.' + id)]);
  for (const asset of kit.assets) {
    const png = readFileSync(root + asset.file);
    expect(createHash('sha256').update(png).digest('hex')).toBe(asset.sha256);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([asset.width, asset.height]);
    expect(used.has('ext.' + asset.id), asset.id).toBe(true);
  }
});

it('bloque toute la rivière hors du tablier, même dans les coudes et la baie', () => {
  const banks = world.obstacles.filter(o => o.id.startsWith('bank-'));
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
    const frame = villageFrame(x, y);
    if (frame < 21) continue;
    const top = y * 32, left = x * 32;
    if (top + 16 === bridge.y) {
      expect(isFree({ x: left + 16, y: bridge.y }, world, foot)).toBe(true);
    } else {
      expect(banks.some(b => b.x <= left && b.x + b.width >= left + 32 &&
        b.y <= top && b.y + b.height >= top + 32)).toBe(true);
    }
  }
  const start = { x: bridge.x, y: bridge.y };
  for (const dy of [-32, 32]) expect(canTravel(start, { ...start, y: start.y + dy }, world, foot)).toBe(false);
  expect(canTravel({ x: 2460, y: 1500 }, { x: 2790, y: 1500 }, world, foot)).toBe(false);
  expect(canTravel({ x: 2480, y: bridge.y }, { x: 2800, y: bridge.y }, world, foot)).toBe(true);
});

it('relie les six seuils, le potager, la forêt et le quai à la place par des segments libres', () => {
  const nav = new Navigation(world, foot, settings.navigation.cellSize);
  expect(isFree(world.spawn, world, foot)).toBe(true);
  expect(new Set(world.obstacles.map(o => o.id)).size).toBe(world.obstacles.length);
  const stops: [number, number][] = [[848, 1040], [1436, 1040], [2064, 1040], [3184, 1050], [2016, 1890],
    [848, 1864], [3020, 1760], [520, 664], [2336, 2060], [3500, 640]];
  for (const [x, y] of stops) {
    const target = { x, y };
    const route = nav.findPath(world.spawn, target, settings.navigation.fallbackRadius);
    expect(route.status, String(x)).toBe('found');
    expect(route.path.at(-1)).toEqual(target);
    for (let i = 1; i < route.path.length; i++) {
      expect(canTravel(route.path[i - 1]!, route.path[i]!, world, foot)).toBe(true);
    }
    if (x > bridge.x) {
      const next = route.path.findIndex(point => point.x >= bridge.x);
      const a = route.path[next - 1]!, b = route.path[next]!;
      const crossing = a.y + (b.y - a.y) * (bridge.x - a.x) / (b.x - a.x);
      expect(Math.abs(crossing - bridge.y)).toBeLessThanOrEqual(bridge.halfLane - foot.halfHeight);
    }
  }
});
