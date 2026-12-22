import Phaser from 'phaser';
import { cascades } from '../../content/maps/banks';
import { tileSize } from '../../content/maps/erables';
import { cullScenery } from './scenery';

export function drawFalls(scene: Phaser.Scene, sites = cascades) {
  const camera = scene.cameras.main;
  const layers = sites.flatMap(({ x, y, scale }) => {
    const layer = (row: number, offset: number, size: number) => {
      const image = scene.add.image(x*tileSize, y*tileSize + offset*scale, 'forest.waterfall', row*4)
        .setScale(size*scale).setDepth(3+row);
      image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      return { image, row };
    };
    return [layer(0, 0, 1), layer(1, 42, 0.63)];
  });
  cullScenery(camera, layers.map(layer => layer.image));
  // Horloge commune à 8 images/s, sans animation globale ni mise à jour hors caméra.
  scene.time.addEvent({ delay: 125, loop: true, callback: () => {
    const frame = Math.floor(scene.time.now / 125) % 4;
    for (const { image, row } of layers) if (image.visible) image.setFrame(row*4 + frame);
  } });
}
