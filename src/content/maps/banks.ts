import type { Obstacle, Point, World } from '../../domain/geometry';
import { resourceAt, type Resource } from '../harvest';
import { tileSize as t } from './erables';
import type { Placement } from './erables-village';
import { trailFrame } from './erables-terrain';
import { forestAnchors } from './forest';
import { undergrowth } from './clearing';

type Pair = [number, number];
const columns = 96, rows = 100;
const point = (x: number, y: number): Point => ({ x: x * t, y: y * t });
const obstacles: Obstacle[] = [];
export const bankObjects: (Placement & { frame?: number })[] = [];
export const bankResources: Resource[] = [];
export const bankWorld: World = {
  id: 'berges-riviere', width: columns*t, height: rows*t, spawn: point(14, 70), obstacles,
};

export const fishingSpots = [
  { id: 'banks.west', stand: point(21,76), water: point(23,76) },
  { id: 'banks.east', stand: point(63,50), water: point(61,50) },
];
export const bankPlaces = {
  'plage': bankWorld.spawn, 'quai ouest': fishingSpots[0]!.stand, 'quai est': fishingSpots[1]!.stand,
  'moulin à eau': point(18,49), 'grande cascade': point(45,31), 'pont suspendu': point(55.5,16.5),
  'grotte': point(86,27), 'campement': point(81,87), 'îlot aux érables': point(53,64),
  'pont de l’îlot': point(59.5,72.5), 'rapides': point(55,90),
};

function block(id: string, x: number, y: number, width: number, height: number) {
  obstacles.push({ id: id + '.' + x + '.' + y, x: x-width/2, y: y-height, width, height });
}
function place(key: string, col: number, row: number, anchor: readonly number[], width = 0, height = 0, depth = row*t) {
  const {x,y} = point(col,row);
  bankObjects.push({key,x,y,anchorX:anchor[0]!,anchorY:anchor[1]!,depth});
  if (width) block(key,x,y,width,height);
}
function decor(name: keyof typeof forestAnchors, x: number, y: number, w: number, h: number) {
  place('forest.' + name,x,y,forestAnchors[name],w,h);
}

// Sommets inclusifs de l'eau. Les sections droites stabilisent les raccords des ponts et quais.
const banks = [
  [0,61,70],[7,58,65],[13,53,58],[20,53,58],[27,49,55],[34,49,55],
  [40,37,59],[45,24,63],[49,24,67],[52,27,67],[59,23,71],[67,18,68],
  [71,17,62],[79,17,62],[85,23,55],[89,35,51],[94,43,49],[100,39,46],
] as const;
const limits = Array.from({length:rows+1}, (_,y) => {
  const i = Math.max(1,banks.findIndex(([row]) => row >= y));
  const [a,l,r] = banks[i-1]!, [b,left,right] = banks[i]!;
  const u = (y-a)/(b-a);
  return [Math.round(l+(left-l)*u), Math.round(r+(right-r)*u)] as const;
});
function wet(x: number, y: number) {
  const [l,r] = limits[y]!;
  const island = ((x-53)/7)**2 + ((y-62)/7)**2 <= 1 || (x>=50 && x<=56 && y>=63 && y<=75);
  return x>=l && x<=r && !island;
}
const sand = (x: number,y: number) => ((x-18)/15)**2 + ((y-81)/16)**2 <= 1 ||
  ((x-68)/9)**2 + ((y-50)/7)**2 <= 1;
