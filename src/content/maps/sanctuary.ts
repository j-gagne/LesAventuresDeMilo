import type { Obstacle, Point, World } from '../../domain/geometry';
import { resourceAt, type Resource } from '../harvest';
import { tileSize as t } from './erables';
import { trailFrame } from './erables-terrain';
import type { Placement } from './erables-village';
import { forestAnchors } from './forest';

type Pair = [number,number];
type Site = [number,number,number];
const at = (col:number,row:number) => ({x:col*t,y:row*t});
const cols=80, rows=48;
const obstacles: Obstacle[] = [];
export const sanctuaryObjects: (Placement & {frame?:number})[] = [];
export const sanctuaryResources: Resource[] = [];
export const sanctuaryWorld: World = {
  id:'sanctuaire-secret', width:cols*t, height:rows*t, spawn:at(10,39), obstacles,
};
export const tree = at(51,28);
export const circle = at(65,32);
export const arch = at(10,26);
export const reserve = at(69,43);
export const bridges = [at(24.5,20.5),at(24.5,41.5)];
export const sanctuaryFalls = [{x:24.5,y:10,scale:1.55},{x:24.5,y:15,scale:1.55},{x:24.5,y:26,scale:1.35}];
export const sanctuaryPlaces = {
  'entrée':sanctuaryWorld.spawn, 'arche fleurie':at(10,27), 'cascades':bridges[0]!,
  'bassin cristallin':at(36,41.5), 'pont sud':bridges[1]!, 'arbre ancestral':at(51,30),
  'entre les racines':at(51,27), 'sous la canopée':at(51,18), 'feuillage rose':at(35,15),
  'cercle de pierres':circle, 'caverne lumineuse':at(72,21),
};

const paths: Pair[][] = [
  [[6,48],[10,39],[10,26],[15,20.5],[30,20.5],[36,24],[40,25],[45,29],[51,30]],
  [[10,39],[16,41.5],[36,41.5],[45,40],[51,36],[51,27]],
  [[51,30],[57,32],[65,32],[72,28],[72,21],[64,17],[51,18],[39,16],[30,20.5]],
  [[51,36],[58,38],[65,32]], [[15,20.5],[13,14],[18,10]],
];
const road = new Uint8Array((cols+1)*(rows+1));
for (const path of paths) for (let i=1;i<path.length;i++) {
  const [x,y]=path[i-1]!, [ex,ey]=path[i]!;
  const steps=Math.ceil(Math.hypot(ex-x,ey-y)*2);
  for (let k=0;k<=steps;k++) {
    const cx=x+(ex-x)*k/steps, cy=y+(ey-y)*k/steps;
    for (let b=Math.ceil(cy-2);b<=Math.min(rows,cy+2);b++)
      for (let a=Math.ceil(cx-2);a<=cx+2;a++)
        if (Math.hypot(a-cx,b-cy)<=1.7) road[b*(cols+1)+a]=1;
  }
}
const dirt = (x:number,y:number) => !!road[y*(cols+1)+x] || Math.hypot(x-65,y-32)<5;
function wet(x:number,y:number) {
  const bend = Math.max(0,y-43);
  return (x>=22-bend && x<=27-bend) || ((x-34)/12)**2+((y-33)/6.5)**2<=1;
}
export function sanctuaryFrame(x:number,y:number) {
  const mask=+wet(x,y)+2*+wet(x+1,y)+4*+wet(x+1,y+1)+8*+wet(x,y+1);
  const variant=Math.imul(x*379 ^ y*113,2654435761)>>>16;
  return mask ? mask===15 ? 21+variant%2 : 22+mask : trailFrame(x,y,dirt,variant);
}
function block(id:string,{x,y}:Point,width:number,height:number) {
  obstacles.push({id:id+'.'+x+'.'+y,x:x-width/2,y:y-height,width,height});
}
for (let y=0;y<rows;y++) {
  const bridge=bridges.find(p=>p.y===(y+0.5)*t);
  if (bridge) {
    sanctuaryObjects.push({key:'ext.bridge.wood',x:bridge.x,y:bridge.y+52,anchorX:130,anchorY:108,depth:2});
    continue;
  }
  for (let x=0;x<cols;x++) {
    if (sanctuaryFrame(x,y)<21) continue;
    const start=x;
    while (x+1<cols && sanctuaryFrame(x+1,y)>=21) x++;
    block('water',at((start+x+1)/2,y+1),(x-start+1)*t,t);
  }
}

// Le creux central reste ouvert depuis le sud. Le feuillage ne bloque pas la marche.
block('trunk',at(51,25.75),244,110);
for (const side of [-1,1]) {
  block('root',at(51+side*3.5,27.5),148,96);
  block('root',at(51+side*7,26.5),84,44);
  block('arch',at(10+side*3.3,26),84,64);
}
export function underTree(p:Point) {
  const h=tree.y-p.y;
  return h>48 && h<890 && Math.abs(p.x-tree.x)<(h<265 ? 215 : h>740 ? 335 : 505);
}

