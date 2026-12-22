import { items } from '../content/catalog';
import { colors, furnishing, type Color } from '../content/house';
import { arrange, bounds, canStore, pieceKey, snap, type House, type Piece, type StoredItem } from '../domain/house';
import type { Point } from '../domain/geometry';
import { picture } from '../game/rendering/houseView';
import { icon } from './bag';

const element = (id: string) => document.getElementById(id)!;
const button = (id: string) => element(id) as HTMLButtonElement;
function image(src: string) {
  const img = new Image();
  img.src = src;
  img.alt = '';
  return img;
}

interface Actions {
  go: () => void;
  exit: () => void;
  chest: () => void;
  close: () => void;
  refresh: () => void;
  save: (p: Piece) => void;
  transfer: (id: StoredItem, deposit: boolean) => void;
}

export class HouseUI {
  private readonly abort = new AbortController();
  private readonly panel = element('workshop');
  private readonly storage = element('storage') as HTMLDialogElement;
  private readonly catalog = element('furnishings');
  private readonly hint = element('hint');
  private readonly palette = element('palette');
  private house!: House;
  private player!: Point;
  preview: Piece | undefined;
  valid = false;
  busy = false;

  constructor(private readonly actions: Actions, private readonly debug: boolean) {
    const options = { signal: this.abort.signal };
    element('home').hidden = false;
    for (const [id, asset] of [['decorate', 'chair'], ['my-chest', 'chest-closed']] as const) {
      button(id).querySelector('img')!.src = picture(asset);
    }
    const on = (id: string, run: () => void) => button(id).addEventListener('click', () => {
      if (!this.busy) run();
    }, options);
    on('go-home', actions.go);
    on('leave', actions.exit);
    on('my-chest', actions.chest);
    on('decorate', () => this.edit(true));
    on('finish', () => this.edit(false));
    on('cancel-piece', () => this.select());
    on('place', () => { if (this.preview && this.valid) actions.save(this.preview); });
    on('store-piece', () => {
      if (!this.preview) return;
      const stored = { ...this.preview };
      delete stored.at;
      if (arrange(this.house, stored, this.player)) actions.save(stored);
      else this.hint.textContent = 'Range d’abord ce qui est posé dessus.';
    });
    this.storage.addEventListener('close', actions.close, options);
    window.addEventListener('keydown', e => {
      if (!this.inside) return;
      if (['KeyT', 'KeyE', 'KeyC', 'KeyR'].includes(e.code) || (this.editing && e.code === 'KeyI')) e.stopImmediatePropagation();
      if (this.editing && e.code === 'Escape' && !this.busy) {
        if (this.preview) this.select();
        else this.edit(false);
      }
    }, { capture: true, signal: this.abort.signal });
  }

  get inside() { return !element('indoors').hidden; }
  get editing() { return !this.panel.hidden; }
  get open() { return this.storage.open; }
  get panelWidth() { return this.editing ? innerWidth - this.panel.getBoundingClientRect().left : 0; }

  show(inside: boolean): void {
    document.body.classList.toggle('inside', inside);
    button('go-home').hidden = inside;
    element('indoors').hidden = !inside;
    button('my-chest').hidden = true;
  }

  nearChest(near: boolean): void {
    button('my-chest').hidden = !near;
  }

  private edit(active: boolean): void {
    this.panel.hidden = !active;
    document.body.classList.toggle('decorating', active);
    this.select();
  }

  position(p: Point): void { this.player = p; }

  sync(house: House, player: Point): void {
    this.house = house;
    this.player = player;
    this.catalog.replaceChildren(...house.pieces.map(p => {
      const b = document.createElement('button');
      b.dataset.piece = p.id;
      b.dataset.copy = String(p.copy ?? 1);
      const a = furnishing.get(p.id)!;
      b.title = a.category;
      b.classList.toggle('placed', !!p.at);
      b.append(image(picture(p.id)), a.name + (p.copy && p.copy > 1 ? ' ' + p.copy : ''));
      b.onclick = () => this.select(!p.at && a.placement === 'surface'
        ? snap(p, { x: 240, y: 208 }, this.house.pieces) : p);
      return b;
    }));
    this.select();
  }

  private drag: { source: Piece; previous: Piece | undefined } | undefined;

