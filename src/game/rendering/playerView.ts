import poses from '../../../art/incoming/phase4d/manifest.json';
import type { Food } from '../../content/food';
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
  private meal: { id: Food; elapsed: number; facing: Facing; sound: () => void; played: boolean } | undefined;
  private held?: Phaser.GameObjects.Image;
  private rest: { bed: boolean; point: Point; depth: number; time: number; rising: boolean } | undefined;
  get resting() { return !!this.rest; }
  get eating() { return !!this.meal; }
  get canEat() { return !this.action && !this.meal && !this.rest?.bed && !this.rest?.rising; }

  settle(id: keyof typeof poses.furnitureAnchorsPx, corner: Point, depth: number) {
    const anchor = poses.furnitureAnchorsPx[id];
    const [x, y] = 'seat' in anchor ? anchor.seat : anchor.pillow;
    this.rest = { bed: id === 'bed', point: { x: corner.x + x!, y: corner.y + y! }, depth, time: 0, rising: false };
  }

  rise() {
    if (!this.rest || this.rest.rising || this.meal) return;
    this.rest.rising = true;
    this.rest.time = 0;
  }

  eat(id: Food, facing: Facing, sound: () => void) {
    this.meal = { id, facing, elapsed: 0, sound, played: false };
    this.held = this.scene.add.image(0, 0, 'meal.' + id).setDisplaySize(16, 16).setVisible(false);
    this.held.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  advancePose(ms: number) {
    const rest = this.rest;
    if (this.meal) {
      this.meal.elapsed += ms;
      const sheet = this.meal.id === 'apple-juice' ? poses.animations.drink : poses.animations.eat;
      if (this.meal.elapsed >= sheet.durationsMs.reduce((a, b) => a + b)) {
        this.held?.destroy();
        this.meal = undefined;
      }
    } else if (rest) rest.time += ms;
  }

  private pose(position: Point) {
    const rest = this.rest, meal = this.meal;
    if (!rest && !meal) return false;
    const action = meal?.id === 'apple-juice' ? 'drink' : 'eat';
    const name = meal ? (rest ? action === 'drink' ? 'sit-drink' : 'sit-eat' : action) : rest?.bed ? 'lie' : 'sit';
    const sheet = poses.animations[name];
    let time = meal?.elapsed ?? rest!.time;
    const sequence = rest?.rising ? (rest.bed ? poses.animations.lie.wakeFrames : poses.animations.sit.reverseFrames)
      : sheet.durationsMs.map((_, i) => i);
    let frame = sequence.find(i => {
      time -= sheet.durationsMs[i]!;
      return time < 0;
    });
    if (frame === undefined && rest?.rising) { this.rest = undefined; return false; }
    frame ??= name === 'lie' ? poses.animations.lie.holdFrame :
      time % 3400 > 3250 ? poses.animations.sit.blinkFrame : poses.animations.sit.holdFrame;
    const facing = rest ? 'south' : meal!.facing;
    const key = 'milo.base.' + name;
    const anchor = rest ? rest.bed ? poses.animations.lie.sleepHeadAnchorPx : poses.animations.sit.seatAnchorPx : poses.footAnchorPx;
    const point = rest?.point ?? position;
    // Les pieds restent sur une case libre. Seul le rendu rejoint le siège ou l’oreiller.
    const progress = !rest || meal ? 1 : Math.min(1, frame / (rest.bed
      ? poses.animations.lie.holdFrame : poses.animations.sit.holdFrame));
    const x = position.x + (point.x - anchor[0]! + poses.footAnchorPx[0]! - position.x) * progress;
    const y = position.y + (point.y - anchor[1]! + poses.footAnchorPx[1]! - position.y) * progress;
    this.sprite.stop().setTexture(key, poses.directionOrder.indexOf(facing) * sheet.columns + frame)
      .setPosition(x, y).setDepth(rest?.depth ?? position.y);
    this.sprite.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.scene.game.canvas.dataset.miloAnimation = key + '.' + facing;
    this.scene.game.canvas.dataset.miloFrame = String(this.sprite.frame.name);
    if (meal && 'itemHandAnchorPx' in sheet) {
      const hand = sheet.itemHandAnchorPx;
      const offset = (Array.isArray(hand) ? hand : hand[facing])[frame];
      this.held!.setVisible(!!offset && sheet.itemVisibleFrames.includes(frame));
      if (offset) this.held!.setPosition(point.x + offset[0]! - anchor[0]!, point.y + offset[1]! - anchor[1]!)
        .setDepth(this.sprite.depth + 0.1);
      if (!meal.played && frame >= sheet.consumeFrame) {
        meal.played = true;
        meal.sound();
        const star = this.scene.add.text(x + 18, y - 58, '✦', { color: '#fff2a3', fontSize: '22px' }).setDepth(5000);
        this.scene.tweens.add({ targets: star, y: y - 86, alpha: 0, duration: 480, onComplete: () => star.destroy() });
      }
    }
    return true;
  }

  private action: { rate: number; tool: Tool; facing: Facing; elapsed: number; impact?: () => void } | undefined;
  get usingTool(): boolean { return !!this.action || !!this.meal; }

  use(tool: Tool, facing: Facing, impact: () => void, rate = 1): void {
    this.sprite.stop();
    this.action = { rate, tool, facing, elapsed: 0, impact };
    this.advanceTool(0);
  }

  advanceTool(ms: number): void {
    const action = this.action;
    if (!action) return;
    const animation = kit.animations[action.tool];
    action.elapsed += ms * action.rate;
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
    if (this.action || this.pose(position)) return;
    this.sprite.play(`milo.base.${moving ? 'walk' : 'idle'}.${facing}`, true);
    this.sprite.setPosition(position.x, position.y).setDepth(position.y);
    this.scene.game.canvas.dataset.miloAnimation = this.sprite.anims.currentAnim?.key;
    this.scene.game.canvas.dataset.miloFrame = String(this.sprite.frame.name);
  }
}
