import type Phaser from 'phaser';
import { cottage, room } from '../../content/house';
import { settings } from '../../content/prototype-settings';
import { canTravel } from '../../domain/collisions';
import { distance, type Point } from '../../domain/geometry';
import { arrange, bounds, chestAccess, decorate, enterHouse, insideWorld, transfer, trial, type House, type Piece } from '../../domain/house';
import type { Save } from '../../domain/inventory';
import { Movement } from '../../domain/movement';
import { Navigation } from '../../domain/navigation';
import { localSave } from '../../services/saveRepository';
import { HouseUI } from '../../ui/house';
import { HouseView, originX } from '../rendering/houseView';
import type { PlayerView } from '../rendering/playerView';

export class Home {
  private readonly ui: HouseUI;
  private view: HouseView | undefined;
  private indoor: Movement | undefined;
  private nav!: Navigation;
  private house!: House;
  private save!: Save;
  private chests: ReturnType<typeof chestAccess> = [];
  private nearby: (Point & { piece: Piece }) | undefined;
  private opened: Piece | undefined;
  private target: 'enter' | 'exit' | (Point & { piece: Piece }) | undefined;
  private destroyed = false;
  private readonly rise = document.querySelector<HTMLButtonElement>('#rise')!;

  sync(save: Save) { this.save = save; }

  constructor(private readonly scene: Phaser.Scene, private readonly outside: Movement,
    private readonly player: PlayerView, private readonly debug: boolean,
    walkHome: () => void, private readonly pause: (active: boolean) => void,
    private readonly apply: (save: Save) => void) {
    this.rise.onclick = () => this.player.rise();
    this.ui = new HouseUI({
      go: () => { if (!player.usingTool) walkHome(); },
      exit: () => this.walk('exit'),
      chest: () => { if (this.nearby) this.walk(this.nearby); },
      close: () => { this.opened = undefined; pause(false); this.refresh(); },
      refresh: () => this.refresh(),
      save: p => this.change(p),
      transfer: (id, deposit) => void this.write(s => transfer(s, id, deposit, 1, this.house.revision)),
    }, debug);
    scene.scale.on('resize', this.fit, this);
  }

  get inside() { return !!this.indoor; }
  get motion() { return this.indoor ?? this.outside; }
  get editing() { return this.ui.editing; }

  private fit(): void { this.view?.fit(this.ui.panelWidth); }

  private refresh(): void {
    if (!this.view) return;
    this.motion.stop();
    this.cancel();
    this.fit();
    this.view.render(this.house.pieces, this.editing, this.ui.preview, this.ui.valid, this.opened);
  }

  cancel(): void {
    this.target = undefined;
    this.view?.openDoor(false);
  }

  approach(point: Point): Point | undefined {
    if (Math.abs(point.x - cottage.x) > 40 || point.y < 1730 || point.y > cottage.y) return;
    this.target = 'enter';
    return cottage;
  }

  arrive(): void {
    if (this.target !== 'enter' || this.motion.mode !== 'idle') return;
    this.cancel();
    if (distance(this.outside.position, cottage) < 10 && !this.ui.busy) void this.write(enterHouse);
  }

  private rebuild(position: Point): void {
    this.chests = chestAccess(this.house.pieces);
    this.nearby = undefined;
    const world = insideWorld(this.house.pieces);
    this.indoor = new Movement({ ...world, spawn: position }, settings.footprint, settings.movement);
    this.nav = new Navigation(world, settings.footprint, room.step);
    this.ui.sync(this.house, position);
  }

  private change(p: Piece): void {
    const position = this.motion.position;
    if (this.debug) {
      const next = arrange(this.house, p, position);
      if (next) { this.house = next; this.rebuild(position); }
    } else void this.write(save => decorate(save, p, position, this.house.revision));
  }

  enter(position: Point) {
    const home = this.save.houses![cottage.id]!;
    this.house = this.debug ? trial(home) : home;
    this.view = new HouseView(this.scene);
    this.ui.show(true);
    this.rebuild(position);
    this.renderPlayer();
  }

  private async write(change: (s: Save) => Save): Promise<void> {
    if (this.ui.busy) return;
    this.ui.busy = true;
    const entering = !this.inside;
    if (entering) this.pause(true);
    try {
      const saved = await localSave.update(change);
      if (this.destroyed) return;
      this.save = saved;
      this.apply(saved);
      const home = saved.houses![cottage.id]!;
      if (entering) {
        this.enter(room.door);
        this.scene.cameras.main.flash(320, 73, 39, 26);
      } else if (this.editing) {
        this.house = home;
        this.rebuild(this.motion.position);
      } else {
        this.house = { ...home, pieces: this.house.pieces };
        if (this.ui.open) this.ui.showStorage(saved.inventory, home.storage);
      }
    } catch { if (!this.destroyed) this.ui.error(); }
    finally {
      this.ui.busy = false;
      if (entering && !this.destroyed) this.pause(false);
    }
  }

