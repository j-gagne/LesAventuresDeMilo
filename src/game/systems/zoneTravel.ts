import type { Point } from '../../domain/geometry';
import Phaser from 'phaser';
import type { Movement } from '../../domain/movement';
import { resumeZone, type ZonePosition } from '../../domain/zonePosition';
import { writeZone } from '../../services/saveRepository';
import { loadZone, region, releaseZone, village, type Arrival } from '../zones';
import type { Controls } from './controls';

const fadeMs = 170;

// L'accès technique est installé uniquement en debug et uniquement dans la région.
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

  constructor(private readonly scene: Phaser.Scene, private readonly arrival: Arrival,
    private readonly movement: Movement, private readonly controls: Controls,
    private readonly canLeave: () => boolean, private readonly flush: () => Promise<unknown>, walk: (point: Point) => void) {
    this.saved = arrival.position ?? resumeZone(undefined, true);
    const options = { signal: this.abort.signal };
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

  private current(): ZonePosition {
    const { position: point, facing } = this.movement;
    const villageReturn = this.arrival.zone === village ? point : this.saved.villageReturn;
    return { zone: this.movement.world.id, point, facing, villageReturn };
  }

  checkpoint(now = performance.now()) {
    if (this.curtain.open || !this.canLeave()) return;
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

  private async switchZone(target: string) {
    if (this.controls.suspended || !this.canLeave() || document.querySelector('dialog[open]')) return;
    const from = this.arrival.zone;
    const zone = region.get(target)!;
    const started = performance.now();
    this.curtain.showModal();
    this.controls.setTransition(true);
    this.feedback.textContent = '';
    const { villageReturn, facing } = this.current();
    const position = resumeZone({ zone: zone.world.id, villageReturn, facing,
      point: zone === village ? villageReturn : zone.world.spawn }, true);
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
