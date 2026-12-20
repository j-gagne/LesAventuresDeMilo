import { items } from '../content/catalog';
import { furnishing } from '../content/house';
import { recipes, type Material } from '../content/recipes';
import { craft, requirements, revision } from '../domain/crafting';
import type { Save } from '../domain/inventory';
import { picture } from '../game/rendering/houseView';
import type { SaveRepository } from '../services/saveRepository';
import { icon } from './bag';

function resourceName(id: Material, amount: number): string {
  if (id === 'log') return 'Bois';
  if (id === 'stone') return amount > 1 ? 'Pierres' : 'Pierre';
  return items.get(id)!.name;
}

function image(src: string) {
  const img = new Image();
  img.alt = '';
  img.src = src;
  return img;
}

export class Crafting {
  private readonly dialog = document.querySelector<HTMLDialogElement>('#craft')!;
  private readonly list = this.dialog.querySelector<HTMLElement>('#recipes')!;
  private readonly make = this.dialog.querySelector<HTMLButtonElement>('#make')!;
  private readonly status = this.dialog.querySelector<HTMLElement>('#craft-status')!;
  private readonly success = this.dialog.querySelector<HTMLElement>('#craft-success')!;
  private readonly abort = new AbortController();
  private selected = recipes[0]!;
  private save: Save | undefined;
  private busy = false;
  private timer = 0;
  private audio?: AudioContext;

  constructor(private readonly repository: SaveRepository, private readonly apply: (s: Save) => void) {
    const options = { signal: this.abort.signal };
    // Le dialogue de Pierre reste ouvert sous le catalogue et maintient la pause.
    document.querySelector('#offer-craft')!.addEventListener('click', () => void this.open(), options);
    this.make.addEventListener('click', () => void this.build(), options);
    this.dialog.addEventListener('cancel', e => { if (this.busy) e.preventDefault(); }, options);
    this.dialog.addEventListener('close', () => this.clearSuccess(), options);
    for (const star of this.success.querySelectorAll('img')) star.src = icon('star');
    this.list.replaceChildren(...recipes.map(recipe => {
      const button = document.createElement('button');
      button.dataset.recipe = recipe.furniture;
      button.append(image(picture(recipe.furniture)), furnishing.get(recipe.furniture)!.name);
      button.onclick = () => {
        if (this.busy) return;
        this.clearSuccess();
        this.selected = recipe;
        this.render();
      };
      return button;
    }));
  }

  private lock(active: boolean): void {
    this.busy = active;
    this.dialog.querySelector<HTMLButtonElement>('form button')!.disabled = active;
    if (active) this.make.disabled = true;
  }

  private async open(): Promise<void> {
    if (this.dialog.open || this.busy) return;
    this.lock(true);
    this.save = undefined;
    this.render();
    this.dialog.showModal();
    this.list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
    try {
      this.save = await this.repository.load();
      this.lock(false);
      this.render();
    } catch {
      this.lock(false);
      this.status.textContent = 'Sac inaccessible. Reviens voir Pierre.';
    }
  }

  private render(): void {
    const id = this.selected.furniture;
    for (const b of this.list.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.recipe === id));
    this.dialog.querySelector<HTMLImageElement>('.craft-preview img')!.src = picture(id);
    this.dialog.querySelector('#craft-name')!.textContent = furnishing.get(id)!.name;
    const body = this.dialog.querySelector('tbody')!;
    body.replaceChildren();
    if (!this.save) { this.status.textContent = 'Je regarde dans ton sac…'; return; }
    const missing: string[] = [];
    for (const cost of requirements(this.selected, this.save.inventory)) {
      const row = body.insertRow();
      const name = resourceName(cost.item, cost.required);
      for (const number of [cost.required, cost.owned]) {
        const cell = row.insertCell();
        const quantity = document.createElement('strong');
        quantity.textContent = String(number);
        cell.append(image(icon(cost.item)), quantity, name);
      }
      row.cells[1]!.className = cost.missing ? 'short' : 'enough';
      if (cost.missing) missing.push(cost.missing + ' ' + resourceName(cost.item, cost.missing).toLowerCase());
    }
    this.status.textContent = missing.length ? 'Il te manque ' + missing.join(' et ') + '.' : 'Tu as tout ce qu’il faut !';
    this.make.disabled = this.busy || !!missing.length;
  }

  private async build(): Promise<void> {
    if (!this.save || this.busy || this.make.disabled || !this.success.hidden) return;
    this.lock(true);
    const expected = revision(this.save);
    const id = this.selected.furniture;
    try {
      this.audio ??= new AudioContext();
      void this.audio.resume().catch(() => {});
    } catch { /* La fabrication fonctionne aussi sans audio. */ }
    let made = false;
    try {
      this.save = await this.repository.update(current => {
        const next = craft(current, id, expected);
        made = next !== current;
        return next;
      });
    } catch {
      this.lock(false);
      this.render();
      this.status.textContent = 'Sauvegarde impossible. Réessaie.';
      return;
    }
    if (this.abort.signal.aborted) return;
    this.apply(this.save);
    this.lock(false);
    this.render();
    if (made) this.celebrate();
    else if (!this.make.disabled) this.status.textContent = 'Ton sac a changé. Vérifie les quantités.';
  }

  private clearSuccess(): void {
    clearTimeout(this.timer);
    this.success.hidden = true;
  }

  private celebrate(): void {
    this.success.hidden = false;
    this.timer = window.setTimeout(() => this.clearSuccess(), 1100);
    const audio = this.audio;
    if (!audio || audio.state !== 'running') return;
    [523, 659, 784].forEach((hz, i) => {
      const tone = audio.createOscillator(), gain = audio.createGain();
      const start = audio.currentTime + i * 0.09;
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.31);
    });
  }

  destroy(): void {
    this.abort.abort();
    this.clearSuccess();
    this.dialog.close();
    this.list.replaceChildren();
    void this.audio?.close().catch(() => {});
  }
}
