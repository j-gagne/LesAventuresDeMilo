import type Phaser from 'phaser';
import type { Facing } from '../../domain/movement';
import type { Point } from '../../domain/geometry';
import { settings } from '../../content/prototype-settings';

/** Dessins géométriques originaux TEMPORAIRES. À remplacer par les assets de 1B. */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Image;
  constructor(scene: Phaser.Scene) {
    const { width, height } = settings.placeholder;
    for (const facing of ['north', 'south', 'east', 'west'] as const) {
      const key = `placeholder-milo-${facing}`;
      if (scene.textures.exists(key)) continue;
      const art = scene.add.graphics();
      art.fillStyle(0x1d3437).fillRoundedRect(5, height - 9, 8, 8, 2).fillRoundedRect(width - 13, height - 9, 8, 8, 2);
      art.fillStyle(0x728358).fillRoundedRect(5, height - 19, width - 10, 12, 3);
      art.fillStyle(0xf4dbab).fillRoundedRect(2, 15, width - 4, height - 29, 5);
      art.fillStyle(0x8d6342).fillRect(3, 22, width - 6, 3).fillRect(3, 29, width - 6, 3);
      art.fillStyle(0xf3bf86).fillCircle(width / 2, 10, 10);
      art.fillStyle(0x694731).fillRoundedRect(5, 0, width - 10, facing === 'north' ? 18 : 7, 4);
      art.fillStyle(0x20313e);
      if (facing === 'south') art.fillRect(10, 10, 3, 3).fillRect(18, 10, 3, 3);
      if (facing === 'east') art.fillRect(21, 10, 3, 3);
      if (facing === 'west') art.fillRect(6, 10, 3, 3);
      art.generateTexture(key, width, height);
      art.destroy();
    }
    this.sprite = scene.add.image(0, 0, 'placeholder-milo-south').setOrigin(0.5, 1);
  }
  update(position: Point, facing: Facing, moving: boolean, time: number): void {
    this.sprite.setTexture(`placeholder-milo-${facing}`);
    this.sprite.setPosition(position.x, position.y);
    this.sprite.setScale(1, moving ? 1 + Math.sin(time / 85) * 0.025 : 1);
    this.sprite.setDepth(position.y);
  }
}
