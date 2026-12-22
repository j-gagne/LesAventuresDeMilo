import { distance, type Point } from '../../domain/geometry';
import type { Save } from '../../domain/inventory';
import { passages, signAt, type Passage } from '../../domain/passages';
import Phaser from 'phaser';
import type { Movement } from '../../domain/movement';
import { resumeZone, type ZonePosition } from '../../domain/zonePosition';
import { writeZone } from '../../services/saveRepository';
import { loadZone, region, releaseZone, village, type Arrival } from '../zones';
import type { Controls } from './controls';

const fadeMs = 170;

// Les raccourcis techniques restent distincts des passages à pied.
export class ZoneTravel {
  private readonly abort = new AbortController();
  private readonly button = document.querySelector<HTMLButtonElement>('#zone-switch')!;
  private readonly destinations = document.createElement('select');
  private readonly extra = document.createElement('div');
  private readonly curtain = document.querySelector<HTMLDialogElement>('#zone-transition')!;
  private readonly feedback = document.querySelector<HTMLElement>('#destination-feedback')!;
  private saved: ZonePosition;
  private lastWrite = 0;
  duration = 0;
  exits: Passage[] = [];
  private save?: Save;
  private signs: Phaser.GameObjects.GameObject[] = [];
  private cover: Phaser.GameObjects.Image[] = [];
  private armed = true;
  private preview = false;