function mask(x: number,y: number, test: (x:number,y:number) => boolean) {
  return +test(x,y) + 2*+test(x+1,y) + 4*+test(x+1,y+1) + 8*+test(x,y+1);
}
const paths: Pair[][] = [
  [[87,52],[94,52]],
  [[0,73],[10,70],[14,62],[9,55],[11,49],[18,49],[29,41],[34,32],[29,23],[37,16.5],[63,16.5],[72,23],[86,27]],
  [[34,32],[45,31]], [[86,27],[80,34],[75,39],[81,47],[87,52],[83,62],[71,68],[65,72.5],[53,72.5],[53,64]],
  [[75,39],[70,49]], [[71,68],[70,77],[76,85],[81,87],[91,92],[95,100]],
  [[76,85],[64,83],[55,90]], [[17,99],[16,85]],
];
const stride = columns+1;
const road = new Uint8Array(stride*(rows+1));
for (const line of paths) for (let i=1; i<line.length; i++) {
  const [x,y] = line[i-1]!, [u,v] = line[i]!;
  const steps = Math.ceil(Math.hypot(u-x,v-y)*2);
  for (let n=0; n<=steps; n++) {
    const a = x+(u-x)*n/steps, b = y+(v-y)*n/steps;
    for (let j=Math.max(0,Math.floor(b)-1); j<=Math.min(rows,b+1.6); j++)
      for (let k=Math.max(0,Math.floor(a)-1); k<=Math.min(columns,a+1.6); k++)
        if (Math.hypot(k-a,j-b)<=1.6) road[j*stride+k]=1;
  }
}
const dirt = (x:number,y:number) => !!road[y*stride+x];
export function bankFrame(x:number,y:number) {
  const variant = Math.imul(x*379 ^ y*113,2654435761) >>> 16;
  const water = mask(x,y,wet), beach = mask(x,y,sand);
  // Les cinq rangées supplémentaires de l'atlas commencent à la tuile 42.
  if (water === 15) return 21 + variant%2;
  if (water) return beach ? 59+water : 22+water;
  if (beach) return beach === 15 ? 42+variant%4 : 45+beach;
  return trailFrame(x,y,dirt,variant);
}

const bridges: Pair[] = [[55.5,16.5],[59.5,72.5]];
for (const [x,y] of bridges) place('ext.bridge.wood',x,y+52/t,[130,108],0,0,2);
const piers: Pair[] = [[19,76],[65,50]];
for (const [x,y] of piers) {
  place('banks.pier',x,y,[96,39],0,0,2);
  for (const dx of [-2.65,0,2.65]) for (const dy of [-1,1]) {
    place('banks.post',x+dx,y+dy,[17,58],0,0,(y+dy)*t);
  }
}
function blocked(x:number,y:number) {
  return mask(x,y,wet) !== 0 &&
    !bridges.some(([cx,cy]) => y+0.5===cy && Math.abs(x+0.5-cx)<=3) &&
    !piers.some(([cx,cy]) => Math.abs(y+0.5-cy)<1 && Math.abs(x+0.5-cx)<3);
}
for (let y=0;y<rows;y++) for (let x=0;x<columns;x++) {
  if (!blocked(x,y)) continue;
  const start=x;
  while (x+1<columns && blocked(x+1,y)) x++;
  block('river',(start+x+1)*t/2,(y+1)*t,(x-start+1)*t,t);
}

place('banks.mill',19,47,[256,480],384,116);
place('banks.wheel',24.5,47,[128,230],186,85);
decor('grotto',86,25,296,90);
decor('tent',83,84,158,68);
decor('fire',79,87,82,45);
decor('log',87,88,175,43);
decor('pack',76,82,70,34);
decor('lamp',14,75,32,18);
decor('lamp',69,49,32,18);
decor('ledge',41,24,260,92);
decor('crag',45,28,240,98);
decor('crag',60,28,258,106);
decor('ledge',65,31,236,94);
decor('rubble',57,34,72,38);
decor('rubble',49,54,0,0);
decor('ledge',35,59,0,0);
decor('crag',29,80,0,0);
place('maple.autumn',54,62,[182,357],66,38);
place('ext.maple.green',83,44,[218,363],66,38);

