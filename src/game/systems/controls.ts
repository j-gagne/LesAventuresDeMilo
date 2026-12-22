import { joystickResponse } from '../../domain/joystick';
import { normalized } from '../../domain/movement';
import { settings } from '../../content/prototype-settings';
import type { Point } from '../../domain/geometry';

interface Commands {
  manual: (vector: Point, takeControl: boolean) => void;
  drag?: (start: Point, current: Point, drop: boolean) => void;
  cancelDrag?: () => void;
  destination: (point: Point) => void;
  cancel: () => void;
  toWorld: (client: Point) => Point;
}
interface Tap { id: number; client: Point; world: Point; time: number; moved: boolean }

export class Controls {
  private owner: number | null = null;
  private sector: number | null = null;
  private stick: Point = { x: 0, y: 0 };
  private tap: Tap | null = null;
  private readonly keys = new Set<string>();
  private readonly abort = new AbortController();
  private readonly reasons = new Set<string>();
  private readonly orientation = window.matchMedia('(orientation: portrait)');
  private readonly knob: HTMLElement;

  constructor(private readonly surface: HTMLElement, private readonly joystick: HTMLElement, private readonly commands: Commands) {
    this.knob = joystick.querySelector<HTMLElement>('.joystick-knob')!;
    const config = settings.joystick;
    joystick.style.setProperty('--joystick-size', `${config.size}px`);
    joystick.style.setProperty('--joystick-left', `${config.left}px`);
    joystick.style.setProperty('--joystick-bottom', `${config.bottom}px`);
    joystick.style.setProperty('--joystick-opacity', String(config.opacity));
    const options = { signal: this.abort.signal };
    joystick.addEventListener('pointerdown', this.stickDown, options);
    joystick.addEventListener('pointermove', this.stickMove, options);
    joystick.addEventListener('pointerup', this.stickEnd, options);
    joystick.addEventListener('pointercancel', this.stickEnd, options);
    joystick.addEventListener('lostpointercapture', this.stickEnd, options);
    surface.addEventListener('pointerdown', this.worldDown, options);
    surface.addEventListener('pointermove', this.worldMove, options);
    surface.addEventListener('pointerup', this.worldUp, options);
    surface.addEventListener('pointercancel', this.worldCancel, options);
    surface.addEventListener('lostpointercapture', this.worldCancel, options);
    window.addEventListener('keydown', this.keyDown, options);
    window.addEventListener('keyup', this.keyUp, options);
    window.addEventListener('blur', () => this.setSuspended('focus', true), options);
    window.addEventListener('focus', () => this.setSuspended('focus', false), options);
    window.addEventListener('pagehide', () => this.setSuspended('page', true), options);
    window.addEventListener('pageshow', () => this.setSuspended('page', false), options);
    document.addEventListener('visibilitychange', () => this.setSuspended('visibility', document.hidden), options);
    this.orientation.addEventListener('change', () => this.setSuspended('orientation', this.orientation.matches), options);
    window.addEventListener('resize', () => this.reset(), options);
    window.visualViewport?.addEventListener('resize', () => this.reset(), options);
    this.setSuspended('orientation', this.orientation.matches);
    this.setSuspended('visibility', document.hidden);
  }

