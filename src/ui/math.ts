import { countObject, emptyMathBoard, mathBoardCorrect, mathTiles, placeMathTile,
  type InteractiveMath } from '@j-gagne/milo-learning-engine';
import { education } from '../content/education';
import { icon } from './bag';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

function instruction(q: InteractiveMath) {
  switch (q.type) {
    case 'ORDER_NUMBERS': return 'Range du plus petit au plus grand.';
    case 'MISSING_NUMBER': return 'Quel nombre manque ?';
    case 'HEAR_NUMBER': return 'Touche le nombre entendu.';
    case 'COUNT': return 'Combien y en a-t-il ?';
    case 'COMPARE': return 'Quel groupe en a le ' + (q.more ? 'plus' : 'moins') + ' ?';
    case 'NEIGHBOR': return 'Quel nombre vient juste ' + (q.step > 0 ? 'après ' : 'avant ') + q.from + ' ?';
    case 'ADD': return 'Combien font ' + q.left + ' plus ' + q.right + ' ?';
    case 'SUBTRACT': return 'Combien font ' + q.left + ' moins ' + q.right + ' ?';
  }
}

export class MathPanel {
  private readonly objects = element('div', 'math-objects');
  private readonly board = element('div', 'math-board');
  private readonly bank = element('div', 'math-bank');
  private readonly feedback = element('div', 'math-feedback');
  private readonly abort = new AbortController();
  private readonly image = icon(education.mathObjects[Math.floor(Math.random() * education.mathObjects.length)]!);
  private values: readonly (number | null)[];
  private counted: readonly number[] = [];
  private selected: number | undefined;
  private drag: { id: number; x: number; y: number; ghost?: HTMLElement } | undefined;
  private solved = false;

  constructor(private readonly root: HTMLElement, private readonly title: HTMLElement,
    private readonly replay: HTMLButtonElement, private readonly q: InteractiveMath,
    private readonly say: (text: string) => void, private readonly answer: (correct: boolean) => number) {
    this.values = emptyMathBoard(q);
    title.textContent = instruction(q);
    root.dataset.family = q.type;
    this.feedback.setAttribute('role', 'status');
    root.replaceChildren(this.objects, this.board, this.bank, this.feedback);
    const speak = () => {
      let prompt = instruction(q);
      if (q.type === 'HEAR_NUMBER') prompt += ' ' + q.prompt.text + '.';
      if (q.type === 'MISSING_NUMBER') prompt += ' ' + q.sequence.map(n => n ?? 'quel nombre').join(', ');
      this.say(prompt);
    };
    replay.onclick = speak;
    replay.disabled = false;
    const options = { signal: this.abort.signal };
    window.addEventListener('blur', () => this.cancelDrag(), options);
    window.addEventListener('resize', () => this.cancelDrag(), options);
    if (q.type === 'COMPARE') {
      for (const count of q.choices) {
        const group = element('button', 'math-group');
        group.setAttribute('aria-label', this.objects.childElementCount ? 'Groupe de droite' : 'Groupe de gauche');
        for (let i = 0; i < count; i++) group.append(this.picture());
        group.onclick = () => this.place(count, 0);
        this.objects.append(group);
      }
    } else if (q.type === 'COUNT' || q.type === 'ADD' || q.type === 'SUBTRACT') {
      this.renderObjects();
      this.feedback.textContent = 'Touche les objets pour compter.';
    } else if (q.type === 'ORDER_NUMBERS') {
      this.feedback.textContent = 'Glisse un nombre ou touche un nombre puis sa case.';
    }
    this.draw();
    speak();
  }

  private picture() {
    const image = new Image();
    image.src = this.image;
    image.alt = '';
    image.draggable = false;
    return image;
  }

  private renderObjects() {
    const q = this.q;
    if (q.type !== 'COUNT' && q.type !== 'ADD' && q.type !== 'SUBTRACT') return;
    const tray = element('div', 'math-tray');
    const total = q.type === 'SUBTRACT' ? q.left : q.answer;
    if (total > 10) tray.classList.add('many');
    for (let i = 0; i < total; i++) {
      const piece = element('button', 'math-piece');
      piece.setAttribute('aria-label', 'Compter cet objet');
      piece.append(this.picture());
      if (q.type === 'ADD') piece.classList.add(i < q.left ? 'join-left' : 'join-right');
      if (q.type === 'SUBTRACT' && i >= q.answer) {
        piece.disabled = true;
        piece.classList.add('take-away');
        piece.setAttribute('aria-hidden', 'true');
      } else piece.onclick = () => {
        if (this.solved) return;
        const next = countObject(this.counted, i, q.answer);
        if (next === this.counted) return;
        this.counted = next;
        const label = String(next.length);
        piece.append(element('b', '', label));
        piece.disabled = true;
        this.say(label);
      };
      tray.append(piece);
    }
    const reset = element('button', 'math-reset', 'Recompter');
    reset.onclick = () => {
      if (this.solved) return;
      this.counted = [];
      this.say('');
      this.renderObjects();
    };
    this.objects.replaceChildren(tray, reset);
  }

