import type { Resource } from '../../content/harvest';
import type { Adventure } from '../../ui/adventure';
import { spawn, type Action } from '../../domain/adventure';
import { educationGlow } from '../rendering/educationGlow';
import { foodIds, type Powers } from '../../content/food';
import { consume, power } from '../../domain/food';
import { checkpoint } from '../../domain/chests';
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
import { type Pickup, type Save } from '../../domain/inventory';
import { startGame, type SaveRepository } from '../../services/saveRepository';
import type { Position } from '../../domain/portableSave';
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
  private readonly stars = new Map<Pickup, Phaser.GameObjects.Graphics>();
  private readonly sprites = new Map<Pickup, Phaser.GameObjects.Container>();
  private powers: Powers | undefined;
  private audio?: AudioContext;
  private readonly hud = document.createElement('div');
  private lastHud = '';
  get speed() { return 1 + power(this.powers, this.chests.activeMs, 'speed') / 100; }

  private display(position?: Point) {
    if (!this.powers) return;
    const now = this.chests.activeMs;
    const radar = position ? this.chests.detect(position, power(this.powers, now, 'radar')) : '';
    const active = foodIds.filter(id => (this.powers![id] ?? 0) > now);
    const key = active.map(id => id + Math.ceil((this.powers![id]! - now) / 1000)).join() + radar;
    if (this.lastHud === key) return;
    this.lastHud = key;
    this.hud.replaceChildren(...active.map(id => {
      const badge = document.createElement('span');
      const img = new Image();
      img.src = icon(id);
      img.alt = items.get(id)!.name;
      const seconds = Math.ceil((this.powers![id]! - now) / 1000);
      badge.append(img, Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' s');
      if (id === 'blueberry' && radar) badge.append(' ' + radar);
      return badge;
    }));
  }

  async captureTime() {
    // Le sélecteur iOS peut masquer la page. Sauver le temps avant la lecture
    // évite que visibilitychange ne périme le comparatif pendant la sélection.
    await this.chests.flush();
    return this.chests.activeMs;
  }

  private timer = 0;
  private busy = false;
  private restored = false;
  get canLeave() { return this.restored && !this.busy && !this.chests.pending && !this.tools.pending; }
  private near: Pickup | undefined;
  private target: Pickup | undefined;

  constructor(scene: Phaser.Scene, private readonly world: World, pickups: Pickup[],
    private readonly repository: SaveRepository, player: PlayerView, movement: Movement, motion: () => Movement,
    private readonly syncHome: (s: Save) => void, pause: (open: boolean) => void, private readonly adventure: Adventure,
    private readonly resume: (position: Position) => void, resources?: Resource[]) {
    this.hud.id = 'powers';
    document.body.append(this.hud);
    this.bag = new Bag(pause, () => player.canEat && !document.body.classList.contains('decorating'), async (id, expected) => {
      try {
        this.audio ??= new AudioContext();
        void this.audio.resume().catch(() => {});
      } catch { /* Le son est facultatif. */ }
      let done = false;
      const save = await repository.update(current => {
        const latest = checkpoint(current, this.chests.activeMs);
        const next = consume(latest, id, expected);
        done = next !== latest;
        return next;
      });
      if (this.abort.signal.aborted) return false;
      this.apply(save);
      if (done) player.eat(id, motion().facing, () => {
        const audio = this.audio;
        if (!audio || audio.state !== 'running') return;
        const tone = audio.createOscillator(), gain = audio.createGain();
        const drink = id === 'apple-juice';
        tone.type = drink ? 'sine' : 'triangle';
        tone.frequency.value = drink ? 290 : 670;
        tone.frequency.exponentialRampToValueAtTime(drink ? 560 : 130, audio.currentTime + 0.14);
        gain.gain.setValueAtTime(0.07, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.21);
        tone.connect(gain).connect(audio.destination);
        tone.start();
        tone.stop(audio.currentTime + 0.22);
      });
      return done;
    });
    const chests = resources ? [] : erablesChests;
    this.chests = new Chests(scene, world, chests, repository, pause,
      save => this.apply(save), message => this.notify(message, true), adventure);
    this.tools = new Tools(scene, world, repository, player, movement, () => this.chests.activeMs,
      save => this.apply(save), (message, error) => this.notify(message, error), adventure, resources);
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
      this.stars.set(pickup, educationGlow(scene, pickup, 34));
      this.sprites.set(pickup, sprite);
    }
    void this.restore(chests);
  }

  private async restore(chests: typeof erablesChests): Promise<void> {
    try {
      const actions: Action[] = [...this.tools.resources(), ...chests.map(chest => ({ chest })),
        ...Array.from(this.sprites.keys(), pickup => ({ pickup }))];
      const { game, position } = await startGame(current => spawn(current, actions));
      if (this.abort.signal.aborted) return;
      this.apply(game);
      if (position) this.resume(position);
      this.restored = true;
    } catch {
      this.notify('Sauvegarde inaccessible. Recharge la page pour réessayer.', true);
    }
  }

  apply(save: Save): void {
    this.syncHome(save);
    this.powers = save.powers;
    this.bag.sync(save);
    this.chests.sync(save);
    this.tools.sync(save);
    for (const [pickup, sprite] of this.sprites) {
      sprite.setVisible(!save.collected.includes(pickup.id));
      this.stars.get(pickup)!.setVisible(sprite.visible && !!save.adventure?.flags[pickup.id]);
    }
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
      const result = await this.adventure.run(await this.repository.load(), { pickup }, this.chests.activeMs);
      if (this.abort.signal.aborted) return;
      this.apply(result.save);
      if (result.rewards && !result.earned) this.notify('+' + result.rewards[0]!.quantity + ' · ' + items.get(pickup.item)!.name);
    } catch {
      this.notify('Impossible de sauvegarder. L’objet reste ici. Réessaie.', true);
    } finally { this.busy = false; }
  }

  gift(id: string) { return this.tools.gift(id); }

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

  tickIndoor(ms: number): void { this.chests.tick(ms); this.display(); }

  update(player: Point, moving: boolean, ms: number): void {
    this.chests.update(player, moving, ms);
    this.display(player);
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
    this.hud.remove();
    void this.audio?.close().catch(() => {});
    this.bag.destroy();
  }
}
