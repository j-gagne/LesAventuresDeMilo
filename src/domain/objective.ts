import { trail } from '../content/tracks';
import { fragments,quest } from '../content/tornMap';
import { assembling,nextTrack,canFind,type Journey } from './journey';
import type { Passage } from './passages';
import type { Destination } from './destinations';

export function localFragment(j:Journey,zone:string) {
  return fragments.find(f=>f.zone===zone && f.id!=='map.za' && canFind(j,f.id));
}

export function objective(j:Journey,zone:string,exits:Passage[],resident?:Destination):Destination|undefined {
  if (!['axe','pickaxe','watering-can'].every(id=>j.completed.includes(id)) ||
    j.completed.includes(trail) || assembling(j)) return;
  const local=localFragment(j,zone);
  if (local) return {...local,name:'Morceau de carte · '+local.name};
  const next=j.completed.includes(quest) ? nextTrack(j) : fragments.find(f=>!j.steps?.includes(f.id));
  const destination=next?.zone ?? 'erables-village';
  if (zone===destination) return next && 'hint' in next ? next : resident;
  return exits.find(e=>e.target===destination) ?? exits.find(e=>e.target==='erables-village') ?? exits[0];
}
