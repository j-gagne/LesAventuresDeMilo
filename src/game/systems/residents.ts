import { canFind, gifts, journey } from '../../domain/journey';
import { Conversation } from '../../ui/conversation';
import type { Adventure } from '../../ui/adventure';
import type { Save } from '../../domain/inventory';
import { localSave } from '../../services/saveRepository';
import Phaser from 'phaser';
import kit from '../../../art/incoming/pnj-v2/manifest.json';
import { Resident, residentFoot, talkRange, type ResidentDefinition } from '../../domain/resident';
import { distance, type Point, type World } from '../../domain/geometry';
import { canTravel } from '../../domain/collisions';
import { assetUrl } from '../../platform/assetUrl';

export function loadResidents(scene: Phaser.Scene, definitions: ResidentDefinition[]): void {
  for (const key of ['vert', 'violet']) scene.load.image('present.' + key, assetUrl('assets/phase5d/' + key + '.png', import.meta.env.BASE_URL));
  for (const { id } of definitions) {
    const art = kit.characters.find(c => c.id === id)!;
    scene.load.spritesheet('npc.' + id, assetUrl('assets/characters/pnj/' + art.sprite, import.meta.env.BASE_URL),
      { frameWidth: kit.frameSize[0]!, frameHeight: kit.frameSize[1]! });
  }
}

function createActor(scene: Phaser.Scene, data: ResidentDefinition, world: World) {
  const resident = new Resident(data, world);
  const art = kit.characters.find(c => c.id === data.id)!;
  const key = 'npc.' + data.id;
  scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (const [direction, frames] of Object.entries(art.animations)) {
    for (const action of ['idle', 'walk'] as const) {
      const animation = key + '.' + direction + '.' + action;
      if (!scene.anims.exists(animation)) scene.anims.create({
        key: animation, frames: scene.anims.generateFrameNumbers(key, { frames: frames[action] }),
        frameRate: action === 'walk' ? art.walkFpsSuggested : art.idleFpsSuggested, repeat: -1,
      });
    }
  }
  const sprite = scene.add.sprite(resident.position.x, resident.position.y, key, art.animations.south.idle[0])
    .setOrigin(kit.anchorPx[0]! / kit.frameSize[0]!, kit.anchorPx[1]! / kit.frameSize[1]!);
  return { resident, art, sprite, key };
}
type Actor = ReturnType<typeof createActor>;

export class Residents {
  private readonly presents = new Map<string, Phaser.GameObjects.Image>();
  private pendingGifts: string[] = [];
  private readonly conversation: Conversation;
  private save?: Save;
  private speaking = '';
  private readonly actors: Actor[];
  private readonly action = document.querySelector<HTMLButtonElement>('#talk')!;
  private readonly dialog = document.querySelector<HTMLDialogElement>('#greeting')!;
  private readonly abort = new AbortController();
  private nearby: Actor | undefined;
  private pending: Actor | undefined;

  constructor(private readonly scene: Phaser.Scene, private readonly world: World,
    definitions: ResidentDefinition[], private readonly pause: (open: boolean) => void,
    private readonly gift: (id: string) => Promise<string | undefined>, adventure: Adventure, apply: (save: Save) => void, showGift: (id: string) => void) {
    this.conversation = new Conversation(this.dialog, apply, this.abort.signal);
    this.actors = definitions.map(data => createActor(scene, data, world));
    const options = { signal: this.abort.signal };
    document.querySelector('#offer-challenge')!.addEventListener('click', () => {
      adventure.free(this.speaking, () => this.dialog.close());
    }, options);
    for (const id of ['flo', 'za']) {
      const marker = scene.add.image(0, 0, 'present.' + (id === 'flo' ? 'vert' : 'violet')).setDisplaySize(38, 38).setVisible(false);
      this.presents.set(id, marker);
    }
    this.dialog.querySelector('#offer-gift')!.addEventListener('click', () => showGift(this.speaking), options);
    const paid = this.dialog.querySelector<HTMLInputElement>('#paid-challenge')!;
    paid.addEventListener('click', async () => {
      if (paid.disabled) return;
      paid.disabled = true;
      const resident = this.speaking;
      try {
        const before = await localSave.load();
        if (!this.dialog.open || this.speaking !== resident) return;
        const fragment=resident==='za' && canFind(journey(before),'map.za');
        const result = await adventure.run(before, fragment ? {fragment:'map.za'} : { resident });
        apply(result.save);
        this.dialog.close();
      } catch { this.dialog.querySelector('p')!.textContent = 'Défi indisponible. Réessaie !'; }
      finally { paid.disabled = false; }
    }, options);
    const interact = () => { if (this.nearby && !document.querySelector('dialog[open]')) this.open(this.nearby); };
    this.action.addEventListener('click', interact, options);
    this.action.addEventListener('pointerup', e => { if (e.pointerType === 'touch') interact(); }, options);
    window.addEventListener('keydown', e => {
      if (e.code === 'KeyE' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) interact();
    }, options);
    this.dialog.addEventListener('close', () => this.pause(false), options);
  }

