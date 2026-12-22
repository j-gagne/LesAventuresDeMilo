import type { Point } from '../domain/geometry';
import { distance } from '../domain/geometry';
import type { Route } from '../domain/navigation';
import type { Destination } from '../domain/destinations';
import { action, art, el, pictureOf } from './villageArt';

export interface MapData {
  objectiveId?: string;
  zoneName: string;
  width: number;
  height: number;
  player: Point;
  terrain: HTMLCanvasElement;
  places: Destination[];
  route: (d: Destination) => Route;
  travel: (d: Destination) => void;
  inside: boolean;
}

export function showMap(root: HTMLElement, map: MapData, focus?: string) {
  const viewport = el('div', '', 'map-window');
  const plane = el('div', '', 'map-plane');
  const side = el('div', '', 'map-side');
  const info = el('div', '', 'map-info');
  const list = el('select');
  list.setAttribute('aria-label', 'Destination');
  list.append(new Option('Choisir un lieu', ''));
  side.append(el('h2', map.zoneName), list, info);
  const zooms = el('div', '', 'map-zooms');
  viewport.append(plane, zooms);
  root.replaceChildren(viewport, side);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  line.setAttribute('viewBox', '0 0 ' + map.width + ' ' + map.height);
  const path = document.createElementNS(line.namespaceURI!, 'polyline');
  line.append(path);
  plane.append(map.terrain, line);
  const pin = (p: Point, node: HTMLElement) => {
    node.style.left = (p.x / map.width * 100) + '%';
    node.style.top = (p.y / map.height * 100) + '%';
    plane.append(node);
  };
  let scale = 1, x = 0, y = 0;
  const base = () => Math.min((viewport.clientWidth-16) / map.width, (viewport.clientHeight-16) / map.height);
  const clamp = (offset: number, size: number, content: number) =>
    content < size ? (size - content) / 2 : Math.max(size - content, Math.min(0, offset));
  function position() {
    const w = map.width * base() * scale, h = map.height * base() * scale;
    x = clamp(x, viewport.clientWidth, w);
    y = clamp(y, viewport.clientHeight, h);
    Object.assign(plane.style, { width: w + 'px', height: h + 'px', transform: 'translate(' + x + 'px,' + y + 'px)' });
    plane.classList.toggle('wide', scale >= 1.6);
    const px=x+w*map.player.x/map.width, py=y+h*map.player.y/map.height;
    milo.classList.toggle('above',py>viewport.clientHeight-64);
    milo.style.setProperty('--offset',px<24?'6px':px>viewport.clientWidth-24?'-40px':'-18px');
    zooms.classList.toggle('upper',map.places.some(p=>p.direction &&
      x+w*p.x/map.width<136 && y+h*p.y/map.height>viewport.clientHeight-76) ||
      (px<136 && py>viewport.clientHeight-88));
  }
  function zoom(value: number, center = { x: viewport.clientWidth / 2, y: viewport.clientHeight / 2 }) {
    const next = Math.max(1, Math.min(5, value));
    x = center.x - (center.x - x) * next / scale;
    y = center.y - (center.y - y) * next / scale;
    scale = next;
    position();
  }
  function select(d: Destination, center = false) {
    if (center) {
      scale = 2;
      x = viewport.clientWidth / 2 - d.x * base() * scale;
      y = viewport.clientHeight / 2 - d.y * base() * scale;
      position();
    }
    list.value = d.id;
    for (const b of plane.querySelectorAll('button')) b.classList.toggle('selected', b.dataset.pin === d.id);
    const route = map.route(d);
    path.setAttribute('points', route.path.map(p => p.x + ',' + p.y).join(' '));
    const at = route.path.at(-1);
    plane.querySelector('.pin-end')?.remove();
    if (at) pin(at, el('span', '', 'pin-end'));
    const go = action('Y aller →', () => map.travel(d), 'green');
    go.disabled = route.status === 'unreachable';
    const hint = go.disabled ? 'Chemin inaccessible.' : route.status === 'adjusted' ? 'Arrivée à proximité.' :
      map.inside ? 'Milo sortira par la porte.' : '';
    info.replaceChildren();
    if (d.image) info.append(pictureOf(d.image));
    info.append(el('strong', d.name));
    if (d.note) info.append(el('span', d.note));
    if (d.gift) info.append(el('span', 'Cadeau à récupérer !'));
    if (hint) info.append(el('small', hint));
    info.append(go);
  }
  for (const d of map.places) {
    list.append(new Option(d.name + (d.gift ? ' 🎁' : d.note ? ' !' : ''), d.id));
    const b = action('', () => select(d), d.resident ? 'map-person' : 'map-site');
    b.dataset.pin = d.id;
    if (d.direction) {
      b.classList.add('map-exit');
      b.dataset.arrow = {north:'↑',south:'↓',east:'→',west:'←'}[d.direction];
    }
    b.setAttribute('aria-label', d.name);
    b.title = d.name;
    if (d.image) b.append(pictureOf(d.image));
    else b.append(el('span', d.name));
    if (d.gift) b.append(pictureOf(art(d.id === 'za' ? 'violet' : 'vert'), 'Cadeau'));
    else if (d.note) b.append(el('b', '!'));
    pin(d, b);
  }
  const milo = el('div', '', 'map-milo');
  const portrait=el('div','','map-face');
  portrait.append(pictureOf(art('face'), 'Milo'), el('span', 'Milo'));
  milo.append(portrait);
  pin(map.player, milo);
  const choose = (id: string) => {
    const d = map.places.find(p => p.id === id);
    if (d) select(d, true);
  };
  list.onchange = () => choose(list.value);
  zooms.append(action('−', () => zoom(scale / 1.5)), action('+', () => zoom(scale * 1.5)));
  const pointers = new Map<number, Point>();
  let moved = false, start: Point | undefined;
  const local = (e: PointerEvent | WheelEvent) => {
    const rect = viewport.getBoundingClientRect();
    return { x: e.clientX - rect.x, y: e.clientY - rect.y };
  };
  viewport.onpointerdown = e => {
    if (e.button || zooms.contains(e.target as Node)) return;
    const p = local(e);
    if (!pointers.size) { start = p; moved = false; }
    else moved = true;
    pointers.set(e.pointerId, p);
    viewport.setPointerCapture(e.pointerId);
  };
  viewport.onpointermove = e => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    const p = local(e);
    pointers.set(e.pointerId, p);
    if (!moved && start && distance(start, p) < 6) return;
    moved = true;
    const other = [...pointers.values()].find(v => v !== p);
    if (other) zoom(scale * distance(other, p) / Math.max(1, distance(other, previous)), other);
    else { x += p.x - previous.x; y += p.y - previous.y; position(); }
  };
  viewport.onpointerup = e => {
    if (!pointers.delete(e.pointerId) || moved) return;
    const button = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>('[data-pin]');
    if (button) { button.click(); return; }
    const p = local(e);
    const point = { x: (p.x - x) / (base() * scale), y: (p.y - y) / (base() * scale) };
    if (point.x >= 0 && point.y >= 0 && point.x < map.width && point.y < map.height)
      select({ ...point, name: 'Mon repère', id: '' });
  };
  viewport.onlostpointercapture = viewport.onpointercancel = e => { pointers.delete(e.pointerId); };
  viewport.onwheel = e => { e.preventDefault(); zoom(scale * (e.deltaY < 0 ? 1.2 : 1 / 1.2), local(e)); };
  info.append(el('p', 'Touche la carte pour choisir où aller.'));
  position();
  if (focus) choose(focus);
  const resize = new ResizeObserver(position);
  resize.observe(viewport);
  return () => resize.disconnect();
}
