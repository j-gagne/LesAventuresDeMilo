import type Phaser from 'phaser';
import { items } from '../../content/catalog';
import { harvestRules, resourceAt, toolIds, tools, type Tool } from '../../content/harvest';
import { villageObjects } from '../../content/maps/erables-village';
import { settings } from '../../content/prototype-settings';
import type { Adventure } from '../../ui/adventure';
import { canTravel } from '../../domain/collisions';
import { distance, type Point, type World } from '../../domain/geometry';
import { offer, resourceApproach, stage } from '../../domain/harvest';
import type { Save } from '../../domain/inventory';
import { facingFor, type Movement } from '../../domain/movement';
import type { SaveRepository } from '../../services/saveRepository';
import { power } from '../../domain/food';
import { icon } from '../../ui/bag';
import type { PlayerView } from '../rendering/playerView';
import { ResourceView } from '../rendering/resourceView';

export class Tools {
  private readonly button = document.querySelector<HTMLButtonElement>('#tool')!;
  private readonly views: ResourceView[];
  private readonly abort = new AbortController();
  private state?: Save;
  private target: ResourceView | undefined;
  private near: ResourceView | undefined;
  private busy = false;
  private audio?: AudioContext;

  constructor(scene: Phaser.Scene, private readonly world: World, private readonly repository: SaveRepository,
    private readonly player: PlayerView, private readonly movement: Movement, private readonly clock: () => number,
    private readonly apply: (save: Save) => void, private readonly notify: (message: string, error?: boolean) => void,
    private readonly adventure: Adventure) {
    this.views = villageObjects.flatMap(place => {
      const resource = resourceAt(place);
      return resource ? [new ResourceView(scene, resource)] : [];
    }).sort((a, b) => b.data.y - a.data.y);
    const options = { signal: this.abort.signal };
    this.button.addEventListener('click', () => this.use(), options);
    this.button.addEventListener('pointerup', e => { if (e.pointerType === 'touch') this.use(); }, options);
    window.addEventListener('keydown', e => {
      if (e.code === 'KeyT' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) this.use();
    }, options);
  }

  async gift(id: string, dialog: HTMLDialogElement): Promise<void> {
    const tool = toolIds.find(key => tools[key].from === id);
    if (!tool || this.state?.inventory[tool]) return;
    const text = dialog.querySelector('p')!;
    const greeting = text.textContent;
    try {
      let added = false;
      const save = await this.repository.update(current => {
        const next = offer(current, id);
        added = next !== current;
        return next;
      });
      if (this.abort.signal.aborted) return;
      this.apply(save);
      if (added) {
        if (dialog.open && text.textContent === greeting) text.textContent = tools[tool].gift;
        else this.notify('Dans le sac · ' + items.get(tool)!.name);
      }
    } catch { this.notify('Cadeau non sauvegardé. Reparle-moi !', true); }
  }

  resources() { return this.views.map(v => ({ resource: v.data })); }

  sync(save: Save): void {
    this.state = save;
    this.near = undefined;
    this.button.hidden = true;
    for (const view of this.views) view.sync(save);
  }

  cancel(): void { this.target = undefined; }

  select(point: Point): Point | undefined {
    const view = this.views.find(v => v.contains(point));
    if (!view) return;
    this.target = view;
    return resourceApproach(view.data, this.world);
  }

  update(position: Point, moving: boolean): void {
    if (!this.state) return;
    let closest: ResourceView | undefined;
    let range = 84;
    if (!moving && !this.busy && !this.player.usingTool) {
      for (const view of this.views) {
        const r = view.data;
        const d = distance(position, { x: r.x, y: r.y - 14 });
        if (d > range || stage(this.state, r) === 'waiting') continue;
        if (r.tool === 'watering-can' && !canTravel(position, r, this.world, settings.footprint)) continue;
        closest = view;
        if (view === this.target) break;
        range = d;
      }
      this.cancel();
    }
    if (closest === this.near) return;
    this.near = closest;
    this.button.hidden = !closest;
    if (!closest) return;
    const r = closest.data;
    const ripe = stage(this.state, r) === 'ripe';
    const hits = this.state.harvest?.[r.id]?.hits ?? 0;
    this.button.querySelector('img')!.src = icon(ripe ? r.rewards[0]!.item : r.tool);
    this.button.querySelector('span')!.textContent = this.state.adventure?.pending[r.id] ? 'Défi' : ripe ? 'Récolter' :
      tools[r.tool].label + (hits ? ' ' + hits + '/' + harvestRules[r.tool].blows : '');
  }

  private use(): void {
    const view = this.near;
    const save = this.state;
    if (!view || !save || this.busy || this.player.usingTool || document.hidden || document.querySelector('dialog[open]')) return;
    const r = view.data;
    const ripe = stage(save, r) === 'ripe';
    if (!ripe && !save.inventory[r.tool]) {
      this.notify('Va voir ' + tools[r.tool].name + ' · ' + items.get(r.tool)!.name);
      return;
    }
    this.busy = true;
    this.near = undefined;
    this.button.hidden = true;
    this.movement.stop();
    const p = this.movement.position;
    this.movement.facing = facingFor({ x: r.x - p.x, y: r.y - 14 - p.y }, this.movement.facing, 0);
    try {
      this.audio ??= new AudioContext();
      void this.audio.resume().catch(() => {});
    } catch { /* Le son est facultatif. */ }
    const impact = () => {
      view.impact();
      this.sound(r.tool);
      void this.commit(view, save);
    };
    if (save.adventure?.pending[r.id]) void this.commit(view, save);
    else if (ripe) impact();
    else this.player.use(r.tool, this.movement.facing, impact,
      1 + Math.max(power(save.powers, this.clock(), 'tools'), power(save.powers, this.clock(), r.tool)) / 100);
  }

  private async commit(view: ResourceView, before: Save): Promise<void> {
    const r = view.data;
    try {
      const result = await this.adventure.run(before, { resource: r }, this.clock());
      if (this.abort.signal.aborted) return;
      if (result.earned) view.finish();
      this.apply(result.save);
      if (!result.rewards || result.earned || result.save.harvest?.[r.id]?.hits) return;
      this.notify(r.tool === 'watering-can' && stage(before, r) !== 'ripe' ? 'Ça pousse !' :
        result.rewards.map(({ item, quantity }) => '+' + quantity + ' ' + items.get(item)!.name).join(' · '));
    } catch { this.notify('Récolte non sauvegardée. Réessaie !', true); }
    finally { this.busy = false; }
  }

  private sound(tool: Tool): void {
    const audio = this.audio;
    if (!audio || audio.state !== 'running') return;
    const notes = tool === 'axe' ? [175] : tool === 'pickaxe' ? [940, 1420] : [550, 735, 640, 880];
    notes.forEach((hz, i) => {
      const start = audio.currentTime + i * 0.055;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.type = tool === 'axe' ? 'triangle' : 'sine';
      tone.frequency.setValueAtTime(hz, start);
      tone.frequency.exponentialRampToValueAtTime(hz * (tool === 'watering-can' ? 1.4 : 0.65), start + 0.12);
      gain.gain.setValueAtTime(0.07, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.2);
    });
  }

  destroy(): void {
    this.abort.abort();
    this.button.hidden = true;
    void this.audio?.close().catch(() => {});
  }
}
