import { foods, type Food } from '../content/food';
import { categories, type Filter, type ItemId } from '../content/catalog';
import { stacks, type Save } from '../domain/inventory';
import { assetUrl } from '../platform/assetUrl';

export function icon(id: ItemId): string {
  return assetUrl('assets/inventory/icons/' + id + '.png', import.meta.env.BASE_URL);
}

export class Bag {
  private readonly button = document.querySelector<HTMLButtonElement>('#bag-open')!;
  private readonly dialog = document.querySelector<HTMLDialogElement>('#bag')!;
  private readonly filters = document.querySelector<HTMLElement>('#bag-filters')!;
  private readonly grid = document.querySelector<HTMLElement>('#bag-grid')!;
  private readonly detail = document.querySelector<HTMLElement>('#bag-detail')!;
  private readonly abort = new AbortController();
  private filter: Filter = 'all';
  private selected: ItemId | undefined;
  private state: Save | undefined;
  private pending = false;

  constructor(private readonly pause: (open: boolean) => void,
    private readonly canEat: () => boolean,
    private readonly eat: (id: Food, expected: Save) => Promise<boolean>) {
    const options = { signal: this.abort.signal };
    this.filters.replaceChildren();
    for (const key of Object.keys(categories) as Filter[]) {
      const button = document.createElement('button');
      button.textContent = categories[key];
      button.dataset.category = key;
      button.onclick = () => {
        this.filter = key;
        this.grid.scrollTop = 0;
        this.render();
      };
      this.filters.append(button);
    }
    this.dialog.querySelector<HTMLImageElement>('#balance img')!.src = icon('coin');
    const open = () => {
      if (document.querySelector('dialog[open]')) return;
      this.pause(true);
      this.filter = 'all';
      this.render();
      this.dialog.showModal();
      this.grid.scrollTop = this.filters.scrollLeft = 0;
      this.grid.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
    };
    this.button.hidden = false;
    this.button.addEventListener('click', open, options);
    this.button.addEventListener('pointerup', e => { if (e.pointerType === 'touch') open(); }, options);
    this.dialog.addEventListener('cancel', e => { if (this.pending) e.preventDefault(); }, options);
    this.dialog.addEventListener('close', () => this.pause(false), options);
    window.addEventListener('keydown', e => {
      if (this.pending || e.code !== 'KeyI' || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (this.dialog.open) this.dialog.close();
      else open();
    }, options);
  }

  sync(state: Save): void {
    this.state = state;
    if (this.dialog.open) this.render();
  }

  private render(): void {
    this.dialog.querySelector('#balance b')!.textContent = this.state ? String(this.state.coins) : '–';
    for (const button of this.filters.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(this.filter === button.dataset.category));
    }
    const entries = this.state ? stacks(this.state, this.filter) : [];
    const selected = entries.find(e => e.item.id === this.selected) ?? entries[0];
    this.grid.replaceChildren();
    for (const entry of entries) {
      const { item, count } = entry;
      const button = document.createElement('button');
      button.setAttribute('aria-label', item.name + ' × ' + count);
      button.setAttribute('aria-pressed', String(entry === selected));
      const image = new Image();
      image.alt = '';
      image.src = icon(item.id);
      const badge = document.createElement('b');
      badge.textContent = String(count);
      button.append(image, badge);
      button.onclick = () => {
        this.selected = item.id;
        this.grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        this.describe(entry);
      };
      this.grid.append(button);
    }
    // Les cases décoratives ne déterminent jamais la capacité.
    for (let i = entries.length; i < 18; i++) {
      const blank = document.createElement('span');
      blank.className = 'blank';
      this.grid.append(blank);
    }
    if (selected) this.describe(selected);
    else this.detail.textContent = !this.state ? 'Le sac est indisponible.' : this.filter === 'all'
      ? 'Ton sac est vide. Cherche les objets qui brillent près de la fontaine !'
      : 'Tu n’as pas encore d’objet dans cette catégorie.';
  }

  private describe({ item, count }: ReturnType<typeof stacks>[number]): void {
    const image = new Image();
    image.alt = '';
    image.src = icon(item.id);
    const title = document.createElement('h3');
    title.textContent = item.name;
    const amount = document.createElement('strong');
    amount.textContent = count + ' dans ton sac';
    const text = document.createElement('p');
    text.textContent = item.description;
    const category = document.createElement('small');
    category.textContent = categories[item.category];
    this.detail.replaceChildren(image, title, amount, text, category);
    if (item.category === 'food') {
      const f = foods[item.id];
      const action = document.createElement('button');
      action.id = 'eat';
      action.disabled = !f.value || !this.canEat();
      action.textContent = !f.value ? f.label : !this.canEat() ? 'Relève-toi ou termine ton geste' :
        item.id === 'apple-juice' ? 'Boire' : 'Manger';
      const value = f.capacity === 'radar' ? f.value + ' px' : f.value === 2 ? '× 2' : '+' + f.value + ' %';
      const info = document.createElement('div');
      if (f.value) info.textContent = f.label + ' ' + value + ' · ' + f.minutes + ' min';
      amount.after(info, action);
      action.onclick = async () => {
        if (this.pending || !this.state || !this.dialog.open || !this.canEat()) return;
        this.pending = action.disabled = true;
        this.dialog.inert = true;
        try {
          if (await this.eat(item.id, this.state)) this.dialog.close();
          else this.render();
        } catch { action.textContent = 'Réessaie'; action.disabled = false; }
        finally { this.dialog.inert = false; this.pending = false; }
      };
    }
    this.detail.scrollTop = 0;
  }

  destroy(): void {
    this.abort.abort();
    this.dialog.close();
    this.button.hidden = true;
    this.filters.replaceChildren();
    this.grid.replaceChildren();
  }
}
