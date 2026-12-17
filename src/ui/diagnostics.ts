import type { PerformanceMeter } from '../platform/performance';

export class Diagnostics {
  readonly enabled = import.meta.env.DEV || new URLSearchParams(window.location.search).get('debug') === '1';
  visible: boolean;
  private readonly root = document.querySelector<HTMLElement>('#diagnostics')!;
  private readonly output = document.querySelector<HTMLElement>('#performance-values')!;
  private readonly toggle = document.querySelector<HTMLButtonElement>('#diagnostics-toggle')!;
  private readonly probe = document.querySelector<HTMLButtonElement>('#touch-probe')!;
  private readonly abort = new AbortController();
  private elapsed = 0;

  constructor(private readonly meter: PerformanceMeter) {
    this.visible = this.enabled && new URLSearchParams(window.location.search).get('debug') === '1';
    this.toggle.hidden = !this.enabled;
    this.probe.hidden = !this.enabled;
    this.applyVisibility();
    this.toggle.addEventListener('click', () => { this.visible = !this.visible; this.applyVisibility(); }, { signal: this.abort.signal });
    document.querySelector('#reset-metrics')!.addEventListener('click', () => this.meter.reset(), { signal: this.abort.signal });
    let touches = 0;
    this.probe.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.probe.textContent = `Touchers : ${++touches}`;
    }, { signal: this.abort.signal });
  }
  private applyVisibility(): void {
    this.root.hidden = !this.visible;
    this.toggle.setAttribute('aria-expanded', String(this.visible));
  }
  update(milliseconds: number, cameraZoom: number): void {
    if (!this.enabled) return;
    this.elapsed += milliseconds;
    if (this.elapsed < 250) return;
    this.elapsed = 0;
    const values = this.meter.snapshot();
    this.output.textContent = [
      `Zoom page : ${(window.visualViewport?.scale ?? 1).toFixed(2)}× · caméra : ${cameraZoom.toFixed(2)}×`,
      `FPS récents : ${values.fps.toFixed(1)}`,
      `FPS moyens : ${values.averageFps.toFixed(1)}`,
      `p95 / p99 : ${values.p95.toFixed(1)} / ${values.p99.toFixed(1)} ms`,
      `Session active : ${values.activeSeconds.toFixed(1)} s · ${values.frames} images`,
      `Images > 33 ms : ${values.slowFrames} · max ${values.longestFrame.toFixed(1)} ms`,
      `Navigation : ${values.navigationLast.toFixed(2)} ms · max ${values.navigationMax.toFixed(2)} ms`,
      `Recherches : ${values.searches}`,
    ].join('\n');
  }
  destroy(): void { this.abort.abort(); }
}
