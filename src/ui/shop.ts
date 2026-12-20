import { mathi, type Good } from '../content/commerce';
import { available, quote, trade, type Mode } from '../domain/commerce';
import type { Save } from '../domain/inventory';
import { picture } from '../game/rendering/houseView';
import type { SaveRepository } from '../services/saveRepository';
import { icon } from './bag';

const sprite = (g: Good) => g.kind === 'resource' ? icon(g.id) : picture(g.id);
const money = (n: number) => n + (n === 1 ? ' pièce' : ' pièces');
const element = (id: string) => document.getElementById(id)!;
const button = (id: string) => element(id) as HTMLButtonElement;

export class Shop {
  private readonly shop = element('shop') as HTMLDialogElement;
  private readonly confirm = element('confirm-shop') as HTMLDialogElement;
  private readonly abort = new AbortController();
  private mode: Mode = 'buy';
  private selected: Good | undefined;
  private quantity = 1;
  private save: Save | undefined;
  private busy = false;
  private audio?: AudioContext;

  constructor(private readonly repository: SaveRepository, private readonly apply: (s: Save) => void) {
    const options = { signal: this.abort.signal };
    for (const img of this.shop.querySelectorAll<HTMLImageElement>('.coin')) img.src = icon('coin');
    element('offer-shop').addEventListener('click', () => void this.open(), options);
    for (const mode of ['buy', 'sell'] as const) {
      button(mode).addEventListener('click', () => {
        if (mode === this.mode || this.busy) return;
        this.mode = mode;
        this.refresh();
        element('goods').scrollTop = 0;
      }, options);
    }
    for (const id of ['minus', 'plus']) {
      button(id).addEventListener('click', () => {
        this.quantity += id === 'plus' ? 1 : -1;
        this.render();
      }, options);
    }
    button('order').addEventListener('click', () => this.ask(), options);
    button('confirm-trade').addEventListener('click', () => void this.commit(), options);
    this.confirm.addEventListener('cancel', e => { if (this.busy) e.preventDefault(); }, options);
  }

  private async open() {
    if (this.shop.open || this.busy) return;
    (element('merchant') as HTMLImageElement).src = document.querySelector<HTMLImageElement>('#greeting img')!.src;
    this.mode = 'buy';
    this.save = undefined;
    this.busy = true;
    this.refresh();
    this.shop.showModal();
    try {
      this.save = await this.repository.load();
      if (this.abort.signal.aborted) return;
      this.refresh();
      element('goods').scrollTop = 0;
    } catch {
      element('shop-status').textContent = 'Sac inaccessible. Reviens voir Mathi.';
    } finally { this.busy = false; }
  }

  private refresh(previous?: Good, message = '') {
    const save = this.save;
    const list = element('goods');
    button('buy').setAttribute('aria-pressed', String(this.mode === 'buy'));
    button('sell').setAttribute('aria-pressed', String(this.mode === 'sell'));
    element('wallet').textContent = save ? String(save.coins) : '…';
    const goods = save ? mathi.filter(g => this.mode === 'buy' || available(save, g)) : [];
    this.selected = previous && goods.includes(previous) ? previous : goods[0];
    this.quantity = 1;
    const scroll = list.scrollTop;
    list.replaceChildren(...goods.map(g => {
      const card = document.createElement('button');
      card.dataset.good = g.id;
      const img = new Image();
      img.alt = '';
      img.src = sprite(g);
      const price = document.createElement('small');
      price.textContent = money(g[this.mode]);
      card.append(img, g.name, price);
      card.onclick = () => {
        if (this.selected !== g) this.quantity = 1;
        this.selected = g;
        this.render();
      };
      return card;
    }));
    list.scrollTop = scroll;
    this.render(message);
  }

  private render(message = '') {
    const g = this.selected, save = this.save, n = this.quantity;
    const status = element('shop-status');
    element('offer').hidden = !g;
    if (!g || !save) {
      status.textContent = message || (save ? 'Rien à vendre. Récolte un objet ou range une décoration.' : 'Je regarde dans ton sac…');
      return;
    }
    for (const card of element('goods').querySelectorAll('button')) {
      card.setAttribute('aria-pressed', String(card.dataset.good === g.id));
    }
    const buying = this.mode === 'buy';
    const { total, owned, coins, valid } = quote(save, g, this.mode, n);
    (element('product') as HTMLImageElement).src = sprite(g);
    element('product-name').textContent = g.name;
    element('unit').textContent = money(g[this.mode]) + ' l’unité · ' +
      (g.kind === 'resource' ? 'Dans le sac ' : 'En réserve ') + owned;
    element('quantity').textContent = String(n);
    button('minus').disabled = n === 1;
    button('plus').disabled = !buying && n >= owned;
    element('cost').textContent = buying ? 'Coût' : 'Tu recevras';
    element('total').textContent = String(total);
    element('balance-now').textContent = String(save.coins);
    element('after').textContent = valid ? 'Après ' + (buying ? 'l’achat' : 'la vente') + ' · ' + money(coins)
      : coins < 0 ? 'Il te manque ' + money(-coins) + ' !' : 'Quantité impossible.';
    element('after').classList.toggle('short', !valid);
    button('order').textContent = buying ? 'Acheter' : 'Vendre';
    button('order').disabled = !valid;
    status.textContent = message;
  }

  private ask() {
    const g = this.selected, save = this.save, n = this.quantity;
    if (!g || !save || this.busy || this.confirm.open) return;
    const { valid, total } = quote(save, g, this.mode, n);
    if (!valid) return;
    this.confirm.querySelector('img')!.src = sprite(g);
    element('confirm-wallet').textContent = 'Mes pièces · ' + save.coins;
    const name = (n === 1 ? g.name : g.plural).toLowerCase();
    element('question').textContent = button('order').textContent + ' ' + n + ' ' + name + ' pour ' + money(total) + ' ?';
    this.confirm.showModal();
  }

  private async commit() {
    const g = this.selected, expected = this.save, mode = this.mode, n = this.quantity;
    if (!g || !expected || this.busy || !this.confirm.open) return;
    this.busy = true;
    const buttons = this.confirm.querySelectorAll('button');
    for (const b of buttons) b.disabled = true;
    try {
      this.audio ??= new AudioContext();
      void this.audio.resume().catch(() => {});
    } catch { /* Audio facultatif sur mobile. */ }
    let done = false;
    try {
      this.save = await this.repository.update(current => {
        const next = trade(current, mathi, g.id, mode, n, expected);
        done = next !== current;
        return next;
      });
    } catch {
      element('shop-status').textContent = 'Sauvegarde impossible. Réessaie.';
      return;
    } finally {
      this.confirm.close();
      this.busy = false;
      for (const b of buttons) b.disabled = false;
    }
    if (this.abort.signal.aborted) return;
    this.apply(this.save);
    this.refresh(g, done ? 'Mathi · ' + (mode === 'buy' ? 'Voilà ton achat, Milo !' : 'Merci, Milo !')
      : 'Ton stock ou tes pièces ont changé. Vérifie à nouveau.');
    if (done && this.audio?.state === 'running') {
      const audio = this.audio, tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = 660;
      tone.frequency.setValueAtTime(988, audio.currentTime + 0.08);
      gain.gain.setValueAtTime(0.05, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.35);
      tone.connect(gain).connect(audio.destination);
      tone.start();
      tone.stop(audio.currentTime + 0.36);
    }
  }

  destroy() {
    this.abort.abort();
    this.confirm.close();
    this.shop.close();
    element('goods').replaceChildren();
    void this.audio?.close().catch(() => {});
  }
}
