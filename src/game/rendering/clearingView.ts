import Phaser from 'phaser';
import { cullScenery } from './scenery';
import { clearingWorld, clearingObjects, clearingFrame } from '../../content/maps/clearing';
import { tileSize } from '../../content/maps/erables';

export function drawClearing(scene: Phaser.Scene) {
  const data = Array.from({ length: clearingWorld.height / tileSize }, (_, y) =>
    Array.from({ length: clearingWorld.width / tileSize }, (_, x) => clearingFrame(x, y)));
  scene.textures.get('terrain').setFilter(Phaser.Textures.FilterMode.NEAREST);
  const map = scene.make.tilemap({ data, tileWidth: tileSize, tileHeight: tileSize });
  const tiles = map.addTilesetImage('terrain', 'terrain', tileSize, tileSize, 0, 0, 0)!;
  map.createLayer(0, tiles, 0, 0)!.setDepth(-1);
  const scenery = clearingObjects.map(({ key, frame, x, y, anchorX, anchorY, depth }) => {
    const image = scene.add.image(x, y, key, frame);
    image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return image.setOrigin(anchorX / image.width, anchorY / image.height).setDepth(depth);
  });
  cullScenery(scene.cameras.main, scenery);
}
