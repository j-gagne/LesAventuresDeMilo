import type { Obstacle, World } from '../../domain/geometry';
import { resourceAt, type Resource } from '../harvest';
import { tileSize as t } from './erables';
import { trailFrame } from './erables-terrain';
import type { Placement } from './erables-village';
import { forestAnchors } from './forest';

type Pair = [number, number];
const columns = 150, rows = 80;
const point = (x: number, y: number) => ({ x: x*t, y: y*t });
const obstacles: Obstacle[] = [];
export const meadowObjects: (Placement & { frame?: number })[] = [];
export const meadowResources: Resource[] = [];
export const meadowWorld: World = {
  id: 'prairie-sauvage', width: columns*t, height: rows*t, spawn: point(26, 55), obstacles,
};
export const mill = point(22, 39);
export const pasture = { ...point(32, 63), width: 23*t, height: 10*t };
export const meadowPlaces = {
  'verger': meadowWorld.spawn, 'moulin à vent': point(28, 30.5), 'porte du moulin': point(22, 41),
  'champ de fleurs': point(75, 24),
  'étang': point(83, 38), 'saules pleureurs': point(108, 46), 'belvédère': point(131, 16),
  'grotte champêtre': point(138, 35), 'pâturage': point(48, 68), 'fraisiers': point(16, 66),
};

const paths: Pair[][] = [
  [[133,7],[133,4]],
  [[0,49],[12,48],[22,41],[34,43],[44,39],[51,32],[46,27],[34,22],[15,19]],
  [[51,32],[63,27],[75,24],[93,17],[115,19],[131,16],[133,7]],
  [[131,16],[140,23],[138,35],[125,40],[113,45],[108,46],[104,39],[94,36],[83,38]],
  [[125,40],[134,53],[126,61],[109,55],[108,46]],
  [[34,43],[31,39],[28,30.5],[34,22]],
  [[34,43],[29,49],[26,55],[19,61],[16,66]],
  [[26,55],[41,56],[53,60],[64,67],[62,80]], [[64,67],[79,63],[93,68],[104,74]],
  [[57,63],[48,68]], [[44,39],[51,44],[55,51]],
];
// Rasteriser les sentiers aux sommets des tuiles une fois, avant la construction du sol.
const stride = columns+1;
const roads = new Uint8Array(stride*(rows+1));
for (const line of paths) for (let i=1; i<line.length; i++) {
  const [x,y] = line[i-1]!, [u,v] = line[i]!;
  const steps = Math.ceil(Math.hypot(u-x,v-y)*2);
  for (let n=0; n<=steps; n++) {
    const a = x+(u-x)*n/steps, b = y+(v-y)*n/steps;
    for (let j=Math.max(0,Math.floor(b)-1); j<=Math.min(rows,b+1.6); j++)
      for (let k=Math.max(0,Math.floor(a)-1); k<=Math.min(columns,a+1.6); k++)
        if (Math.hypot(k-a,j-b)<=1.6) roads[j*stride+k]=1;
  }
}
const dirt = (x:number,y:number) => !!roads[y*stride+x];
function wet(x: number, y: number) {
  return ((x-76)/16)**2 + ((y-49)/8.5)**2 <= 1 ||
    ((x-89)/11)**2 + ((y-54)/7)**2 <= 1 ||
    (y>=54 && Math.abs(x-90-(y-54)*1.26-2*Math.sin(y/3))<3.2);
}
function mask(x: number, y: number) {
  return +wet(x,y) + 2*+wet(x+1,y) + 4*+wet(x+1,y+1) + 8*+wet(x,y+1);
}
export function meadowFrame(x: number, y: number) {
  const variant = Math.imul(x*379 ^ y*113,2654435761) >>> 16;
  const water = mask(x,y);
  return water ? water === 15 ? 21 + variant%2 : 22 + water : trailFrame(x,y,dirt,variant);
}
function block(id: string, x: number, y: number, width: number, height: number) {
  obstacles.push({ id: id + '.' + x + '.' + y, x: x-width/2, y: y-height, width, height });
}
for (let y=0; y<rows; y++) for (let x=0; x<columns; x++) {
  if (!mask(x,y)) continue;
  const start = x;
  while (x+1<columns && mask(x+1,y)) x++;
  block('water',(start+x+1)*t/2,(y+1)*t,(x-start+1)*t,t);
}
function place(key: string, col: number, row: number, anchor: readonly [number,number], w=0, h=0) {
  const {x,y} = point(col,row);
  meadowObjects.push({key,x,y,anchorX:anchor[0],anchorY:anchor[1],depth:y});
  if (w) block(key,x,y,w,h);
}
function rock(name: keyof typeof forestAnchors, col: number, row: number, w: number, h: number) {
  place('forest.'+name,col,row,forestAnchors[name],w,h);
}
place('meadow.mill',22,39,[256,480],248,110);
place('meadow.willow1',108,44,[256,480],112,48);
place('meadow.willow2',58,46,[256,480],108,44);
place('meadow.willow2',101,36,[256,480],108,44);
rock('arch',131,13,0,0);
for (const x of [126.9,135.1]) block('arch',x*t,13*t,86,68);
rock('crag',118,13,250,110);
rock('ledge',109,14,230,85);
rock('ledge',121,26,220,85);
rock('grotto',138,33,284,103);
rock('rubble',144,34,70,38);
rock('rubble',77,40,70,38);
rock('rubble',85,61,70,38);
for (const [x,y] of [[63,48],[70,44],[71,45],[75,46],[88,53],[92,55],[85,55],[97,56]] as Pair[])
  place('ext.lilies',x,y,[42,36]);
