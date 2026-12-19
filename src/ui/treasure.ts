import { items } from '../content/catalog';
import type { Chest } from '../domain/chests';
import { icon } from './bag';

export class Treasure {
  private readonly dialog = document.querySelector<HTMLDialogElement>('#treasure')!;
  private readonly sound = document.querySelector<HTMLButtonElement>('#chime')!;
  private readonly abort = new AbortController();
  private audio?: AudioContext;
  private enabled = true;

  constructor(private readonly pause: (open: boolean) => void) {
    const options = { signal: this.abort.signal };
    this.dialog.addEventListener('close', () => pause(false), options);
    this.dialog.addEventListener('cancel', e => {
      if (this.dialog.classList.contains('pending')) e.preventDefault();
    }, options);
    this.sound.addEventListener('click', () => {
      this.enabled = !this.enabled;
      this.sound.textContent = this.enabled ? 'Son ♪' : 'Son coupé';
      this.sound.setAttribute('aria-pressed', String(this.enabled));
      if (this.enabled) {
        this.unlock();
        this.play(this.dialog.dataset.kind === 'gold');
      } else void this.audio?.suspend().catch(() => {});
    }, options);
  }

  // Sur iOS le contexte doit être activé pendant le geste, avant le trajet.
  unlock(): void {
    if (!this.enabled) return;
    try {
      this.audio ??= new AudioContext();
      void this.audio.resume().catch(() => {});
    } catch { /* La récompense reste disponible sans sortie audio. */ }
  }

  private play(gold: boolean): void {
    const audio = this.audio;
    if (!audio || !this.enabled || audio.state === 'closed') return;
    const notes = gold ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((frequency, index) => {
      const at = audio.currentTime + 0.08 + index * 0.095;
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.07, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.34);
      tone.connect(gain).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.36);
    });
  }

  begin(): void {
    this.pause(true);
    this.dialog.classList.add('pending');
    this.dialog.showModal();
  }

  reveal(chest: Chest, closed: string, image: string): void {
    const gold = chest.kind === 'gold';
    this.dialog.dataset.kind = chest.kind;
    this.dialog.querySelector('.lid')!.setAttribute('src', closed);
    this.dialog.querySelector('.opened')!.setAttribute('src', image);
    this.dialog.querySelector('figcaption')!.textContent = gold ? 'Coffre doré' : 'Coffre en bois';
    this.dialog.querySelector('ul')!.replaceChildren(...chest.rewards.map(({ item, quantity }) => {
      const row = document.createElement('li');
      const img = new Image();
      img.alt = '';
      img.src = icon(item);
      const count = document.createElement('b');
      count.textContent = '× ' + quantity;
      row.append(img, count, item === 'coin' ? 'Pièces' : items.get(item)!.name);
      return row;
    }));
    this.dialog.classList.remove('pending');
    this.dialog.querySelector<HTMLButtonElement>('button[type=submit]')!.focus();
    this.play(gold);
  }

  close(): void { this.dialog.close(); }
  destroy(): void {
    this.abort.abort();
    this.close();
    void this.audio?.close().catch(() => {});
  }
}
