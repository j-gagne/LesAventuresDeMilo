import type Phaser from 'phaser';
import { tileSize } from '../../content/maps/erables';
import { columns, rows, villageFrame } from '../../content/maps/erables-terrain';
import { villageObjects } from '../../content/maps/erables-village';
import { resourceAt } from '../../content/harvest';
import { stage } from '../../domain/harvest';
import type { Save } from '../../domain/inventory';

// Réutilise les textures chargées par Phaser, sans deuxième scène ni chargement réseau.
export function villageMap(scene: Phaser.Scene, save: Save) {
  const canvas = document.createElement('canvas');
  const factor = 0.5;
  canvas.width = columns * tileSize * factor;
  canvas.height = rows * tileSize * factor;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(factor, factor);
  ctx.imageSmoothingEnabled = false;
  const source = (key: string) => scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const atlas = source('village.tiles');
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
    const frame = villageFrame(x, y);
    ctx.drawImage(atlas, frame % 7 * tileSize, Math.floor(frame / 7) * tileSize, tileSize, tileSize,
      x * tileSize, y * tileSize, tileSize, tileSize);
  }
  for (const p of [...villageObjects].sort((a,b) => a.depth - b.depth)) {
    const r = resourceAt(p);
    let key = p.key;
    if (r) {
      const state = stage(save, r);
      if (r.tool === 'watering-can') {
        key = state === 'ripe' ? 'ext.' + r.base + '.ripe' : 'ext.' + r.base + '.young';
        if (!scene.textures.exists(key)) key = 'ext.soil.patch';
      } else if (state === 'waiting') key = r.base + (r.tool === 'axe' ? '.stump' : '.depleted');
    }
    if (!scene.textures.exists(key)) continue;
    const image = source(key);
    const same = key === p.key;
    ctx.drawImage(image, p.x - (same ? p.anchorX : image.width / 2), p.y - (same ? p.anchorY : image.height));
  }
  return canvas;
}