function decor(name:keyof typeof forestAnchors,x:number,y:number,w:number,h:number) {
  const [anchorX,anchorY]=forestAnchors[name];
  const p=at(x,y);
  sanctuaryObjects.push({key:'forest.'+name,...p,depth:p.y,anchorX,anchorY});
  block(name,p,w,h);
}
decor('cave',72,19,268,100);
decor('crag',18,8,204,85);
decor('ledge',31,12,212,88);
decor('broken',5,32,74,42);
decor('pillar',16,30,80,54);
decor('broken',37,13,76,42);
decor('ledge',70,40,238,72);
decor('crag',76,44,166,78);
decor('ledge',14,47,186,66);
export const stones: Site[] = [
  [60,30,0],[62,28,2],[65,27,5],[68,28,1],[70,30,3],[69,35,8],[61,35,9],
  [5,21,10],[16,24,11],[7,15,7],[34,21,8],[58,12,15],[73,25,4],
];
for (const [x,y] of stones) block('stone',at(x,y),64,36);
export const lanterns: Site[] = [
  [7,38,12],[13,28,14],[19,19,12],[30,19,13],[19,40,13],[30,40,12],
  [48,32,13],[54,32,13],[68,21,14],[76,21,12],[63,37,12],[67,37,14],
];
for (const [x,y] of lanterns) block('lamp',at(x,y),38,24);
export const gems: Site[] = [
  [5,41,3],[16,15,0],[30,16,5],[39,22,4],[42,28,3],[60,27,2],[66,20,1],
  [74,20,4],[76,33,3],[57,42,0],[39,45,5],[34,7,1],[55,8,3],[10,9,2],
];
for (const [x,y] of gems) block('gem',at(x,y),70,32);
export const blossoms: Site[] = [
  [13,40,8],[6,28,15],[18,22,1],[29,23,17],[33,26,8],[38,26,15],[44,29,8],
  [47,29,15],[55,29,1],[58,29,8],[59,35,17],[71,34,1],[72,17,15],[66,17,8],
  [40,17,17],[32,40,1],[41,40,15],[49,39,8],[54,36,15],[62,42,8],[73,45,1],
];
for (const [x,y,frame] of [[29,31,7],[33,36,22],[38,31,22],[42,34,7],[25,37,22]] as Site[])
  sanctuaryObjects.push({key:'sanctuary.flora',...at(x,y),anchorX:64,anchorY:120,frame,depth:2});

function site(id:string,x:number,y:number,maple=false) {
  const p=at(x,y);
  const base=resourceAt({...p,key:maple?'ext.maple.green':'ext.rocks.mossy',depth:p.y,
    anchorX:maple?218:79,anchorY:maple?363:92})!;
  sanctuaryResources.push({...base,id:'sanctuary.'+id,mandatory:true});
  block(id,p,maple?66:114,maple?38:44);
}
site('entrance',15,39,true);
site('arch',6,24);
site('spring',18,12);
site('pool',31,24);
site('grove',36,10,true);
site('east',75,29,true);
site('bank',47,43);
site('path',61,16);

function spruce(x:number,y:number) {
  const p=at(x,y);
  sanctuaryObjects.push({key:'ext.spruce.adult',...p,anchorX:122,anchorY:333,depth:p.y});
  block('spruce',p,44,30);
}
for (let x=3;x<80;x+=5) if (!wet(x,6)) spruce(x,5+x%3);
for (let y=11;y<48;y+=6) { spruce(2,y); spruce(79,y+1); }
for (const [x,y] of [[11,34],[19,34],[28,8],[61,9],[68,13],[53,47],[61,46],[9,47]] as Pair[]) spruce(x,y);
const frames=[0,2,3,4,5,9,10,11,12,13,14,16,19,20,21,23];
for (let y=3;y<48;y+=3) for (let x=1;x<79;x+=4) {
  const seed=Math.imul(471*x ^ 359*y,2654435761)>>>16;
  const col=x+seed%3, row=y+(seed%2);
  const p=at(col,row);
  if (col>=cols || sanctuaryFrame(col,row)<3 || sanctuaryFrame(col,row)>6 ||
      Math.hypot(p.x-reserve.x,p.y-reserve.y)<112 || Math.hypot(p.x-tree.x,p.y-tree.y)<270 ||
      obstacles.some(o=>p.x>o.x-24 && p.x<o.x+o.width+24 && p.y>o.y-16 && p.y<o.y+o.height+40)) continue;
  sanctuaryObjects.push({key:'sanctuary.flora',...p,depth:2,anchorX:64,anchorY:120,frame:frames[seed%frames.length]!});
}