for (const [x,y] of [[66,49],[82,44],[96,53],[100,64]] as Pair[])
  place('ext.river.rocks',x,y,[34,38]);
for (const [x,y] of [[32,41],[60,67],[49,30],[127,19],[116,46]] as Pair[])
  place('ext.sign.direction',x,y,[34,94],24,16);
for (const [x,y] of [[16,39],[17.5,39],[28,41],[13,64]] as Pair[])
  place('ext.crate',x,y,[26,48],42,30);
place('ext.harvest-basket',22.25,56,[30,48],42,25);
place('ext.harvest-basket',14,67,[30,48],42,25);

// Le pâturage reste libre. Une ouverture au nord-est donne sur le chemin.
function fence(col: number, row: number, count: number) {
  for (let i=0; i<count; i++) place('ext.fence.horizontal',col+3*i,row,[50,48],96,12);
}
fence(33,74,8);
fence(33,63,5);
fence(8,40,3);
fence(30,36,4);
fence(107,17,3);
for (let y=64; y<=74; y+=1.5) place('ext.fence.vertical',31.5,y,[26,57],18,48);

function fruit(id: string, col: number, row: number, apple: boolean) {
  const {x,y} = point(col,row);
  const base = apple ? 'apple-tree' : 'strawberry';
  meadowResources.push({id:'meadow.'+id,key:'ext.'+base+'.ripe',base,x,y,depth:y,
    anchorX:apple?112:30,anchorY:apple?186:42,tool:'hand',mandatory:true,
    rewards:[{item:apple?'apple':'strawberry',quantity:1}]});
  if (apple) block(id,x,y,52,26);
}
fruit('orchard-east',20,55,true);
fruit('orchard-west',8,55,true);
fruit('orchard-north',14,51,true);
fruit('orchard-south',14,60,true);
fruit('berry-west',12,65,false);
fruit('berry-east',19,66,false);
fruit('berry-south',17,69,false);
function site(id: string, col: number, row: number, stone=false) {
  const {x,y} = point(col,row);
  const key = stone ? 'ext.rocks.mossy' : 'ext.maple.green';
  const r = resourceAt({key,x,y,depth:y,anchorX:stone?79:218,anchorY:stone?92:363})!;
  meadowResources.push({...r,id:'meadow.'+id,mandatory:true});
  block(id,x,y,stone?114:66,stone?44:38);
}
site('mill',14,32);
site('pasture',37,59,true);
site('flowers',71,20);
site('pond',91,39,true);
site('lookout',118,22,true);
site('cave',128,34);
site('stream',114,66,true);
site('south',73,72);

// Les groupes de fleurs ont une teinte dominante et une bordure irrégulière.
let seed=630;
function random() {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
const clusters: [number,number,number,number,number[]][] = [
  [68,34,14,5,[0,1,6,6,9]], [87,26,14,6,[0,2,3,8,9]], [45,49,9,4,[4,5,6,17]],
  [80,70,13,6,[1,4,5,6,7]], [99,76,9,4,[0,2,8,16]], [124,50,13,6,[0,3,14,17]],
  [135,69,12,6,[5,6,9,23]], [47,16,12,6,[0,3,4,22]], [9,38,6,4,[10,11,13]],
  [25,72,6,5,[0,4,5,14]], [65,56,8,3,[7,9,18,19]], [109,28,8,4,[0,5,16]],
];
function flower(col: number, row: number, frame: number) {
  const a = Math.floor(col), b = Math.floor(row);
  if (mask(a,b) || dirt(a,b) || dirt(a,b-1) || dirt(a+1,b) ||
    meadowResources.some(r => Math.hypot(col-r.x/t,row-r.y/t)<2.8)) return;
  const x = Math.round(col*t), y = Math.round(row*t);
  meadowObjects.push({key:'meadow.flowers',frame,x,y,anchorX:64,anchorY:120,depth:y});
}
for (const [cx,cy,w,h,frames] of clusters) {
  for (let y=cy-h; y<cy+h; y+=2) for (let x=cx-w; x<cx+w; x+=3) {
    if (((x-cx)/w)**2+((y-cy)/h)**2 > 0.75+random()*0.4) continue;
    flower(x+random(),y+random(),frames[Math.floor(random()*frames.length)]!);
  }
}
for (let y=4; y<rows; y+=6) for (let x=2; x<columns-2; x+=6) {
  const col=x+Math.floor(random()*3), row=y+Math.floor(random()*2);
  if (col<31 || col>55 || row<63 || row>74) {
    if (y<=10 || col>=145 || (col<10 && row<34)) {
      if (col>=125 && col<=139) continue;
      place('ext.spruce.adult',col,row,[122,333],44,30);
    } else if (random()<0.57 && Math.hypot(col-22,row-39)>8) flower(col,row,Math.floor(random()*24));
  }
}
for (let y=40; y<78; y+=2) for (let x=58; x<135; x++) {
  if (mask(x,y) && mask(x,y)!==15 && random()<0.5) place('ext.reeds',x,y,[34,56]);
}