export const cascades = [
  {x:65,y:3,scale:2.3},{x:52,y:29,scale:2.5},{x:24.75,y:49,scale:1.1},
  {x:46,y:95,scale:1.7},
];
function site(id:string,col:number,row:number,rock:boolean) {
  const {x,y} = point(col,row);
  const key = rock ? 'ext.rocks.mossy' : 'ext.maple.green';
  const base = resourceAt({key,x,y,depth:y,anchorX:rock?79:218,anchorY:rock?92:363})!;
  bankResources.push({...base,id:'banks.'+id,mandatory:true});
  block(id,x,y,rock?114:66,rock?44:38);
}
site('beach',10,70,false);
site('quay',15,67,true);
site('mill',9,46,true);
site('ridge',38,28,false);
site('falls',39,34,true);
site('bridge',68,16,false);
site('cave',79,26,true);
site('grove',88,56,false);
site('camp',74,88,true);
site('rapids',61,94,false);

const focal: Pair[] = [[18,45],[52,28],[84,25],[82,85],[16,73],[65,50],[53,64],[83,44]];
let seed = 620;
function random(n:number) {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0;
  return Math.floor(seed/4294967296*n);
}
for (let y=4;y<rows;y+=5) for (let x=2;x<columns-2;x+=6) {
  const col=x+random(3), row=y+random(2);
  if (row>=rows || focal.some(([a,b]) => Math.abs(col-a)<10 && Math.abs(row-b)<10) ||
    bankResources.some(r => Math.abs(col-r.x/t)<6 && Math.abs(row-r.y/t)<7)) continue;
  let clear=true;
  for (let j=Math.max(0,row-7);j<=row+1;j++) for (let k=col-2;k<=col+2;k++) {
    if (wet(k,j) || dirt(k,j) || sand(k,j)) clear=false;
  }
  if (clear) {
    if (random(5)) place('ext.spruce.adult',col,row,[122,333],44,30);
    else place('maple.autumn',col,row,[182,357],66,38);
  }
}
function plant(x:number,y:number,frame:number) {
  bankObjects.push({key:undergrowth.key,frame,x:x*t,y:y*t,anchorX:64,anchorY:120,depth:y*t});
}
for (let y=2;y<rows-2;y+=4) for (let x=1;x<columns-3;x+=4) {
  const col=x+random(3), row=y+random(3);
  // Laisser libres le seuil du moulin et la sortie de sa roue.
  if (col>=12 && col<=27 && row>=43 && row<=53) continue;
  if (!wet(col,row) && !sand(col,row) && !dirt(col,row) && !dirt(col,row-1))
    plant(col,row,Math.abs(col-limits[row]![0])<3 ? 9+random(4) : random(24));
}
for (const [x,y,f] of [[9,71,1],[12,72,6],[14,73,12],[16,74,10],[16,78,11],[15,79,9],
  [20,67,12],[22,67,9],[50,63,20],[51,64,7],[55,64,20],[68,52,10],[69,53,12],
  [10,48,20],[12,48,1],[83,26,5],[89,26,1],[85,86,20],[77,87,6]] as [number,number,number][]) plant(x,y,f);

// Les bouquets de roseaux suivent les deux berges, à distance des traversées.
for (let y=5; y<rows; y+=3) {
  if (bridges.some(([,row]) => Math.abs(y-row)<3) || piers.some(([,row]) => Math.abs(y-row)<3)) continue;
  const [left,right] = limits[y]!;
  const x = random(2) ? left-0.5 : right+0.5;
  place('ext.reeds',x,y,[34,56]);
  if (random(2)) place('ext.reeds',x+1,y+0.5,[34,56]);
}
for (const [x,y] of [[51,61],[56,63],[50,65],[52,66],[11,68],[8,72],[43,29],[40,30],[69,52],
  [83,29],[85,26],[14,48],[73,87],[85,85],[77,84],[67,67],[23,42],[31,25]] as Pair[]) {
  place('ext.flowers.white',x,y,[24,32]);
  place('ext.flowers.purple',x+1,y+0.5,[30,47]);
}
for (const [x,y] of [[12,76],[13.5,76],[13,75],[12,47],[13,47],[85,85]] as Pair[])
  place('ext.crate',x,y,[26,48],42,28);
for (const [x,y] of [[14,65],[27,41],[49,15],[67,72],[80,40]] as Pair[])
  place('ext.sign.direction',x,y,[34,94],24,15);
