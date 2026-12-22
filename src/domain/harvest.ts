import { boosted } from './food';
import { settings } from '../content/prototype-settings';
import { isFree } from './collisions';
import type { Point, World } from './geometry';
import { harvestRules, toolIds, tools, type Resource } from '../content/harvest';
import { grant, type Save } from './inventory';

export function offer(save: Save, resident: string): Save {
  const item = toolIds.find(id => tools[id].from === resident);
  return item && !save.inventory[item] ? grant(save, [{ item, quantity: 1 }]) : save;
}

export function stage(save: Save, resource: Resource) {
  const progress = save.harvest?.[resource.id];
  const crop = resource.tool === 'watering-can';
  if (progress?.due && progress.due > save.activeMs) return 'waiting';
  if (resource.tool === 'hand') return 'ripe';
  if (crop && (progress ? progress.due > 0 : resource.ripe)) return 'ripe';
  return 'ready';
}

// Le numéro de révision protège aussi les nouveaux cycles contre les doubles gestes entre onglets.
export function harvest(save: Save, resource: Resource, expected: number): Save {
  const current = save.harvest?.[resource.id];
  const action = stage(save, resource);
  if ((current?.revision ?? 0) !== expected || action === 'waiting' ||
      (resource.tool !== 'hand' && action !== 'ripe' && !save.inventory[resource.tool])) return save;
  const rules = harvestRules[resource.tool];
  const hits = (current?.hits ?? 0) + 1;
  const done = hits >= rules.blows;
  const due = done && (resource.tool === 'hand' || action !== 'ripe') ? save.activeMs + rules.delay : 0;
  const progress = { revision: expected + 1, hits: done ? 0 : hits, due };
  const rewards = done && (resource.tool !== 'watering-can' || action === 'ripe') ? resource.rewards : [];
  return grant({ ...save, harvest: { ...save.harvest, [resource.id]: progress } }, rewards.map(r => boosted(save, r)));
}

export function resourceApproach(r: Resource, world: World): Point | undefined {
  for (const [dx, dy] of [[0, 24], [-32, 24], [32, 24], [0, 44], [-72, -12], [72, -12], [0, -62]] as const) {
    const point = { x: r.x + dx, y: r.y + dy };
    if (isFree(point, world, settings.footprint)) return point;
  }
}
