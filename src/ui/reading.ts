import {
  createReadingState, moveReadingSlider, readingExerciseComplete, readingSessionComplete,
  READING_THRESHOLD, silentRanges, type DisplayedReadingUnit, type SilentRange,
} from '@j-gagne/milo-learning-engine';
import type { Reading } from '../domain/challenge';
import type { Practice } from '../domain/practice';

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, label = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = label;
  return el;
}

function marked(text: string, ranges: SilentRange[], offset = 0) {
  const span = node('span', '');
  let cursor = 0;
  for (const [from, to] of ranges) {
    const start = Math.max(0, from - offset), end = Math.min(text.length, to - offset);
    if (start >= end) continue;
    span.append(text.slice(cursor, start), node('span', 'quiet', text.slice(start, end)));
    cursor = end;
  }
  span.append(text.slice(cursor));
  return span;
}

function slider(label: string, initial: number, reached: boolean, move: (v: number) => void) {
  const rail = node('div', 'sound-rail');
  const thumb = node('span', 'sound-thumb', '›');
  rail.append(thumb);
  rail.tabIndex = 0;
  rail.setAttribute('role', 'slider');
  rail.setAttribute('aria-label', label);
  rail.setAttribute('aria-valuemin', '0');
  rail.setAttribute('aria-valuemax', '100');
  rail.classList.toggle('reached', reached);
  let value = initial;
  function paint(v: number) {
    value = Math.max(0, Math.min(100, v));
    rail.setAttribute('aria-valuenow', String(Math.round(value)));
    rail.style.setProperty('--position', String(value / 100));
    if (value >= READING_THRESHOLD) rail.classList.add('reached');
  }
  paint(initial);
  function set(v: number) {
    paint(v);
    move(value);
  }
  let drag: { id: number; start: number; value: number; distance: number } | undefined;
  rail.onpointerdown = e => {
    if (drag || e.button || !e.isPrimary || e.target !== thumb) return;
    e.preventDefault();
    rail.focus({ preventScroll: true });
    drag = { id: e.pointerId, start: e.clientX, value, distance: Math.max(1, rail.clientWidth - thumb.offsetWidth) };
    rail.setPointerCapture(e.pointerId);
  };
  const update = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) set(drag.value + (e.clientX - drag.start) * 100 / drag.distance);
  };
  rail.onpointermove = update;
  rail.onpointerup = e => { update(e); if (drag?.id === e.pointerId) drag = undefined; };
  rail.onlostpointercapture = rail.onpointercancel = () => { drag = undefined; };
  rail.onkeydown = e => {
    const keys: Record<string, number> = { ArrowRight: value + 10, ArrowUp: value + 10, ArrowLeft: value - 10,
      ArrowDown: value - 10, Home: 0, End: 100, PageUp: value + 20, PageDown: value - 20 };
    if (Object.hasOwn(keys, e.key)) { e.preventDefault(); set(keys[e.key]!); }
  };
  return rail;
}

export class ReadingPanel {
  private index = 0;
  private readonly lines = new Map<string, { values: number[]; reached: boolean[] }>();
  private readonly area = node('div', 'reading-area');
  private readonly status = node('div', 'read-status');
  private readonly dots = node('div', 'read-dots');
  private width = 0;
  private readonly observer = new ResizeObserver(() => {
    if (this.area.clientWidth !== this.width) this.layout();
  });
  private readonly previous = node('button', '', '‹');
  private readonly next = node('button', '', '›');
  private state: ReturnType<typeof createReadingState>;
  private hints = 0;

  constructor(private readonly root: HTMLElement, private readonly session: Reading,
    private readonly speak: (text: string, learning?: boolean) => void, private readonly record: (p: Practice) => void,
    exit: () => void) {
    this.state = createReadingState(session.pages);
    if (!session.pages.length) { root.textContent = 'Pas de lecture pour le moment.'; return; }
    const controls = node('div', 'read-controls');
    const replay = node('button', '', 'Réécouter'), help = node('button', '', 'Aide');
    this.previous.setAttribute('aria-label', 'Exercice précédent');
    this.next.setAttribute('aria-label', 'Exercice suivant');
    this.status.setAttribute('role', 'status');
    this.previous.onclick = () => this.show(this.index - 1);
    this.next.onclick = () => {
      if (this.index + 1 < session.pages.length) this.show(this.index + 1);
      else if (readingSessionComplete(this.state)) exit();
    };
    replay.onclick = () => speak(this.page.displayedUnits.map(unit => unit.segments
      .filter(s => !s.silent).map(s => session.pronounce(s.unitId, s.text)).join(', ')).join('. '));
    help.onclick = () => {
      const target = this.area.querySelector<HTMLElement>('.sound-rail:not(.reached)');
      if (!target) { replay.click(); return; }
      this.area.querySelector('.hint')?.classList.remove('hint');
      target.classList.add('hint');
      target.scrollIntoView({ block: 'nearest' });
      const first = this.hints++ === 0;
      this.status.textContent = first ? 'Glisse le bouton doré vers la droite.' : 'Écoute, puis dis-le en glissant.';
      speak(first ? this.status.textContent : target.dataset.sound!, !first);
    };
    controls.append(this.previous, replay, this.dots, help, this.next);
    root.replaceChildren(this.status, this.area, controls);
    this.show(0);
    this.observer.observe(this.area);
  }