  private open(actor: Actor): void {
    this.pending = undefined;
    this.speaking = actor.resident.data.id;
    this.pause(true);
    for (const { sprite, key, resident } of this.actors) {
      if (sprite.visible) sprite.play(key + '.' + resident.facing + '.idle', true);
    }
    this.dialog.querySelector('img')!.src = assetUrl('assets/characters/pnj/' + actor.art.portrait, import.meta.env.BASE_URL);
    this.dialog.querySelector('h2')!.textContent = actor.art.name;
    this.dialog.querySelector('small')!.textContent = actor.resident.data.role;

    this.dialog.querySelector<HTMLInputElement>('#offer-craft')!.hidden = actor.resident.data.id !== 'pierre';
    this.dialog.querySelector<HTMLInputElement>('#offer-shop')!.hidden = actor.resident.data.id !== 'mathi';
    this.dialog.querySelector<HTMLInputElement>('#offer-challenge')!.hidden = actor.resident.data.id !== 'emilie';
    this.showGiftButton();
    void this.conversation.open(this.speaking, actor.resident.data.greeting, this.gift(this.speaking), () => this.save);
  }

  private showGiftButton() {
    this.dialog.querySelector<HTMLInputElement>('#offer-gift')!.hidden = !this.pendingGifts.includes(this.speaking);
  }

  sync(save: Save) {
    this.save = save;
    this.pendingGifts = [...this.presents.keys()].filter(id => gifts(journey(save), id).length);
    this.showGiftButton();
  }

  follow(id: string) {
    this.pending = this.actors.find(a => a.resident.data.id === id);
  }

  cancel(): void { this.pending = undefined; }

  private reachable(player: Point, target: Point): boolean {
    return canTravel(player, target, this.world, residentFoot);
  }

  // Un toucher lointain emprunte la navigation de Milo. La cible attend son arrivée.
  select(point: Point, player: Point): Point | 'talk' | undefined {
    this.cancel();
    const actor = this.actors.find(({ sprite, resident, art }) => sprite.visible &&
      Math.abs(point.x - resident.position.x) <= 29 && point.y >= resident.position.y - art.visibleHeightTarget - 4 &&
      point.y <= resident.position.y + 6);
    if (!actor) return;
    const target = actor.resident.position;
    if (distance(player, target) <= talkRange && this.reachable(player, target)) {
      actor.resident.face(player);
      this.open(actor);
      return 'talk';
    }
    this.pending = actor;
    return target;
  }

  update(ms: number, player: Point, automatic: boolean): void {
    const camera = this.scene.cameras.main;
    let nearest: Actor | undefined;
    let range = talkRange;
    for (const actor of this.actors) {
      const { resident, sprite, key } = actor;
      const { x, y } = resident.position;
      const visible = x > camera.scrollX - 160 && x < camera.scrollX + camera.width + 160 &&
        y > camera.scrollY - 160 && y < camera.scrollY + camera.height + 200;
      sprite.setVisible(visible).setActive(visible);
      const present = this.presents.get(resident.data.id);
      present?.setVisible(visible && this.pendingGifts.includes(resident.data.id));
      if (!visible) continue;
      if (actor === this.pending) resident.face(player);
      else if (!this.dialog.open) resident.advance(Math.min(ms, 100), player);
      const p = resident.position;
      sprite.setPosition(p.x, p.y);
      present?.setPosition(p.x, p.y - 98).setDepth(p.y + 2);
      if (sprite.depth !== p.y) sprite.setDepth(p.y);
      sprite.play(key + '.' + resident.facing + (resident.walking ? '.walk' : '.idle'), true);
      const d = distance(player, p);
      if (d <= range && this.reachable(player, p)) { nearest = actor; range = d; }
      if (actor === this.pending && d <= 60 && this.reachable(player, p)) { this.open(actor); break; }
    }
    if (!automatic) this.cancel();
    if (nearest !== this.nearby) {
      this.nearby = nearest;
      this.action.hidden = !nearest;
      this.action.querySelector('span')!.textContent = nearest?.art.name ?? '';
    }
  }

  positionOf(id: string): Point | undefined {
    return this.actors.find(actor => actor.resident.data.id === id)?.resident.position;
  }

  debug(graphics: Phaser.GameObjects.Graphics): void {
    const { halfWidth: w, halfHeight: h } = residentFoot;
    for (const { resident } of this.actors) graphics.strokeRect(resident.position.x - w, resident.position.y - h, 2 * w, 2 * h);
  }

  destroy(): void {
    this.abort.abort();
    this.dialog.close();
    this.action.hidden = true;
  }
}
