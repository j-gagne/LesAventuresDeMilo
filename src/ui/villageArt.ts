import kit from '../../art/incoming/pnj-v2/manifest.json';
import { assetUrl } from '../platform/assetUrl';

export const art = (name: string) => assetUrl('assets/phase5d/' + name + '.png', import.meta.env.BASE_URL);
export function character(id: string) {
  const person = kit.characters.find(c => c.id === id)!;
  return { name: person.name, image: assetUrl('assets/characters/pnj/' + person.portrait, import.meta.env.BASE_URL) };
}
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, label = '', cls = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = label;
  return node;
}
export function pictureOf(src: string, alt = '') {
  const image = new Image();
  image.src = src;
  image.alt = alt;
  image.draggable = false;
  return image;
}
export function action(label: string, run: () => void, cls = '') {
  const b = el('button', label, cls);
  b.onclick = run;
  return b;
}
