import { educationGlow } from './educationGlow';
import Phaser from 'phaser';
import kit from '../../../art/incoming/outils/resources/manifest.json';
import { chestAnchor } from '../../content/maps/erables-village';
import type { Resource } from '../../content/harvest';
import type { Save } from '../../domain/inventory';
import { stage } from '../../domain/harvest';
import type { Point } from '../../domain/geometry';

const anchors = new Map(kit.assets.map(asset => [asset.id, asset.anchorPx]));

function texture(image: Phaser.GameObjects.Image, key: string, original?: Resource): void {
  image.setTexture(key);
  image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const anchor = anchors.get(key);
  const point = anchor ? { x: anchor[0]!, y: anchor[1]! } :
    original?.key === key ? { x: original.anchorX, y: original.anchorY } : chestAnchor(key);
  image.setOrigin(point.x / image.width, point.y / image.height);
}

export class ResourceView {
  private readonly stars: Phaser.GameObjects.Graphics;
  private readonly image: Phaser.GameObjects.Image;
  private readonly soil?: Phaser.GameObjects.Image;
  private readonly drops?: Phaser.GameObjects.Graphics;
  private readonly cracks?: Phaser.GameObjects.Image;

  constructor(private readonly scene: Phaser.Scene, readonly data: Resource) {
    const { x, y, key, tool } = data;
    this.stars = educationGlow(scene, data, tool === 'axe' ? 88 : 48);
    if (tool === 'watering-can') {
      this.soil = scene.add.image(x, y, 'ext.soil.patch').setDepth(2);
      this.drops = scene.add.graphics().setPosition(x, y).setDepth(y + 1).setVisible(false);
      for (const [dx, dy] of [[-13, -8], [5, -4], [15, -14]] as const) {
        this.drops.fillStyle(0x51c7ff).fillTriangle(dx, dy - 6, dx - 3, dy, dx + 3, dy)
          .fillCircle(dx, dy, 3).fillStyle(0xe0fbff).fillRect(dx - 1, dy - 2, 2, 2);
      }
    }
    this.image = scene.add.image(x, y, key).setDepth(y);
    texture(this.image, key, data);
    if (tool === 'pickaxe') {
      this.cracks = scene.add.image(x, y, data.base + '.cracked').setDepth(y).setVisible(false);
      texture(this.cracks, data.base + '.cracked');
    }
  }

  sync(save: Save): void {
    const r = this.data;
    const state = stage(save, r);
    this.stars.setVisible(!!save.adventure?.flags[r.id] && state !== 'waiting' && (!this.soil || state === 'ripe'));
    const hits = save.harvest?.[r.id]?.hits ?? 0;
    if (r.tool === 'hand') {
      if (state !== 'waiting') texture(this.image, r.key, r);
      else if (r.base === 'strawberry') texture(this.image, 'ext.strawberry.young');
      else this.image.setTexture('meadow.green-apples').setOrigin(r.anchorX / this.image.width, r.anchorY / this.image.height);
    } else if (this.soil) {
      texture(this.soil, state === 'waiting' ? 'soil.patch.wet' : 'ext.soil.patch');
      // Certaines pousses incluent déjà leur motte et masquent le sol humide.
      this.drops?.setVisible(state === 'waiting');
      if (state === 'waiting') this.image.setTint(0xffffff, 0xffffff, 0x82709e, 0x82709e);
      else this.image.clearTint();
      const young = r.base !== 'pumpkin' && r.base !== 'lettuce';
      this.image.setVisible(young || state === 'ripe');
      if (this.image.visible) texture(this.image, 'ext.' + r.base + (state === 'ripe' ? '.ripe' : '.young'));
    } else if (this.cracks) {
      texture(this.image, state === 'waiting' ? r.base + '.depleted' : r.iron ? 'rocks.iron.intact' : r.key, r);
      this.cracks.setVisible(hits > 0).setAlpha(hits === 1 ? 0.48 : 1);
    } else texture(this.image, state === 'waiting' ? r.base + '.stump' : r.key, r);
  }

  contains(point: Point): boolean {
    const image = this.image.visible ? this.image : this.soil!;
    const x = Math.floor(point.x - image.x + image.displayOriginX);
    const y = Math.floor(point.y - image.y + image.displayOriginY);
    if (Math.abs(point.x - image.x) <= 22 && Math.abs(point.y - image.y) <= 12) return true;
    if (this.soil && Math.abs(point.x - image.x) <= 33 && Math.abs(point.y - image.y + 18) <= 26) return true;
    return x >= 0 && y >= 0 && x < image.width && y < image.height &&
      !!this.scene.textures.getPixelAlpha(x, y, image.texture.key);
  }

  finish() {
    this.impact();
    const { x, y, tool } = this.data;
    if (tool === 'hand') return;
    const copy = this.scene.add.image(x, y, this.image.texture.key)
      .setOrigin(this.image.originX, this.image.originY).setDepth(y + 1);
    const tree = tool === 'axe';
    this.scene.tweens.add({ targets: copy, angle: tree ? 78 : -12, y: y + (tree ? 6 : -12),
      scale: tree ? 1 : 0.25, alpha: 0, duration: tree ? 560 : 340, ease: 'Quad.easeIn',
      onComplete: () => copy.destroy() });
  }

  impact(): void {
    const { x, y, tool } = this.data;
    const color = tool === 'axe' ? 0xffcd72 : tool === 'pickaxe' ? 0xfff7bb : 0x72e7ff;
    for (let i = -2; i <= 2; i++) {
      const dot = this.scene.add.circle(x, y - 18, 3, color).setDepth(y + 100);
      this.scene.tweens.add({ targets: dot, x: x + i * 14, y: y - 54 + i * i * 6, alpha: 0,
        duration: 340, onComplete: () => dot.destroy() });
    }
  }
}