  private get page() { return this.session.pages[this.index]!; }

  private show(index: number) {
    this.speak('');
    this.index = index;
    this.hints = 0;
    this.area.scrollTop = 0;
    this.layout();
    this.navigation();
  }

  private navigation() {
    const all = readingSessionComplete(this.state);
    this.status.textContent = all ? 'Bravo, tu as tout parcouru !' : readingExerciseComplete(this.state, this.index)
      ? 'Bravo ! Continue à ton rythme.' : 'Dis le son en glissant.';
    this.dots.replaceChildren(...this.session.pages.map((_, i) => {
      const dot = node('span', readingExerciseComplete(this.state, i) ? 'checked' : '');
      if (i === this.index) dot.setAttribute('aria-current', 'step');
      return dot;
    }));
    const last = this.index === this.session.pages.length - 1;
    this.previous.disabled = this.index === 0;
    this.next.disabled = last && !all;
    this.next.textContent = last && all ? '✓' : '›';
    this.next.setAttribute('aria-label', last && all ? 'Terminer' : 'Exercice suivant');
  }

  private move(i: number, value: number) {
    const before = readingExerciseComplete(this.state, this.index);
    this.state = moveReadingSlider(this.state, this.index, i, value);
    if (!before && readingExerciseComplete(this.state, this.index)) {
      this.record({ type: 'reading', contentId: this.page.id, skill: this.page.displayedUnits.some(u => u.isSentence)
        ? 'lecture-phrase' : 'lecture-orale' });
      this.navigation();
    }
  }

  private layout() {
    this.width = this.area.clientWidth;
    const hint = this.hints && this.area.querySelector('.hint:not(.reached)');
    this.area.replaceChildren();
    let offset = 0;
    this.page.displayedUnits.forEach((unit, index) => {
      const base = offset;
      offset += unit.segments.length;
      if (unit.isSentence) { this.sentence(unit, index, base); return; }
      const group = node('div', 'reading-group');
      group.append(marked(unit.display, silentRanges(unit.display, unit.segments)));
      const track = node('div', 'reading-tracks');
      unit.segments.forEach((s, i) => {
        const pos = base + i;
        const control = s.silent ? node('span', 'no-sound') : slider('Prononcer ' + s.text + ', morceau ' + (pos + 1),
          this.state.values[this.index]![pos]!, this.state.reached[this.index]![pos]!, v => this.move(pos, v));
        control.style.width = Math.max(100, Array.from(s.text).length * 28) + 'px';
        control.dataset.sound = this.session.pronounce(s.unitId, s.text);
        track.append(control);
      });
      group.append(track);
      this.area.append(group);
    });
    if (hint) this.area.querySelector('.sound-rail:not(.reached)')?.classList.add('hint');
  }

  private sentence(unit: DisplayedReadingUnit, index: number, base: number) {
    const words = unit.display.match(/\s*\S+\s*/gu) ?? [unit.display];
    const key = this.index + ':' + index;
    const line = this.lines.get(key) ?? { values: words.map(() => 0), reached: words.map(() => false) };
    this.lines.set(key, line);
    const ranges = silentRanges(unit.display, unit.segments, true);
    const sample = node('span', 'line-sample');
    this.area.append(sample);
    let offset = 0;
    for (let start = 0; start < words.length;) {
      let end = start + 1;
      const width = (limit: number) => {
        sample.textContent = words.slice(start, limit).join('').trimEnd();
        return sample.getBoundingClientRect().width;
      };
      while (end < words.length && width(end + 1) <= this.area.clientWidth - 20) end++;
      const left = start, right = end;
      const group = node('div', 'reading-group sentence');
      group.style.width = Math.max(120, Math.ceil(width(end)) + 8) + 'px';
      const text = node('span', 'line-text');
      const parts = words.slice(left, right).map((word, i) => {
        const part = marked(i === right - left - 1 ? word.trimEnd() : word, ranges, offset);
        offset += word.length;
        return part;
      });
      text.append(...parts);
      const highlight = (v: number) => parts.forEach((span, i) => span.classList.toggle('read', i < parts.length * v / 100));
      const initial = Math.min(...line.values.slice(left, right));
      highlight(initial);
      const control = slider('Prononcer ' + text.textContent, initial, line.reached.slice(left, right).every(Boolean), v => {
        highlight(v);
        line.values.fill(v, left, right);
        if (v >= READING_THRESHOLD) line.reached.fill(true, left, right);
        if (line.reached.every(Boolean)) unit.segments.forEach((_, i) => this.move(base + i, 100));
      });
      control.dataset.sound = unit.segments.filter(s => !s.silent).map(s => this.session.pronounce(s.unitId, s.text)).join(', ');
      group.append(text, control);
      this.area.append(group);
      start = end;
    }
    sample.remove();
  }

  destroy() { this.observer.disconnect(); this.root.replaceChildren(); }
}