  private leave(): void {
    this.view?.destroy();
    this.view = this.indoor = undefined;
    this.ui.show(false);
    const camera = this.scene.cameras.main;
    this.outside.facing = 'south';
    this.player.update(this.outside.position, 'south', false);
    camera.setZoom(settings.camera.zoom).setBounds(0, 0, this.outside.world.width, this.outside.world.height);
    camera.startFollow(this.player.sprite, false, settings.camera.lerp, settings.camera.lerp);
    camera.flash(320, 73, 39, 26);
  }

  walkOutside() {
    if (this.player.eating || this.ui.busy || this.editing) return false;
    this.player.rise();
    this.walk('exit');
    return true;
  }

  private walk(action: 'exit' | (Point & { piece: Piece })): void {
    const target = action === 'exit' ? room.door : action;
    if (this.editing || this.ui.busy || this.player.resting || this.player.eating) return;
    this.target = action;
    this.view?.openDoor(action === 'exit');
    this.motion.follow(this.nav.findPath(this.motion.position, target, 0));
  }

  cancelDrag() { this.ui.cancelDrag(); }
  drag(start: Point, world: Point, drop: boolean) {
    this.ui.movePiece({ x: start.x - originX, y: start.y },
      { x: world.x - originX, y: world.y - 32 / this.scene.cameras.main.zoom }, drop);
  }

  tap(world: Point): void {
    if (this.player.resting) { this.player.rise(); return; }
    const p = { x: world.x - originX, y: world.y };
    if (this.editing) { this.ui.tap(p); return; }
    this.cancel();
    if (Math.abs(p.x - room.door.x) <= 38 && p.y >= 0 && p.y <= 94) { this.walk('exit'); return; }
    for (const piece of this.house.pieces) {
      if (!piece.at || !['bed', 'chair', 'bench', 'stool'].includes(piece.id)) continue;
      const box = bounds(piece);
      if (p.x < box.x || p.x > box.x + box.width || p.y < box.y || p.y > box.y + box.height) continue;
      const route = this.nav.findPath(this.motion.position, { x: piece.at.x, y: piece.at.y + 20 }, 70);
      const end = route.path.at(-1);
      if (end) {
        this.target = { ...end, piece };
        this.motion.follow(route);
      }
      return;
    }
    for (const chest of this.chests) {
      const box = bounds(chest.piece);
      if (Math.abs(p.x - chest.x) <= 32 && p.y >= box.y && p.y <= box.y + box.height + 5) {
        this.walk(chest);
        return;
      }
    }
    this.motion.follow(this.nav.findPath(this.motion.position, p, 48));
  }

  update(ms: number): void {
    if (!this.indoor || this.editing || this.ui.open) return;
    if (this.player.resting || this.player.eating) {
      this.renderPlayer();
      return;
    }
    this.indoor.advance(ms);
    const position = this.indoor.position;
    this.ui.position(position);
    this.nearby = undefined;
    let nearest = 74;
    for (const chest of this.chests) {
      const d = distance(position, chest);
      if (d < nearest && canTravel(position, chest, this.indoor.world, settings.footprint)) {
        nearest = d;
        this.nearby = chest;
      }
    }
    this.ui.nearChest(!!this.nearby);
    if (this.target && this.indoor.mode === 'idle') {
      const target = this.target;
      this.cancel();
      if (target === 'exit' && distance(position, room.door) < 4) { this.leave(); return; }
      if (typeof target === 'object' && distance(position, target) < 4) {
        const { id, at } = target.piece;
        if (at && (id === 'chair' || id === 'bench' || id === 'stool' || id === 'bed')) {
          const box = bounds(target.piece);
          this.indoor.facing = 'south';
          this.player.settle(id, { x: originX + box.x, y: box.y }, at.y + 0.5);
          this.renderPlayer();
          return;
        }
        this.opened = target.piece;
        this.pause(true);
        this.ui.showStorage(this.save.inventory, this.house.storage);
        this.refresh();
      }
    }
    this.renderPlayer();
  }

  private renderPlayer(): void {
    const p = this.motion.renderPosition;
    this.player.update({ x: originX + p.x, y: p.y }, this.motion.facing, this.motion.moving);
    this.rise.hidden = !this.player.resting;
    document.body.classList.toggle('resting', this.player.resting);
  }

  destroy(): void {
    this.destroyed = true;
    this.rise.onclick = null;
    document.body.classList.remove('resting');
    this.scene.scale.off('resize', this.fit, this);
    this.view?.destroy();
    this.ui.destroy();
  }
}
