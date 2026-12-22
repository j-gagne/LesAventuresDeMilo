import {
  availableAnswers, createAnswerBank, placementTexts, placeOccurrence, removeOccurrence,
  type AnswerOccurrence, type OccurrencePlacements,
} from '@j-gagne/milo-learning-engine';
import type { Mode, Puzzle } from '../domain/challenge';
import { schoolSource } from '../services/school';

import { ReadingPanel } from './reading';
import { education } from '../content/education';
import type { Practice, Outcome } from '../domain/practice';
import { savePractice } from '../services/saveRepository';

import { MathPanel } from './math';
import type { InteractiveMath } from '@j-gagne/milo-learning-engine';
import type { Ticket } from '../domain/inventory';

interface RequiredQuestion {
  mode: Mode;
  puzzle: Puzzle;
  helped: boolean;
  assist: () => void;
  solve: (word: string) => void;
}

export interface Guide { name: string; portrait: string }
interface Drag {
  pointer: number;
  button: HTMLButtonElement;
  x: number;
  y: number;
  ghost?: HTMLButtonElement;
}

const tile = (text: string) => {
  const button = document.createElement('button');
  button.textContent = text;
  return button;
};

export class ChallengePanel {
  private readonly dialog = document.querySelector<HTMLDialogElement>('#challenge')!;
  private readonly word = this.dialog.querySelector<HTMLElement>('#word')!;
  private readonly answers = this.dialog.querySelector<HTMLElement>('#answers')!;
  private readonly message = this.dialog.querySelector<HTMLElement>('#encourage')!;
  private readonly controller = new AbortController();
  private readonly source = schoolSource();
  private math: MathPanel | undefined;
  private reading: ReadingPanel | undefined;
  private required: RequiredQuestion | undefined;
  private mode: Mode = 'complete';
  private errors = 0;
  private puzzle: Puzzle | undefined;
  private bank: readonly AnswerOccurrence[] = [];
  private placed: OccurrencePlacements = {};
  private selected: number | undefined;
  private drag: Drag | undefined;
  private done = false;
  private timer = 0;
  private speech: SpeechSynthesisUtterance | undefined;
  private onReturn: (() => void) | undefined;

