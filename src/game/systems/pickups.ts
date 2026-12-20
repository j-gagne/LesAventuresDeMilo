import { Tools } from './tools';
import type { Movement } from '../../domain/movement';
import type { PlayerView } from '../rendering/playerView';
import { Chests } from './chests';
import { erablesChests } from '../../content/erables-chests';
import Phaser from 'phaser';
import { items } from '../../content/catalog';
import { settings } from '../../content/prototype-settings';
import { canTravel } from '../../domain/collisions';
import { distance, type Point, type World } from '../../domain/geometry';
import { collect, type Pickup, type Save } from '../../domain/inventory';
import type { SaveRepository } from '../../services/saveRepository';
import { Bag, icon } from '../../ui/bag';

export function pickupIcon(pickup: Pickup) {
  return pickup.item === 'coin' && pickup.quantity > 1 ? 'coin-stack' : pickup.item;
}

export class Pickups {
  private readonly bag: Bag;
  private readonly tools: Tools;
  private readonly chests: Chests;
  private readonly button = document.querySelector<HTMLButtonElement>('#gather')!;
  private readonly feedback = document.querySelector<HTMLElement>('#pickup-feedback')!;
  private readonly abort = new AbortController();
  private readonly sprites = new Map<Pickup, Phaser.GameObjects.Container>();
  private timer = 0;
  private busy = false;
  private near: Pickup | undefined;
  private target: Pickup | undefined;

  constructor(scene: Phaser.Scene, private readonly world: World, pickups: Pickup[],
    private readonly repository: SaveRepository, player: PlayerView, movement: Movement, pause: (open: boolean) => void) {
    this.bag = new Bag(pause);
    this.chests = new Chests(scene, world, erablesChests, repository, pause,
      save => this.apply(save), message => this.notify(message, true));
    this.tools = new Tools(scene, world, repository, player, movement, () => this.chests.activeMs,
      save => this.apply(save), (message, error) => this.notify(message, error));
    const options = { signal: this.abort.signal };
    const gather = () => { if (this.near) void this.take(this.near); };
    this.button.addEventListener('click', gather, options);
    this.button.addEventListener('pointerup', e => { if (e.pointerType === 'touch') gather(); }, options);
    window.addEventListener('keydown', e => {
      if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) gather();
    }, options);
    for (const pickup of pickups) {
      const glow = scene.add.graphics();
      glow.fillStyle(0xffef95, 0.48).fillCircle(0, 0, 20);
      glow.lineStyle(2, 0xfff6bf).strokeCircle(0, 0, 20);
      glow.fillStyle(0xfff6bf).fillRect(14, -26, 3, 11).fillRect(10, -22, 11, 3);
      const image = scene.add.image(0, 0, 'pick.' + pickupIcon(pickup)).setScale(0.5);
      image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      const sprite = scene.add.container(pickup.x, pickup.y, [glow, image]).setDepth(3).setVisible(false);
      this.sprites.set(pickup, sprite);
    }
    void this.restore();
  }

  private async restore(): Promise<void> {
    try {
      const save = await this.repository.load();
      if (!this.abort.signal.aborted) this.apply(save);
    } catch {
      this.notify('Sauvegarde inaccessible. Recharge la page pour réessayer.', true);
    }
  }

  apply(save: Save): void {
    this.bag.sync(save);
    this.chests.sync(save);
    this.tools.sync(save);
    for (const [pickup, sprite] of this.sprites) sprite.setVisible(!save.collected.includes(pickup.id));
  }

  private notify(message: string, error = false): void {
    if (this.abort.signal.aborted) return;
    clearTimeout(this.timer);
    this.feedback.textContent = message;
    this.feedback.hidden = false;
    if (!error) this.timer = window.setTimeout(() => { this.feedback.hidden = true; }, 2000);
  }

  private async take(pickup: Pickup): Promise<void> {
    if (this.busy || document.querySelector('dialog[open]') || !this.sprites.get(pickup)?.visible) return;
    this.busy = true;
    this.button.hidden = true;
    this.near = this.target = undefined;
    try {
      let added = false;
      const save = await this.repository.update(current => {
        const next = collect(current, pickup);
        added = next !== current;
        return next;
      });
      if (this.abort.signal.aborted) return;
      this.apply(save);
      this.notify(added ? '+' + pickup.quantity + ' · ' + items.get(pickup.item)!.name : 'Déjà ramassé !');
    } catch {
      this.notify('Impossible de sauvegarder. L’objet reste ici. Réessaie.', true);
    } finally { this.busy = false; }
  }

  gift(id: string, dialog: HTMLDialogElement): void { void this.tools.gift(id, dialog); }

  cancel(): void { this.tools.cancel(); this.target = undefined; this.chests.cancel(); }

  select(point: Point): Point | undefined {
    const approach = this.chests.select(point);
    if (approach) return approach;
    this.target = undefined;
    if (!this.busy) for (const [pickup, sprite] of this.sprites) {
      if (sprite.visible && distance(pickup, point) <= 26) {
        this.target = pickup;
        break;
      }
    }
    return this.target ?? this.tools.select(point);
  }

  tickIndoor(ms: number): void { this.chests.tick(ms); }

  update(player: Point, moving: boolean, ms: number): void {
    this.chests.update(player, moving, ms);
    this.tools.update(player, moving);
    if (this.busy) return;
    let closest: Pickup | undefined;
    let radius = 88;
    for (const [pickup, sprite] of this.sprites) {
      if (!sprite.visible) continue;
      const d = distance(player, pickup);
      if (d > 88 || !canTravel(player, pickup, this.world, settings.footprint)) continue;
      if (pickup === this.target && d <= 42) { void this.take(pickup); return; }
      if (d < radius) { closest = pickup; radius = d; }
    }
    if (!moving) this.cancel();
    if (closest === this.near) return;
    this.near = closest;
    this.button.hidden = !closest;
    if (closest) {
      this.button.querySelector('img')!.src = icon(pickupIcon(closest));
      this.button.setAttribute('aria-label', 'Ramasser · ' + items.get(closest.item)!.name);
    }
  }

  destroy(): void {
    this.abort.abort();
    clearTimeout(this.timer);
    this.feedback.hidden = this.button.hidden = true;
    this.tools.destroy();
    this.chests.destroy();
    this.bag.destroy();
  }
}
