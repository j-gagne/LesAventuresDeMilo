import Phaser from 'phaser';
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

// Carte des zones d’exploration. Le masquage hors caméra ne doit pas effacer le décor.
export function localMap(scene: Phaser.Scene, width: number, height: number) {
  const ground = scene.children.getByName('local-ground')!;
  const frameAt: typeof villageFrame = ground.getData('frameAt');
  const atlas = scene.textures.get(ground.getData('key')).getSourceImage() as HTMLCanvasElement;
  const canvas = document.createElement('canvas');
  canvas.width = width/2;
  canvas.height = height/2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5,0.5);
  ctx.imageSmoothingEnabled = false;
  for (let y=0;y<height/tileSize;y++) for (let x=0;x<width/tileSize;x++) {
    const i=frameAt(x,y);
    ctx.drawImage(atlas,i%7*tileSize,Math.floor(i/7)*tileSize,tileSize,tileSize,
      x*tileSize,y*tileSize,tileSize,tileSize);
  }
  // Les sprites composés (arche, rampe, pont) partagent la même image de base.
  const drawn = new Set<string>();
  for (const obj of scene.children.list) {
    if (!(obj instanceof Phaser.GameObjects.Image) || obj.blendMode===Phaser.BlendModes.ADD) continue;
    if (obj.texture.key.endsWith('.cracked') && !obj.visible) continue;
    const f=obj.frame;
    const id=[obj.texture.key,f.name,obj.x,obj.y].join('/');
    if (drawn.has(id)) continue;
    drawn.add(id);
    ctx.save();
    ctx.translate(obj.x,obj.y);
    ctx.rotate(obj.rotation);
    ctx.scale(obj.scaleX,obj.scaleY);
    ctx.drawImage(f.source.image as CanvasImageSource,f.cutX,f.cutY,f.cutWidth,f.cutHeight,
      -obj.displayOriginX,-obj.displayOriginY,obj.width,obj.height);
    ctx.restore();
  }
  return canvas;
}
