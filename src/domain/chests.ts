import type { Point } from './geometry';
import { grant, type Reward, type Save } from './inventory';

export interface Chest extends Point {
  // L’identifiant stable permet de référencer ce coffre depuis une future mission.
  id: string;
  kind: 'ordinary' | 'gold';
  rewards: readonly Reward[];
}

export function available(save: Save, chest: Chest): boolean {
  const due = save.chests[chest.id];
  return due === undefined || (chest.kind === 'ordinary' && due !== null && save.activeMs >= due);
}

export function checkpoint(save: Save, elapsed: number): Save {
  return { ...save, activeMs: Math.max(save.activeMs, Math.floor(elapsed)) };
}

// À appeler dans la transaction qui relit la sauvegarde. Une demande ancienne
// ne peut pas réclamer un nouveau cycle ouvert entre-temps dans un autre onglet.
export function claim(save: Save, chest: Chest, expected: number | null | undefined, delay: number): Save {
  if (save.chests[chest.id] !== expected || !available(save, chest)) return save;
  if (!Number.isSafeInteger(delay) || delay <= 0 || !chest.rewards.length) throw new Error('Coffre invalide');
  const due = chest.kind === 'gold' ? null : save.activeMs + delay;
  return grant({ ...save, chests: { ...save.chests, [chest.id]: due } }, chest.rewards);
}

export function approach(chest: Chest): Point {
  return { x: chest.x, y: chest.y + 52 };
}
