import Phaser from 'phaser';
import type { Adventure } from '../../ui/adventure';
import { educationGlow } from '../rendering/educationGlow';
import { chestAnchor, chestArt, chestImage, extensionImages } from '../../content/maps/erables-village';
import { assetUrl } from '../../platform/assetUrl';
import { settings } from '../../content/prototype-settings';
import { approach, available, checkpoint, type Chest } from '../../domain/chests';
import { canTravel } from '../../domain/collisions';
import { distance, type Point, type World } from '../../domain/geometry';
import type { Save } from '../../domain/inventory';
import type { SaveRepository } from '../../services/saveRepository';
import { Treasure } from '../../ui/treasure';

export class Chests {
  private readonly button = document.querySelector<HTMLButtonElement>('#open-chest')!;
  private readonly abort = new AbortController();
  private readonly treasure: Treasure;
  private readonly stars = new Map<Chest, Phaser.GameObjects.Graphics>();
  private readonly images = new Map<Chest, Phaser.GameObjects.Image>();
  private state?: Save;
  private near: Chest | undefined;
  private target: Chest | undefined;
  private elapsed = 0;
  private savedMs = 0;
  private nextDue = Infinity;
  private saving = false;
  private busy = false;
  get pending() { return this.busy; }

  constructor(scene: Phaser.Scene, private readonly world: World, definitions: Chest[],
    private readonly repository: SaveRepository, pause: (open: boolean) => void,
    private readonly apply: (state: Save) => void, private readonly notify: (message: string) => void, private readonly adventure: Adventure) {
    this.treasure = new Treasure(pause);
    for (const chest of definitions) {
      const image = scene.add.image(chest.x, chest.y, chestArt[chest.kind][0]);
      this.stars.set(chest, educationGlow(scene, chest, 53));
      this.images.set(chest, image.setDepth(chest.y).setVisible(false));
    }
    const options = { signal: this.abort.signal };
    const open = () => {
      if (!this.near) return;
      this.treasure.unlock();
      void this.open(this.near);
    };
    this.button.addEventListener('click', open, options);
    this.button.addEventListener('pointerup', e => { if (e.pointerType === 'touch') open(); }, options);
    window.addEventListener('keydown', e => {
      if (e.code === 'KeyC' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) open();
    }, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) void this.flush(); }, options);
    window.addEventListener('pagehide', () => void this.flush(), options);
  }

  private source(chest: Chest): string {
    // Les URL temporaires des textures Phaser peuvent déjà être révoquées.
    const key = this.images.get(chest)!.texture.key;
    const [, file] = key === chestImage[0] ? chestImage : extensionImages.find(([id]) => id === key)!;
    return assetUrl('assets/erables/' + file, import.meta.env.BASE_URL);
  }

  get activeMs(): number { return Math.floor(this.elapsed); }

  sync(state: Save): void {
    this.elapsed = Math.max(this.elapsed, state.activeMs);
    this.savedMs = state.activeMs;
    this.state = checkpoint(state, this.elapsed);
    this.nextDue = Infinity;
    for (const due of Object.values(state.powers ?? {})) {
      if (due > state.activeMs) this.nextDue = Math.min(this.nextDue, due);
    }
    for (const { due } of Object.values(state.harvest ?? {})) {
      if (due > state.activeMs) this.nextDue = Math.min(this.nextDue, due);
    }
    for (const [chest, image] of this.images) {
      const closed = available(this.state, chest);
      this.stars.get(chest)!.setVisible(closed && !!state.adventure?.flags[chest.id]);
      const due = state.chests[chest.id];
      if (!closed && typeof due === 'number') this.nextDue = Math.min(this.nextDue, due);
      const key = chestArt[chest.kind][closed ? 0 : 1];
      const anchor = chestAnchor(key);
      image.setTexture(key).setOrigin(anchor.x / image.width, anchor.y / image.height).setVisible(true);
      image.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }

  // Le maximum des horloges évite de compter deux fois le temps des onglets simultanés.
  async flush(): Promise<void> {
    if (this.saving || this.busy || Math.floor(this.elapsed) <= this.savedMs) return;
    this.saving = true;
    const elapsed = this.elapsed;
    try {
      const saved = await this.repository.update(state => checkpoint(state, elapsed));
      if (!this.abort.signal.aborted) this.apply(saved);
    } catch {
      this.notify('Temps de jeu non sauvegardé. Réessaie après avoir rechargé la page.');
      this.nextDue = Infinity;
    } finally { this.saving = false; }
  }

  cancel(): void { this.target = undefined; }

  select(point: Point): Point | undefined {
    if (this.busy || !this.state) return;
    for (const [chest, image] of this.images) {
      if (!available(this.state, chest) || Math.abs(point.x - chest.x) > image.width / 2 + 5 ||
          point.y > chest.y + 6 || point.y < chest.y - image.height) continue;
      this.treasure.unlock();
      this.target = chest;
      return approach(chest);
    }
  }

  detect(player: Point, radius: number): string {
    let nearest: Chest | undefined;
    if (this.state && radius) for (const chest of this.images.keys()) {
      const d = distance(player, chest);
      if (d <= radius && available(this.state, chest)) { nearest = chest; radius = d; }
    }
    if (!nearest) return '';
    const angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
    return 'Coffre ' + '→↘↓↙←↖↑↗'[(Math.round(angle * 4 / Math.PI) + 8) % 8];
  }

  tick(ms: number): void {
    if (!this.state || this.busy) return;
    if (this.nextDue !== Infinity) {
      this.elapsed += ms;
      if (this.elapsed >= this.nextDue || this.elapsed - this.savedMs >= 5000) void this.flush();
    }
  }

  update(player: Point, moving: boolean, ms: number): void {
    if (!this.state || this.busy) return;
    this.tick(ms);
    let closest: Chest | undefined;
    let range = 95;
    for (const chest of this.images.keys()) {
      if (!available(this.state, chest)) continue;
      const d = distance(player, chest);
      if (d > range || !canTravel(player, approach(chest), this.world, settings.footprint)) continue;
      if (chest === this.target && distance(player, approach(chest)) <= 12) {
        void this.open(chest);
        return;
      }
      closest = chest;
      range = d;
    }
    if (!moving) this.cancel();
    if (closest === this.near) return;
    this.near = closest;
    this.button.hidden = !closest;
    if (closest) this.button.querySelector('img')!.src = this.source(closest);
  }

  private async open(chest: Chest): Promise<void> {
    if (this.busy || !this.state || !available(this.state, chest) || document.querySelector('dialog[open]')) return;
    const closed = this.source(chest);
    this.busy = true;
    this.near = this.target = undefined;
    this.button.hidden = true;
    this.treasure.begin();
    try {
      const result = await this.adventure.run(this.state, { chest }, this.elapsed);
      if (this.abort.signal.aborted) return;
      this.apply(result.save);
      if (result.rewards) this.treasure.reveal({ ...chest, rewards: result.rewards }, closed, this.source(chest));
      else this.treasure.close();
    } catch {
      if (!this.abort.signal.aborted) {
        this.treasure.close();
        this.notify('Impossible de sauvegarder. Le coffre reste fermé. Réessaie.');
      }
      return;
    } finally { this.busy = false; }
  }

  destroy(): void {
    void this.flush();
    this.abort.abort();
    this.button.hidden = true;
    this.treasure.destroy();
  }
}