  setTransition(active: boolean) { this.setSuspended('transition', active); }
  setVillage(open: boolean) { this.setSuspended('village', open); }
  setChallenge(open: boolean): void { this.setSuspended('challenge', open); }
  setBag(open: boolean): void { this.setSuspended('bag', open); }
  setDialogue(open: boolean): void { this.setSuspended('dialogue', open); }
  get suspended(): boolean { return this.reasons.size > 0; }
  private setSuspended(reason: string, active: boolean): void {
    // Un focus/pageshow initial ou répété n'est pas une reprise d'interruption.
    if (this.reasons.has(reason) === active) return;
    if (active) this.reasons.add(reason); else this.reasons.delete(reason);
    this.surface.dataset.suspended = String(this.suspended);
    this.reset();
  }
  reset(): void {
    this.commands.cancelDrag?.();
    const owner = this.owner;
    const tap = this.tap;
    this.owner = null;
    this.tap = null;
    this.sector = null;
    this.stick = { x: 0, y: 0 };
    this.keys.clear();
    this.knob.style.transform = 'translate(0px, 0px)';
    this.joystick.dataset.active = 'false';
    if (owner !== null && this.joystick.hasPointerCapture(owner)) this.joystick.releasePointerCapture(owner);
    if (tap && this.surface.hasPointerCapture(tap.id)) this.surface.releasePointerCapture(tap.id);
    this.commands.cancel();
  }
  destroy(): void { this.reset(); this.abort.abort(); }
  private emit(takeControl = false): void {
    const has = (...codes: string[]) => codes.some((code) => this.keys.has(code));
    const keyboard = normalized({
      x: Number(has('ArrowRight', 'KeyD')) - Number(has('ArrowLeft', 'KeyA', 'KeyQ')),
      y: Number(has('ArrowDown', 'KeyS')) - Number(has('ArrowUp', 'KeyW', 'KeyZ')),
    });
    this.commands.manual(this.owner !== null ? this.stick : keyboard, takeControl);
  }
  private readonly stickDown = (event: PointerEvent): void => {
    event.preventDefault();
    if (this.suspended || this.owner !== null || event.button !== 0) return;
    this.reset();
    this.surface.focus({ preventScroll: true });
    this.owner = event.pointerId;
    this.joystick.setPointerCapture(event.pointerId);
    this.joystick.dataset.active = 'true';
    this.emit(true);
    this.stickMove(event);
  };
  private readonly stickMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.owner) return;
    event.preventDefault();
    const rect = this.joystick.getBoundingClientRect();
    const offset = { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
    const radius = rect.width * 0.36;
    const response = joystickResponse(offset, radius, this.sector, settings.joystick);
    this.stick = response.vector;
    this.sector = response.sector;
    const length = Math.hypot(offset.x, offset.y);
    const factor = length > radius ? radius / length : 1;
    this.knob.style.transform = `translate(${offset.x * factor}px, ${offset.y * factor}px)`;
    this.emit();
  };
  private readonly stickEnd = (event: PointerEvent): void => {
    if (event.pointerId !== this.owner) return;
    this.reset();
  };
  private readonly worldDown = (event: PointerEvent): void => {
    event.preventDefault();
    if (this.suspended || this.owner !== null || this.keys.size || event.button !== 0 || this.tap) return;
    this.surface.focus({ preventScroll: true });
    const client = { x: event.clientX, y: event.clientY };
    this.tap = { id: event.pointerId, client, world: this.commands.toWorld(client), time: performance.now(), moved: false };
    this.surface.setPointerCapture(event.pointerId);
  };
  private readonly worldMove = (event: PointerEvent): void => {
    if (!this.tap || event.pointerId !== this.tap.id) return;
    if (Math.hypot(event.clientX - this.tap.client.x, event.clientY - this.tap.client.y) > settings.tap.tolerance) this.tap.moved = true;
    if (this.tap.moved) this.commands.drag?.(this.tap.world, this.commands.toWorld({ x: event.clientX, y: event.clientY }), false);
  };
  private readonly worldUp = (event: PointerEvent): void => {
    if (!this.tap || event.pointerId !== this.tap.id) return;
    this.worldMove(event);
    const tap = this.tap;
    this.tap = null;
    if (this.surface.hasPointerCapture(event.pointerId)) this.surface.releasePointerCapture(event.pointerId);
    if (!this.suspended && tap.moved) this.commands.drag?.(tap.world, this.commands.toWorld({ x: event.clientX, y: event.clientY }), true);
    if (!this.suspended && this.owner === null && !this.keys.size && !tap.moved && performance.now() - tap.time <= settings.tap.maxDurationMs) this.commands.destination(tap.world);
  };
  private readonly worldCancel = (event: PointerEvent): void => {
    if (this.tap?.id === event.pointerId) { this.tap = null; this.commands.cancelDrag?.(); this.commands.cancel(); }
  };
  private isMovementKey(event: KeyboardEvent): boolean { return ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyQ'].includes(event.code); }
  private readonly keyDown = (event: KeyboardEvent): void => {
    if (event.code === 'Escape') { this.reset(); return; }
    if (this.suspended || !this.isMovementKey(event) || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable="true"]'))) return;
    event.preventDefault();
    // Un keydown répété après une interruption ne doit pas réactiver une touche oubliée.
    if (event.repeat && !this.keys.has(event.code)) return;
    const tap = this.tap;
    this.tap = null;
    if (tap) this.commands.cancelDrag?.();
    if (tap && this.surface.hasPointerCapture(tap.id)) this.surface.releasePointerCapture(tap.id);
    this.keys.add(event.code);
    this.emit(true);
  };
  private readonly keyUp = (event: KeyboardEvent): void => {
    if (!this.isMovementKey(event)) return;
    this.keys.delete(event.code);
    this.emit();
  };
}