  constructor(private readonly scene: Phaser.Scene, private readonly arrival: Arrival,
    private readonly movement: Movement, private readonly controls: Controls,
    private readonly canLeave: () => boolean, private readonly flush: () => Promise<unknown>, walk: (point: Point) => void, debug: boolean) {
    this.saved = arrival.position ?? resumeZone(undefined, true);
    const options = { signal: this.abort.signal };
    if (debug) this.debugMenu(walk,options);
    this.curtain.addEventListener('cancel', event => event.preventDefault(), options);
    window.addEventListener('pagehide', () => this.checkpoint(), options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.checkpoint(); }, options);
    if (arrival.started !== undefined) {
      this.controls.setTransition(true);
      const camera = this.scene.cameras.main;
      camera.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => {
        this.duration = performance.now() - arrival.started!;
        this.controls.setTransition(false);
        this.curtain.close();
      });
      camera.fadeIn(fadeMs);
    }
  }

  private debugMenu(walk: (point:Point)=>void, options: AddEventListenerOptions) {
    const {arrival}=this;
    const preview=document.createElement('button');
    this.preview=this.scene.registry.get('previewPassages')===true;
    const caption=()=>{
      preview.textContent=this.preview?'Passages ouverts · désactiver':'Ouvrir tous les passages';
      preview.setAttribute('aria-pressed',String(this.preview));
    };
    caption();
    preview.addEventListener('click',()=>{
      this.preview=!this.preview;
      this.scene.registry.set('previewPassages',this.preview);
      caption();
      this.refresh();
    },options);
    this.extra.append(preview);
    this.button.hidden = false;
    this.button.textContent = arrival.zone.debugExit!.label;
    this.button.addEventListener('click', () => void this.switchZone(arrival.zone.debugExit!.target), options);
    for (const exit of arrival.zone.extraExits ?? []) {
      const button = document.createElement('button');
      button.textContent = exit.label;
      button.addEventListener('click', () => void this.switchZone(exit.target), options);
      this.extra.append(button);
    }
    this.button.after(this.extra);
    const places = arrival.zone.destinations;
    if (places) {
      const select = this.destinations;
      select.setAttribute('aria-label', 'Sentiers de la zone');
      select.add(new Option('Marcher vers…', ''));
      for (const label of Object.keys(places)) select.add(new Option(label, label));
      select.addEventListener('change', () => {
        const point = places[select.value];
        select.selectedIndex = 0;
        if (point && this.canLeave() && !this.controls.suspended) walk(point);
      }, options);
      this.button.after(select);
    }
  }

  sync(save: Save) {
    this.save=save;
    this.refresh();
  }

  private refresh() {
    if (!this.save) return;
    const next=passages(this.movement.world.id,this.save,this.preview);
    if (next.length===this.exits.length && next.every((p,i)=>p.id===this.exits[i]?.id)) return;
    this.exits=next;
    this.armed=!next.some(p=>distance(p,this.movement.position)<48);
    for (const sign of this.signs) sign.destroy();
    this.signs=[];
    for (const image of this.cover) image.setAlpha(1);
    this.cover=[];
    // Ne considérer que les grands décors qui surplombent un accès.
    const keys=['forest.arch','forest.pillar','ext.spruce.adult','ext.maple.green','maple.autumn'];
    for (const obj of this.scene.children.list) {
      if (!(obj instanceof Phaser.GameObjects.Image) || !keys.includes(obj.texture.key)) continue;
      const bounds=obj.getBounds();
      if (next.some(p=>bounds.contains(p.x,p.y-32) || bounds.contains(p.retreat.x,p.retreat.y-32)))
        this.cover.push(obj);
    }
    this.clearView();
    const arrows={north:'↑',south:'↓',west:'←',east:'→'};
    for (const p of next) {
      const ring=this.scene.add.ellipse(p.x,p.y,62,34,0x155c49,0.92)
        .setStrokeStyle(3,0xffecac).setDepth(6);
      const arrow=this.scene.add.text(p.x,p.y,arrows[p.direction],{
        fontFamily:'system-ui',fontSize:'25px',fontStyle:'bold',color:'#fff8ce',
      }).setOrigin(0.5).setDepth(7);
      const name=this.scene.add.text(p.x,p.labelY,arrows[p.direction]+' '+p.name,{
        fontFamily:'system-ui',fontSize:'16px',fontStyle:'bold',color:'#fff5cf',
        backgroundColor:'#174938',padding:{x:10,y:7},
      }).setOrigin(0.5).setDepth(9100);
      this.signs.push(ring,arrow,name);
    }
  }

  private clearView() {
    const p=this.movement.position;
    for (const obj of this.cover) {
      const x=p.x-obj.x+obj.displayOriginX, y=p.y-35-obj.y+obj.displayOriginY;
      const hidden=obj.depth>p.y && x>=0 && x<obj.width && y>=0 && y<obj.height &&
        this.scene.textures.getPixelAlpha(Math.floor(x),Math.floor(y),obj.texture.key);
      obj.setAlpha(hidden ? 0.32 : 1);
    }
  }

  tap(point:Point) {
    return signAt(this.exits,point);
  }

  // Ignorer un itinéraire qui ne fait que croiser le passage.
  step(previous:Point, goal?: Point) {
    if (!this.exits.length || this.controls.suspended || !this.canLeave()) return;
    const p=this.movement.position;
    if (!this.armed) {
      if (this.exits.every(exit=>distance(exit,p)>48)) this.armed=true;
      return;
    }
    if (distance(previous,p)===0) return;
    const exit=this.exits.find(e=>distance(e,p)<=26 && (!goal || distance(e,goal)<=36));
    if (exit) {
      this.armed=false;
      void this.switchZone(exit.target,exit);
    }
  }

  private current(): ZonePosition {
    const { position: point, facing } = this.movement;
    const villageReturn = this.arrival.zone === village ? point : this.saved.villageReturn;
    return { zone: this.movement.world.id, point, facing, villageReturn };
  }

  checkpoint(now = performance.now()) {
    if (this.curtain.open || !this.canLeave()) return;
    this.clearView();
    const { position, facing, mode } = this.movement;
    if (mode !== 'idle' && now - this.lastWrite < 1500 && !document.hidden && !this.controls.suspended) return;
    if (position.x === this.saved.point.x && position.y === this.saved.point.y && facing === this.saved.facing) return;
    if (document.querySelector('dialog[open]')) return;
    this.saved = this.current();
    this.lastWrite = now;
    void writeZone(this.saved).catch(() => {
      if (!this.abort.signal.aborted) this.feedback.textContent = 'Position non enregistrée.';
    });
  }

  private async switchZone(target: string, exit?: Passage) {
    if (this.controls.suspended || !this.canLeave() || document.querySelector('dialog[open]')) return;
    const from = this.arrival.zone;
    const zone = region.get(target)!;
    const started = performance.now();
    this.curtain.showModal();
    this.controls.setTransition(true);
    this.feedback.textContent = '';
    const current = this.current();
    const villageReturn = from===village && exit ? exit.retreat : current.villageReturn;
    const position = resumeZone({ zone: zone.world.id, villageReturn, facing:exit?.direction ?? current.facing,
      point: exit?.entry ?? (zone === village ? villageReturn : zone.world.spawn) }, true);
    try {
      await this.flush();
      if (this.abort.signal.aborted) return;
      await loadZone(this.scene, zone);
      if (this.abort.signal.aborted) return;
      await writeZone(position);
    } catch {
      if (this.abort.signal.aborted) return;
      releaseZone(this.scene, zone, from);
      this.controls.setTransition(false);
      this.curtain.close();
      this.feedback.textContent = 'Passage impossible. Réessaie depuis cette zone.';
      return;
    }
    if (this.abort.signal.aborted) return;
    const camera = this.scene.cameras.main;
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.scene.restart({ zone, position, started } satisfies Arrival);
    });
    camera.fadeOut(fadeMs);
  }

  destroy() {
    this.abort.abort();
    this.extra.remove();
    this.destinations.remove();
    this.button.hidden = true;
  }
}
