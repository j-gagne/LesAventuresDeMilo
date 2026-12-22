import { frenchVoices, Narration, settingsFor, speakers } from './narration';
import { education } from '../content/education';
import type { PerformanceMeter } from '../platform/performance';

export class Diagnostics {
  readonly enabled = new URLSearchParams(window.location.search).get('debug') === '1';
  visible: boolean;
  private readonly root = document.querySelector<HTMLElement>('#diagnostics')!;
  private readonly output = document.querySelector<HTMLElement>('#performance-values')!;
  private readonly toggle = document.querySelector<HTMLButtonElement>('#diagnostics-toggle')!;
  private readonly probe = document.querySelector<HTMLButtonElement>('#touch-probe')!;
  private readonly abort = new AbortController();
  private readonly audio = new Narration(u => {
    const last = this.root.querySelector('details output');
    if (last) last.textContent = 'Dernier essai — ' + (u.voice?.name ?? 'Choix natif') +
      ' (' + u.lang + ') · vitesse ' + u.rate.toFixed(2) + ' · tonalité ' + u.pitch.toFixed(2);
  });
  private elapsed = 0;

  constructor(private readonly meter: PerformanceMeter) {
    if (this.enabled) {
      const section = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = 'Essayer les voix';
      const list = document.createElement('p');
      section.append(title, document.createElement('output'), list);
      const synth = window.speechSynthesis;
      const rows: ((voices: SpeechSynthesisVoice[]) => void)[] = [];
      const refresh = () => {
        const voices = synth?.getVoices() ?? [];
        const names = frenchVoices(voices).map(v => v.voice.name + ' (' + v.lang + ')');
        list.textContent = 'Voix françaises disponibles — ' + (names.join(', ') || 'Aucune pour le moment');
        for (const update of rows) update(voices);
      };
      const add = (label: string, text: string, speaker?: string, learning = false) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        const info = document.createElement('div');
        rows.push(voices => {
          const s = settingsFor(voices, speaker, learning);
          info.textContent = (s.voice?.name ?? 'Choix natif') + ' (' + s.lang + ') · vitesse ' +
            s.rate.toFixed(2) + ' · tonalité ' + s.pitch.toFixed(2);
        });
        button.onclick = () => {
          refresh();
          if (speaker) this.audio.speak(text, speaker);
          else this.audio.play([{ text, learning }]);
        };
        section.append(button, info);
      };
      for (const p of speakers) add(p.name, 'Bonjour Milo ! ' + p.sample, p.id);
      for (const learning of [false, true]) {
        const rate = learning ? education.rates.learning : education.rates.normal;
        add('Éducation ' + rate.toFixed(2), 'Range les lettres', undefined, learning);
      }
      section.ontoggle = () => { if (section.open) refresh(); else this.audio.stop(); };
      synth?.addEventListener?.('voiceschanged', refresh, { signal: this.abort.signal });
      refresh();
      this.root.prepend(section);
      this.abort.signal.addEventListener('abort', () => { this.audio.stop(); section.remove(); });
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.audio.stop(); },
        { signal: this.abort.signal });
    }
    this.visible = this.enabled;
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
    if (!this.visible) this.audio.stop();
    this.root.hidden = !this.visible;
    this.toggle.setAttribute('aria-expanded', String(this.visible));
  }
  update(milliseconds: number, cameraZoom: number, details: () => string[]): void {
    if (!this.enabled) return;
    this.elapsed += milliseconds;
    if (this.elapsed < 250) return;
    this.elapsed = 0;
    const values = this.meter.snapshot();
    this.output.textContent = [
      ...details(),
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