  constructor(private readonly pause: (open: boolean) => void) {
    const options = { signal: this.controller.signal };
    for (const mode of ['complete', 'spell', 'read'] as const) {
      this.dialog.querySelector('[data-mode="' + mode + '"]')!.addEventListener('click', () => {
        if (!this.done && !this.required) this.start(mode);
      }, options);
    }
    this.dialog.querySelector('#listen')!.addEventListener('click', () => this.listen(), options);
    this.dialog.addEventListener('cancel', e => { if (this.done && this.required) e.preventDefault(); }, options);
    this.dialog.addEventListener('close', () => this.finish(), options);
    this.dialog.addEventListener('pointerdown', e => {
      const button = (e.target as Element).closest<HTMLButtonElement>('button[data-answer]');
      if (!button || this.done || this.drag || e.button !== 0 || !e.isPrimary) return;
      button.setPointerCapture(e.pointerId);
      this.drag = { pointer: e.pointerId, button, x: e.clientX, y: e.clientY };
    }, options);
    this.dialog.addEventListener('pointermove', e => {
      const drag = this.drag;
      if (!drag || e.pointerId !== drag.pointer) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= education.dragThreshold) return;
        drag.ghost = tile(drag.button.textContent!);
        drag.ghost.className = 'drag-tile';
        drag.ghost.tabIndex = -1;
        this.dialog.append(drag.ghost);
      }
      drag.ghost.style.left = e.clientX + 'px';
      drag.ghost.style.top = e.clientY + 'px';
      this.word.querySelector('.over')?.classList.remove('over');
      this.destination(e)?.classList.add('over');
    }, options);
    this.dialog.addEventListener('pointerup', e => {
      const drag = this.drag;
      if (!drag || drag.pointer !== e.pointerId) return;
      const target = this.destination(e);
      this.cancelDrag();
      if (drag.ghost) {
        if (target) this.answer(drag.button, Number(target.dataset.slot));
      } else this.answer(drag.button);
    }, options);
    this.dialog.addEventListener('click', e => {
      const button = (e.target as Element).closest<HTMLButtonElement>('button[data-answer]');
      if (button && e.detail === 0) this.answer(button);
    }, options);
    const interrupt = (e: PointerEvent) => { if (this.drag?.pointer === e.pointerId) this.cancelDrag(); };
    this.dialog.addEventListener('pointercancel', interrupt, options);
    this.dialog.addEventListener('lostpointercapture', interrupt, options);
    for (const event of ['blur', 'pagehide', 'resize']) window.addEventListener(event, () => this.cancelDrag(), options);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.cancelDrag(); this.stopAudio(); }
    }, options);
  }

  async ask(guide: Guide, ticket: Ticket, assist: () => void, solve: (word: string) => void, family?: 'COUNT' | 'COMPARE') {
    const catalog = this.source.open();
    const math = ticket.subject === 'math' ? catalog.math(ticket.seed, ticket.avoid, family) : undefined;
    const question = math ? undefined : catalog.question(ticket.seed, ticket.avoid);
    if (!question) {
      const exercise = math ?? catalog.math(ticket.seed, ticket.avoid);
      if (exercise) return this.openMath(guide, exercise, { ticket, assist, solve });
    }
    if (!question || this.dialog.open) throw Error('Défi indisponible');
    await new Promise<void>(resolve => this.open(guide, resolve, { ...question, helped: ticket.helped, assist, solve }));
  }

  async openMath(guide: Guide, exercise: InteractiveMath, paid?: {
    ticket: Ticket; assist: () => void; solve: (id: string) => void;
  }) {
    if (this.dialog.open) throw Error('Un défi est déjà ouvert');
    this.done = false;
    this.puzzle = undefined;
    this.errors = paid?.ticket.helped ? 1 : 0;
    this.dialog.querySelector<HTMLImageElement>('#guide img')!.src = guide.portrait;
    this.dialog.querySelector('#guide span')!.textContent = guide.name;
    this.dialog.querySelector<HTMLButtonElement>('form button')!.disabled = false;
    for (const b of this.dialog.querySelectorAll<HTMLElement>('[data-mode], section')) b.hidden = true;
    const root = this.dialog.querySelector<HTMLElement>('#math')!;
    const title = this.dialog.querySelector<HTMLElement>('#math-instruction')!;
    const replay = this.dialog.querySelector<HTMLButtonElement>('#math-replay')!;
    root.hidden = title.hidden = replay.hidden = false;
    const closed = new Promise<void>(resolve => { this.onReturn = resolve; });
    this.dialog.showModal();
    this.math = new MathPanel(root, title, replay, exercise, text => this.listen(text), correct => {
      const activity: Practice = { type: 'math', contentId: exercise.id, skill: exercise.type };
      if (!correct) {
        if (paid) {
          if (!this.errors) paid.assist();
          this.record(activity, 'error');
        }
        return ++this.errors;
      }
      this.done = true;
      this.stopAudio();
      if (paid) {
        paid.solve(exercise.id);
        this.record(activity, this.errors ? 'assisted' : 'independent');
      }
      if (exercise.type !== 'ORDER_NUMBERS') this.timer = window.setTimeout(() => this.dialog.close(), education.returnDelay);
      return this.errors;
    });
    await closed;
  }

  open(guide: Guide, onReturn?: () => void, required?: RequiredQuestion) {
    if (this.dialog.open) return;
    this.required = required;
    this.onReturn = onReturn;
    this.pause(true);
    this.dialog.querySelector<HTMLImageElement>('#guide img')!.src = guide.portrait;
    this.dialog.querySelector('#guide span')!.textContent = guide.name;
    this.dialog.showModal();
    this.start(required?.mode ?? 'complete');
  }

  private record(activity: Practice, outcome: Outcome) {
    void savePractice(activity, outcome).catch(() => {
      this.dialog.querySelector<HTMLElement>('#practice-warning')!.hidden = false;
    });
  }

  private start(mode: Mode | 'read') {
    this.reading?.destroy();
    this.reading = undefined;
    this.errors = this.required?.helped ? 1 : 0;
    this.dialog.querySelector<HTMLButtonElement>('form button')!.disabled = false;
    this.cancelDrag();
    this.stopAudio();
    this.done = false;
    this.placed = {};
    this.selected = undefined;
    for (const b of this.dialog.querySelectorAll<HTMLButtonElement>('[data-mode]')) {
      b.hidden = !!this.required && b.dataset.mode !== mode;
      b.disabled = !!this.required;
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    }
    const root = this.dialog.querySelector<HTMLElement>('#reading')!;
    root.hidden = mode !== 'read';
    this.dialog.querySelector('section')!.hidden = mode === 'read';
    if (mode === 'read') {
      this.puzzle = undefined;
      this.reading = new ReadingPanel(root, this.source.open().reading(), text => this.listen(text),
        p => this.record(p, 'guided'), () => this.dialog.close());
      return;
    }
    this.mode = mode;
    this.puzzle = this.required?.puzzle ?? this.source.open()(mode);
    this.word.replaceChildren();
    this.answers.replaceChildren();
    this.dialog.querySelector('#clue')!.textContent = this.puzzle?.emoji ?? '';
    this.dialog.querySelector<HTMLButtonElement>('#listen')!.disabled = !this.puzzle;
    if (!this.puzzle) {
      this.message.textContent = 'Aucun mot disponible. Essaie l’autre jeu !';
      return;
    }
    this.bank = createAnswerBank(this.puzzle);
    this.message.textContent = 'Touche une tuile ou glisse-la dans une case.';
    this.render();
    this.dialog.querySelector('section')!.scrollTop = 0;
    this.listen();
  }

  private render() {
    const p = this.puzzle!;
    const texts = placementTexts(this.bank, this.placed);
    this.word.replaceChildren();
    const next = this.selected ?? p.slots.find(s => !this.placed[s.segmentIndex])?.segmentIndex;
    p.segments.forEach((segment, i) => {
      const value = texts[i];
      this.word.append(p.gaps?.[i] ?? '');
      if (p.slots.some(s => s.segmentIndex === i)) {
        const slot = tile(value ?? '');
        slot.dataset.slot = String(i);
        slot.classList.toggle('selected', next === i);
        if (value) slot.dataset.answer = this.placed[i]!;
        else {
          slot.setAttribute('aria-label', 'Case ' + (i + 1));
          slot.onclick = () => { this.selected = i; this.render(); };
        }
        this.word.append(slot);
      } else {
        const fixed = document.createElement('span');
        fixed.classList.toggle('silent', !!p.silentSegmentIndexes?.includes(i));
        fixed.textContent = segment;
        this.word.append(fixed);
      }
    });
    this.word.append(p.gaps?.[p.segments.length] ?? '');
    this.answers.replaceChildren(...availableAnswers(this.bank, this.placed).map(a => {
      const b = tile(a.text);
      b.dataset.answer = a.id;
      return b;
    }));
  }

  private answer(button: HTMLButtonElement, destination?: number) {
    if (!this.puzzle || this.done || !this.dialog.open || !this.dialog.contains(button)) return;
    const from = button.dataset.slot === undefined ? undefined : Number(button.dataset.slot);
    if (from !== undefined && destination === undefined) {
      this.placed = removeOccurrence(this.placed, from);
      this.selected = from;
      this.render();
      return;
    }
    const to = destination ?? this.selected ?? this.puzzle.slots.find(s => !this.placed[s.segmentIndex])?.segmentIndex;
    if (to === undefined) return;
    const result = placeOccurrence(this.puzzle, this.bank, this.placed, to, button.dataset.answer!, from);
    const activity: Practice = { type: this.mode, contentId: this.puzzle.contentId,
      skill: this.mode === 'complete' ? 'segments' : 'orthographe' };
    if (!result.accepted) {
      this.record(activity, 'error');
      this.errors++;
      if (this.errors === 1) this.required?.assist();
      this.message.textContent = this.errors === 1 ? 'Essaie encore, Milo ! Écoute bien.' : 'Regarde la case en vert.';
      if (this.errors > 1) {
        this.selected = to;
        this.render();
        if (this.errors >= 3) {
          const expected = this.puzzle.slots.find(slot => slot.segmentIndex === to)?.expected;
          const hint = [...this.answers.querySelectorAll('button')].find(b => b.textContent === expected);
          if (hint) {
            hint.classList.add('suggestion');
            this.message.textContent = 'Essaie la tuile étoilée !';
          }
        }
      }
      this.listen();
      return;
    }
    this.placed = result.placements;
    this.selected = undefined;
    this.done = result.complete;
    this.render();
    this.message.textContent = this.done ? 'Bravo Milo !' : 'Très bien, continue !';
    if (this.done) {
      if (this.required) {
        const praise = education.praise;
        this.message.textContent = praise[Math.floor(Math.random() * praise.length)]!;
        this.dialog.querySelector<HTMLButtonElement>('form button')!.disabled = true;
        this.required.solve(activity.contentId);
      }
      this.record(activity, this.errors ? 'assisted' : 'independent');
      this.answers.replaceChildren();
      this.listen();
      this.timer = window.setTimeout(() => this.dialog.close(), education.voiceTimeout);
    }
  }

  private destination(e: PointerEvent) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>('#word button[data-slot]');
  }

  private cancelDrag() {
    const drag = this.drag;
    this.drag = undefined;
    drag?.ghost?.remove();
    this.word.querySelector('.over')?.classList.remove('over');
    if (drag?.button.hasPointerCapture(drag.pointer)) drag.button.releasePointerCapture(drag.pointer);
  }

  private stopAudio() {
    if (!this.speech) return;
    this.speech = undefined;
    window.speechSynthesis?.cancel();
  }

  private listen(text = this.puzzle?.spoken) {
    this.stopAudio();
    if (!text) return;
    const fallback = () => {
      const status = this.dialog.querySelector<HTMLElement>('.math-feedback, .read-status') ?? this.message;
      if (!this.done) status.textContent = 'Son indisponible. Touche Réécouter.';
    };
    try {
      const synth = window.speechSynthesis;
      const voice = new SpeechSynthesisUtterance(text);
      voice.lang = education.language;
      voice.rate = education.rate;
      const voices = synth.getVoices();
      voice.voice = voices.find(v => v.lang.toLowerCase() === education.language.toLowerCase()) ?? voices.find(v => v.lang.startsWith('fr')) ?? null;
      voice.onend = () => {
        if (this.done && !this.math && this.speech === voice) {
          clearTimeout(this.timer);
          this.timer = window.setTimeout(() => this.dialog.close(), education.returnDelay);
        }
      };
      voice.onerror = () => { if (this.speech === voice) fallback(); };
      this.speech = voice;
      synth.speak(voice);
    } catch { fallback(); }
  }

  private finish() {
    this.math?.destroy();
    this.math = undefined;
    this.required = undefined;
    this.reading?.destroy();
    this.reading = undefined;
    clearTimeout(this.timer);
    this.stopAudio();
    this.cancelDrag();
    if (this.onReturn) this.onReturn();
    else this.pause(false);
    this.onReturn = undefined;
  }

  destroy() {
    this.math?.destroy();
    this.reading?.destroy();
    this.controller.abort();
    if (this.dialog.open) this.dialog.close();
    clearTimeout(this.timer);
    this.stopAudio();
    this.cancelDrag();
  }
}
