import Phaser from 'phaser';
import type { Facing } from '../../domain/movement';
import type { Point } from '../../domain/geometry';
import { settings } from '../../content/prototype-settings';

export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  constructor(private readonly scene: Phaser.Scene) {
    scene.textures.get('milo.base').setFilter(Phaser.Textures.FilterMode.NEAREST);
    scene.textures.get('milo.idle').setFilter(Phaser.Textures.FilterMode.NEAREST);
    for (const [row, facing] of ['south', 'east', 'north', 'west'].entries()) {
      for (const action of ['idle', 'walk'] as const) {
        const key = `milo.base.${action}.${facing}`;
        if (!scene.anims.exists(key)) scene.anims.create({ key,
          // Les poses d'attente de la v2 diffèrent des originales validées.
          frames: action === 'idle'
            ? scene.anims.generateFrameNumbers('milo.idle', { start: row * 8, end: row * 8 + 1 })
            : scene.anims.generateFrameNumbers('milo.base', { start: row * 10 + 2, end: row * 10 + 9 }),
          frameRate: action === 'walk' ? settings.milo.walkFps : settings.milo.idleFps, repeat: -1 });
      }
    }
    this.sprite = scene.add.sprite(0, 0, 'milo.idle', 0).setOrigin(0.5, 0.9).setScale(settings.milo.scale);
  }
  update(position: Point, facing: Facing, moving: boolean): void {
    this.sprite.play(`milo.base.${moving ? 'walk' : 'idle'}.${facing}`, true);
    this.sprite.setPosition(position.x, position.y).setDepth(position.y);
    this.scene.game.canvas.dataset.miloAnimation = this.sprite.anims.currentAnim?.key;
    this.scene.game.canvas.dataset.miloFrame = String(this.sprite.frame.name);
  }
}
