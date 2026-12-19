import kit from '../../../art/incoming/outils/animations/manifest.json';
import type { Tool } from '../../content/harvest';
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
  // Les planches incluent la tenue. La clé de texture identifie la variante de Milo.
  private action: { tool: Tool; facing: Facing; elapsed: number; impact?: () => void } | undefined;
  get usingTool(): boolean { return !!this.action; }

  use(tool: Tool, facing: Facing, impact: () => void): void {
    this.sprite.stop();
    this.action = { tool, facing, elapsed: 0, impact };
    this.advanceTool(0);
  }

  advanceTool(ms: number): void {
    const action = this.action;
    if (!action) return;
    const animation = kit.animations[action.tool];
    action.elapsed += ms;
    const frame = Math.floor(action.elapsed * animation.fpsSuggested / 1000);
    if (frame >= animation.impactFrameIndex && action.impact) {
      action.impact();
      delete action.impact;
    }
    if (frame >= animation.columns) {
      this.action = undefined;
      this.sprite.setOrigin(0.5, 0.9);
      return;
    }
    const key = 'milo.base.' + action.tool;
    this.sprite.setTexture(key, animation.framesByDirection[action.facing][frame]!)
      .setOrigin(kit.originNormalized[0]!, kit.originNormalized[1]!);
    this.sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.scene.game.canvas.dataset.miloAnimation = key + '.' + action.facing;
    this.scene.game.canvas.dataset.miloFrame = String(this.sprite.frame.name);
  }

  update(position: Point, facing: Facing, moving: boolean): void {
    if (this.action) return;
    this.sprite.play(`milo.base.${moving ? 'walk' : 'idle'}.${facing}`, true);
    this.sprite.setPosition(position.x, position.y).setDepth(position.y);
    this.scene.game.canvas.dataset.miloAnimation = this.sprite.anims.currentAnim?.key;
    this.scene.game.canvas.dataset.miloFrame = String(this.sprite.frame.name);
  }
}