  movePiece(start: Point, point: Point, drop: boolean) {
    if (!this.editing || this.busy) return;
    if (!this.drag) {
      const source = this.preview ?? this.hit(start);
      if (!source) return;
      this.drag = { source, previous: this.preview };
    }
    const p = snap(this.drag.source, point, this.house.pieces);
    if (p.at?.x !== this.preview?.at?.x || p.at?.y !== this.preview?.at?.y || !this.preview) this.select(p);
    this.hint.textContent = this.valid ? '✓ Relâche pour placer' : '✕ Pas ici !';
    this.hint.dataset.valid = String(this.valid);
    if (drop) {
      if (this.valid) { this.drag = undefined; delete this.hint.dataset.valid; this.actions.save(p); }
      else this.cancelDrag();
    }
  }

  cancelDrag() {
    if (!this.drag) return;
    const previous = this.drag.previous;
    this.drag = undefined;
    delete this.hint.dataset.valid;
    this.select(previous);
  }

  private hit(point: Point) {
    return this.house.pieces.filter(p => p.at).sort((a,b) => b.at!.y - a.at!.y).find(p => {
      const box = bounds(p);
      return point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;
    });
  }

  tap(point: Point): void {
    if (this.busy) return;
    if (this.preview) {
      this.select(snap(this.preview, point, this.house.pieces));
      return;
    }
    const hit = this.hit(point);
    if (hit) this.select(hit);
  }

  private select(p?: Piece): void {
    this.preview = p;
    this.valid = !!p?.at && !!arrange(this.house, p, this.player);
    this.catalog.hidden = !!p;
    element('editing').hidden = !p;
    button('place').disabled = !this.valid;
    this.hint.textContent = this.debug ? 'Essai temporaire · Choisis un objet.' : 'Choisis un objet ici ou dans la pièce.';
    if (p) {
      const asset = furnishing.get(p.id)!;
      const placed = this.house.pieces.some(piece => pieceKey(piece) === pieceKey(p) && piece.at);
      button('store-piece').hidden = !placed;
      element('selected').replaceChildren(image(picture(p.id)), asset.name);
      this.hint.textContent = asset.placement === 'surface' ? 'Touche le sol ou un meuble libre.' :
        asset.placement === 'wall' ? 'Touche le mur.' : 'Touche le sol pour le placer.';
      if (this.valid) this.hint.textContent = 'Déplace ou valide ton choix.';
      else if (p.at && asset.placement !== 'surface') this.hint.textContent = 'Pas ici ! Essaie ailleurs.';
      this.palette.replaceChildren();
      if (asset.colorMask) for (const [name, hex] of Object.entries(colors)) {
        const swatch = document.createElement('button');
        swatch.setAttribute('aria-label', name);
        swatch.setAttribute('aria-pressed', String(p.color === name));
        swatch.style.background = hex;
        swatch.textContent = p.color === name ? '✓' : '';
        swatch.onclick = () => { if (!this.busy) this.select({ ...p, color: name as Color }); };
        this.palette.append(swatch);
      }
    }
    this.actions.refresh();
  }

  showStorage(inventory: House['storage'], storage: House['storage']): void {
    for (const [deposit, list] of [[true, inventory], [false, storage]] as const) {
      const target = element(deposit ? 'deposit' : 'withdraw');
      target.replaceChildren();
      for (const [id, count] of Object.entries(list)) {
        if (!canStore(id)) continue;
        const b = document.createElement('button');
        b.append(image(icon(id)), items.get(id)!.name + ' × ' + count);
        b.onclick = () => { if (!this.busy) this.actions.transfer(id, deposit); };
        target.append(b);
      }
      if (!target.childElementCount) target.textContent = deposit ? 'Rien à ranger.' : 'Le coffre est vide.';
    }
    this.storage.querySelector('p')!.textContent = 'Touche un objet pour le déplacer.';
    if (!this.storage.open) this.storage.showModal();
  }

  error(): void {
    const message = 'Sauvegarde impossible. Recharge la partie pour réessayer.';
    if (this.open) this.storage.querySelector('p')!.textContent = message;
    else if (this.editing) this.hint.textContent = message;
    else element('destination-feedback').textContent = message;
  }

  destroy(): void {
    this.abort.abort();
    this.storage.close();
    document.body.classList.remove('decorating', 'inside');
    element('home').hidden = this.panel.hidden = true;
    this.show(false);
  }
}