  private draw() {
    const q = this.q;
    this.bank.replaceChildren();
    this.board.replaceChildren();
    if (q.type === 'COMPARE') return;
    const fixed = (text: string) => this.board.append(element('span', '', text));
    const slot = (i: number) => {
      const value = this.values[i];
      const button = value == null ? element('button', 'math-number', '?') : this.tile(value, i);
      button.dataset.position = String(i);
      button.setAttribute('aria-label', 'Case ' + (i + 1) + (value == null ? '' : ', ' + value));
      if (value == null) button.onclick = () => {
        if (this.selected !== undefined) this.place(this.selected, i);
      };
      this.board.append(button);
    };
    if (q.type === 'MISSING_NUMBER') {
      for (const value of q.sequence) {
        if (value === null) slot(0); else fixed(String(value));
      }
    } else if (q.type === 'ORDER_NUMBERS') this.values.forEach((_, i) => slot(i));
    else if (q.type === 'NEIGHBOR') {
      if (q.step < 0) slot(0);
      fixed(String(q.from));
      if (q.step > 0) slot(0);
    } else if (q.type === 'HEAR_NUMBER') slot(0);
    else if (q.type === 'ADD' || q.type === 'SUBTRACT') {
      fixed(q.left + (q.type === 'ADD' ? ' + ' : ' − ') + q.right + ' =');
      slot(0);
    }
    for (const n of mathTiles(q)) if (!this.values.includes(n)) this.bank.append(this.tile(n));
  }

  private tile(n: number, slot?: number) {
    const button = element('button', 'math-number', String(n));
    button.dataset.value = String(n);
    const tap = () => {
      if (this.solved) return;
      if (this.q.type !== 'ORDER_NUMBERS') this.place(n, 0);
      else if (slot !== undefined && this.selected !== undefined) this.place(this.selected, slot);
      else {
        this.selected = n;
        this.root.querySelector('.chosen')?.classList.remove('chosen');
        button.classList.add('chosen');
      }
    };
    button.onclick = e => { if (!e.detail) tap(); };
    button.onpointerdown = e => {
      if (this.solved || this.drag || !e.isPrimary || e.button) return;
      button.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const target = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('#math [data-position]');
    button.onpointermove = e => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      if (!d.ghost) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < education.dragThreshold) return;
        d.ghost = element('span', 'math-ghost', String(n));
        this.root.append(d.ghost);
      }
      d.ghost.style.left = e.clientX + 'px';
      d.ghost.style.top = e.clientY + 'px';
      this.board.querySelector('.over')?.classList.remove('over');
      target(e)?.classList.add('over');
    };
    button.onpointerup = e => {
      if (this.drag?.id !== e.pointerId) return;
      const moved = !!this.drag.ghost;
      this.cancelDrag();
      if (!moved) tap();
      else {
        const destination = target(e);
        if (destination) this.place(n, Number(destination.dataset.position));
      }
    };
    button.onlostpointercapture = button.onpointercancel = e => {
      if (this.drag?.id === e.pointerId) this.cancelDrag();
    };
    return button;
  }

  private cancelDrag() {
    this.drag?.ghost?.remove();
    this.drag = undefined;
    this.board.querySelector('.over')?.classList.remove('over');
  }

  private place(n: number, index: number) {
    if (this.solved) return;
    const q = this.q;
    const next = placeMathTile(q, this.values, n, index);
    if (next.every((v, i) => v === this.values[i])) return;
    this.values = next;
    this.selected = undefined;
    this.draw();
    if (next.includes(null)) return;
    this.solved = mathBoardCorrect(q, next);
    const errors = this.answer(this.solved);
    if (this.solved) {
      this.replay.disabled = true;
      this.root.classList.add('solved');
      this.feedback.textContent = education.praise[Math.floor(Math.random() * education.praise.length)]!;
      this.say(this.feedback.textContent);
      if (q.type === 'ORDER_NUMBERS') {
        const more = element('button', 'math-next', 'Continuer');
        more.onclick = () => this.root.closest('dialog')!.close();
        this.bank.append(more);
      }
      return;
    }
    if (q.type !== 'ORDER_NUMBERS') {
      this.values = emptyMathBoard(q);
      this.draw();
    }
    const order = q.type === 'ORDER_NUMBERS';
    let hint = 'Essaie encore, Milo !';
    if (errors >= 2) {
      if (order) hint = 'Échange les nombres pour les ranger.';
      else if (q.type === 'COMPARE') hint = 'Compte chaque groupe.';
      else if (q.type === 'HEAR_NUMBER') hint = 'Écoute bien le nombre.';
      else if (q.type === 'NEIGHBOR' || q.type === 'MISSING_NUMBER') hint = 'Compte les nombres dans l’ordre.';
      else hint = 'Touche les objets un par un.';
    }
    if (errors >= 3) {
      const position = order ? q.answer.findIndex((value, i) => value !== next[i]) : 0;
      const correct = order ? q.answer[position] : q.answer;
      const help = q.type === 'COMPARE' ? this.objects.children[q.choices.indexOf(q.answer)]
        : this.root.querySelector('[data-value="' + correct + '"]');
      help?.classList.add('suggestion');
      if (order) this.board.children[position]?.classList.add('over');
      hint = order ? 'Place le nombre doré dans la case verte.' : 'Essaie la réponse dorée.';
    }
    this.feedback.textContent = hint;
    this.say(q.type === 'HEAR_NUMBER' ? hint + ' ' + q.prompt.text : hint);
  }

  destroy() {
    this.abort.abort();
    this.cancelDrag();
    this.replay.onclick = null;
    this.root.hidden = this.title.hidden = this.replay.hidden = true;
    this.root.classList.remove('solved');
    this.root.replaceChildren();
  }
}
