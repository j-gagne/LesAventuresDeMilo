import { gardenGate } from '../../../art/incoming/phase4d/manifest.json';
import { resourceAt } from '../../content/harvest';
import Phaser from 'phaser';
import { cullScenery } from './scenery';
import { tileSize } from '../../content/maps/erables';
import { columns, rows, villageFrame, waterFrames } from '../../content/maps/erables-terrain';
import { villageObjects } from '../../content/maps/erables-village';

// Le passage reste planifiable. La porte finit sa course avant que Milo atteigne le seuil.
export function advanceGate(image: Phaser.GameObjects.Image, x: number, y: number, ms: number) {
  const near = Math.abs(x - image.x) < 132 && Math.abs(y - image.y) < 140;
  const t = Phaser.Math.Clamp((image.getData('elapsed') ?? 0) + (near ? ms : -ms), 0, gardenGate.durationMs);
  image.setData('elapsed', t);
  image.setFrame(gardenGate.openFrames[Math.round(t / gardenGate.durationMs * (gardenGate.columns - 1))]!);
}

export function drawVillage(scene: Phaser.Scene): void {
  drawGround(scene, 'village.tiles', columns, rows, villageFrame);
  drawScenery(scene, villageObjects.filter(place => !resourceAt(place)));
}

export function drawGround(scene: Phaser.Scene, key: string, width: number, height: number, frameAt: typeof villageFrame, beach?: string) {
  // Un seul petit atlas pour la couche de sol. Phaser écarte les tuiles hors champ.
  const atlas = document.createElement('canvas');
  atlas.width = 7 * tileSize;
  atlas.height = (beach ? 11 : 6) * tileSize;
  const ctx = atlas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const source = (key: string) => scene.textures.get(key).getSourceImage() as HTMLImageElement;
  ctx.drawImage(source('terrain'), 0, 0);
  waterFrames.forEach((key, index) => {
    const frame = 21 + index;
    ctx.drawImage(source('ext.' + key), frame % 7 * tileSize, Math.floor(frame / 7) * tileSize);
  });
  if (beach) ctx.drawImage(source(beach), 0, 6 * tileSize);
  scene.textures.addCanvas(key, atlas)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const data = Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => frameAt(x, y)));
  const map = scene.make.tilemap({ data, tileWidth: tileSize, tileHeight: tileSize });
  const tiles = map.addTilesetImage(key, key, tileSize, tileSize, 0, 0, 0)!;
  map.createLayer(0, tiles, 0, 0)!.setDepth(-1).setName('local-ground').setData({key,frameAt});

}

export function drawScenery(scene: Phaser.Scene, objects: readonly (typeof villageObjects[number] & { frame?: number })[]) {
  const scenery: Phaser.GameObjects.Image[] = [];
  for (const place of objects) {
    const { key, x, y, anchorX, anchorY, depth } = place;
    const gate = key === 'ext.gate.closed';
    const image = gate ? scene.add.image(x, y, 'garden.gate', 0) : scene.add.image(x, y, key, place.frame);
    scenery.push(image);
    if (gate) image.setName('garden-gate');
    image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    image.setOrigin(anchorX / image.width, anchorY / image.height).setDepth(depth);
    if (key === 'ext.bridge.wood') {
      // La lisse avant passe au premier plan, le tablier reste sous les pieds.
      const rail = scene.add.image(x, y, key).setOrigin(image.originX, image.originY);
      rail.setCrop(0, 67, image.width, image.height - 67).setDepth(y);
      scenery.push(rail);
    }
  }
  cullScenery(scene.cameras.main, scenery);
}
