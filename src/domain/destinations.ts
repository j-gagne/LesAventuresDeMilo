import type { Facing } from './movement';
import type { Resource } from '../content/harvest';
import { cottage } from '../content/house';
import { villageObjects } from '../content/maps/erables-village';
import { bridge } from '../content/maps/erables-terrain';
import { settings } from '../content/prototype-settings';
import type { Point } from './geometry';
import { distance } from './geometry';
import type { Navigation } from './navigation';
import { stage, resourceApproach } from './harvest';
import { villageResources } from './journey';
import type { Save } from './inventory';

export interface Destination extends Point {
  id: string;
  name: string;
  direction?: Facing;
  resident?: string;
  image?: string;
  note?: string;
  gift?: boolean;
}

const landmarks: Record<string, string> = {
  'ext.bakery': 'Boulangerie', 'ext.carpenter': 'Menuiserie', 'ext.general-store': 'Magasin',
  'ext.library': 'Bibliothèque', 'ext.town-hall': 'Mairie', 'ext.fountain': 'Fontaine',
  'ext.dock.fishing': 'Quai', 'ext.gate.closed': 'Potager',
};

export function places(save: Save, player: Point, nav: Navigation): Destination[] {
  const result: Destination[] = [
    { ...cottage, id: 'home', name: 'Maison' },
    { ...bridge, id: 'bridge', name: 'Pont' },
    ...villageObjects.flatMap(p => landmarks[p.key] ? [{
      id: p.key, name: landmarks[p.key]!, x: p.x, y: p.y + (p.key === 'ext.dock.fishing' ? -96 : 30),
    }] : []),
  ];
  for (const id of ['tree', 'vegetable']) {
    const eligible = villageResources.filter(r => id === 'tree' ? r.tool === 'axe' :
      r.tool === 'watering-can' && r.base !== 'strawberry');
    const priority = (r: typeof eligible[number]) => stage(save,r) === 'waiting' ? 3 :
      save.adventure?.pending[r.id] ? 0 : stage(save,r) === 'ripe' || save.harvest?.[r.id]?.hits ? 1 : 2;
    eligible.sort((a,b) => priority(a) - priority(b) || distance(a,player) - distance(b,player));
    for (const r of eligible) {
      const p = resourceApproach(r, nav.world);
      if (!p || nav.findPath(player, p, 0).status === 'unreachable') continue;
      result.push({ ...p, id, name: id === 'tree' ? 'Érable' : 'Légume' });
      break;
    }
  }
  return result;
}

export function localPlaces(landmarks: Record<string,Point>, resources: Resource[], nav: Navigation): Destination[] {
  const result: Destination[] = Object.entries(landmarks).map(([name,p]) => ({
    x:p.x,y:p.y,id:'site.'+name,name:name.charAt(0).toUpperCase()+name.slice(1),
  }));
  const counts = new Map<string,number>();
  for (const r of resources) {
    const p = resourceApproach(r,nav.world);
    if (!p) continue;
    const label = r.tool==='axe' ? 'Érable' : r.tool==='pickaxe' ? (r.iron?'Fer':'Rocher') :
      r.base==='strawberry' ? 'Fraisier' : 'Pommier';
    const count = (counts.get(label) ?? 0)+1;
    counts.set(label,count);
    result.push({...p,id:r.id,name:label+' '+count});
  }
  return result;
}

export function itinerary(nav: Navigation, player: Point, target: Destination) {
  const route = nav.findPath(player, target, target.resident || target.id === 'home' ? 0 : settings.navigation.fallbackRadius);
  if (!target.resident || route.status === 'unreachable') return route;
  // Garder la dernière portion libre devant l’habitant, qui attend Milo pendant le trajet.
  const path = [...route.path];
  const end = path.at(-1)!;
  const previous = path.at(-2);
  if (previous) {
    const space = Math.min(48, distance(previous, end));
    const ratio = space / (distance(previous, end) || 1);
    path[path.length - 1] = { x: end.x + (previous.x - end.x) * ratio, y: end.y + (previous.y - end.y) * ratio };
  }
  return { ...route, path };
}
