import Phaser from 'phaser';
import { decorations, erablesWorld, landmarks, offset, terrainFrame, tileSize } from '../../content/maps/erables';

export const erablesImages: [string, string][] = [
  ['terrain', 'terrain-atlas.png'],
  ['maple.autumn', 'objects/maple.autumn.png'],
  ['cottage.green', 'objects/cottage.green.png'],
  ...Object.keys(decorations).map((key): [string, string] => [key, 'decor/' + key + '.png']),
];

export function drawErables(scene: Phaser.Scene): void {
  // Une seule composition à taille native. Aucune jonction de tuiles au défilement.
  const ground = document.createElement('canvas');
  ground.width = erablesWorld.width;
  ground.height = erablesWorld.height;
  const context = ground.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  const source = (key: string) => scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const atlas = source('terrain');
  const columns = atlas.width / tileSize;
  for (let y = 0; y < ground.height; y += tileSize) {
    for (let x = 0; x < ground.width; x += tileSize) {
      const frame = terrainFrame((x - offset.x) / tileSize, (y - offset.y) / tileSize);
      context.drawImage(atlas, frame % columns * tileSize, Math.floor(frame / columns) * tileSize,
        tileSize, tileSize, x, y, tileSize, tileSize);
    }
  }
  for (const [key, placements] of Object.entries(decorations)) {
    const image = source(key);
    for (const [x, y] of placements) context.drawImage(image, offset.x + x, offset.y + y);
  }
  scene.textures.addCanvas('erables.ground', ground)!.setFilter(Phaser.Textures.FilterMode.NEAREST);
  scene.add.image(0, 0, 'erables.ground').setOrigin(0);

  // Même axe de profondeur que les pieds de Milo dans PlayerView.
  for (const { key, x, y, anchorX, anchorY } of landmarks) {
    const image = scene.add.image(offset.x + x, offset.y + y, key);
    image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    image.setOrigin(anchorX / image.width, anchorY / image.height).setDepth(image.y);
  }
}
