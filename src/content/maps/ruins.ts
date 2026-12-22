import type { Obstacle, World } from '../../domain/geometry';
import { resourceAt, type Resource } from '../harvest';
import { tileSize as t } from './erables';
import type { Placement } from './erables-village';
import { forestAnchors } from './forest';

type Pair = [number, number];
const cols = 102, rows = 80;
const at = (x: number, y: number) => ({ x: x*t, y: y*t });
const obstacles: Obstacle[] = [];
export const ruinObjects: (Placement & { frame?: number })[] = [];
export const ruinResources: Resource[] = [];
export const ruinWorld: World = {
  id: 'ruines-oubliees', width: cols*t, height: rows*t, spawn: at(12,65), obstacles,
};

export const bridges = [at(23.5,34.5), at(32.5,61.5)];
export const arches = [
  { ...at(44,40), key:'forest.arch' },
  { ...at(70,21), key:'ruins.ivy' },
];
export const stairs = [at(70,38), at(48,59)];
export const plaza = at(48,47);
export const chambers = [
  { id:'prisms', entrance:at(88,20), center:at(88,13) },
  { id:'roots', entrance:at(76,72), center:at(76,65) },
];
export const ruinPlaces = {
  'entrée': ruinWorld.spawn, 'pont sud': bridges[1]!, 'pont des cascades': bridges[0]!,
  'arche ancienne': at(44,41), 'place des symboles': plaza, 'grand escalier': at(70,39),
  'autel oublié': at(70,15), 'passage souterrain': at(88,23), 'pierre gravée': at(76,75),
};
export const ruinFalls = [{x:18.5,y:19,scale:2}, {x:24,y:44,scale:1.4}, {x:40,y:72,scale:1.2}];

// Rivière en escalier. Les tabliers de neuf tuiles couvrent les deux rives mixtes.
const bends: Pair[] = [[0,17],[22,18],[31,23],[39,23],[45,24],[57,32],[65,32],[72,40],[80,50]];
const river = Array.from({length:rows+1}, (_,y) => {
  const i = Math.max(1,bends.findIndex(([row]) => y<=row));
  const [a,l] = bends[i-1]!, [b,r] = bends[i]!;
  return Math.round(l+(r-l)*(y-a)/(b-a));
});
const wet = (x:number,y:number) => x>=river[y]!-2 && x<=river[y]!+3;
const paths: Pair[][] = [
  [[2,48],[7,48],[10,47]],
  [[6,80],[12,65],[20,61.5],[42,61.5],[48,60],[48,47],[44,40],[44,29],[36,23]],
  [[12,65],[10,47],[15,34.5],[33,34.5],[44,40]],
  [[48,47],[61,48],[70,41],[70,15],[58,12]],
  [[70,24],[78,26],[88,23],[94,31],[90,42],[87,54],[92,64],[88,75],[76,75]],
  [[61,48],[72,51],[87,54]], [[48,60],[58,64],[62,75],[76,75]],
];
const stride = cols+1;
const paved = new Uint8Array(stride*(rows+1));
for (const line of paths) for (let i=1; i<line.length; i++) {
  const [ax,ay]=line[i-1]!, [bx,by]=line[i]!;
  const length = Math.ceil(Math.hypot(bx-ax,by-ay)*2);
  for (let step=0; step<=length; step++) {
    const cx=ax+(bx-ax)*step/length, cy=ay+(by-ay)*step/length;
    for (let y=Math.ceil(cy-2); y<=Math.min(cy+2,rows); y++)
      for (let x=Math.ceil(cx-2); x<=cx+2; x++)
        if (Math.hypot(x-cx,y-cy)<=2) paved[y*stride+x]=1;
  }
}
for (let y=0;y<=rows;y++) for (let x=0;x<=cols;x++) {
  if (Math.hypot(x-48,y-47)<=7 || chambers.some(c =>
    Math.abs(c.center.x/t-x)<=8 && Math.abs(c.center.y/t-y)<=7)) paved[y*stride+x]=1;
}
const stone = (x:number,y:number) => !!paved[y*stride+x];
function mask(x:number,y:number,test:typeof wet) {
  return +test(x,y) + 2*+test(x+1,y) + 4*+test(x+1,y+1) + 8*+test(x,y+1);
}
export function ruinFrame(x:number,y:number) {
  const variant = Math.imul(x*379 ^ y*113,2654435761) >>> 16;
  const water=mask(x,y,wet), floor=mask(x,y,stone);
  if (water===15) return 21+variant%2;
  if (water) return floor ? 59+water : 22+water;
  return floor===15 ? 42+(x%2)+2*(y%2) : floor ? 45+floor : 3+variant%4;
}

function block(id:string,x:number,y:number,width:number,height:number) {
  obstacles.push({id:id+'.'+x+'.'+y,x:x-width/2,y:y-height,width,height});
}
for (let row=0; row<rows; row++) {
  if (bridges.some(p => Math.abs(p.y/t-row-0.5)<=1)) continue;
  const a=river[row]!, b=river[row+1]!;
  block('water', (a+b+1)*t/2, (row+1)*t, (7+Math.abs(a-b))*t, t);
}
for (const {x,y} of arches) for (const side of [-1,1]) block('arch',x+side*106,y,84,62);
for (const {x,y} of stairs) for (const side of [-1,1]) block('rail',x+side*114,y,60,246);

function place(key:string,col:number,row:number,anchor:readonly [number,number],w=0,h=0,frame?:number) {
  const {x,y}=at(col,row);
  ruinObjects.push({key,x,y,anchorX:anchor[0],anchorY:anchor[1],depth:y,...(frame===undefined?{}:{frame})});
  if (w) block(key,x,y,w,h);
}
function wall(start:number,end:number,row:number) {
  for (let x=start; x<end; x+=3) place('ruins.wall',x+1.5,row,[48,60],96,30);
}
function upright(col:number,start:number,end:number) {
  for (let y=start; y<=end; y+=1.5) place('ruins.upright',col,y,[20,82],40,48);
}
// Deux salles accessibles à pied. Le mur d'entrée se dissipe près du sceau.
for (const room of chambers) {
  const x=room.entrance.x/t, y=room.entrance.y/t;
  wall(x-9,x+9,y-14);
  upright(x-9,y-13.5,y);
  upright(x+9,y-13.5,y);
  wall(x-10.5,x-1.5,y);
  wall(x+1.5,x+10.5,y);
}
// Raccords sur la grille des parapets, avec une ouverture de six tuiles pour les marches.
wall(55,67,34); wall(73,79,34);
wall(36,45,55); wall(51,60,55);
wall(28,37,27); wall(47,56,27);
wall(60,66,58);
wall(6,15,40);
function monument(name:keyof typeof forestAnchors,x:number,y:number,w:number,h:number) {
  place('forest.'+name,x,y,forestAnchors[name],w,h);
}
for (const [x,y] of [[6,62],[17,57],[32,47],[38,40],[51,39],[59,44],[78,47],[91,50],[64,19],[76,19]] as Pair[])
  monument('pillar',x,y,84,50);
for (const [x,y] of [[9,31],[33,30],[37,52],[54,54],[60,32],[76,37],[85,44],[61,66],[94,72]] as Pair[])
  monument('broken',x,y,80,48);
monument('ledge',10,22,246,85);
monument('crag',26,20,242,93);
monument('ledge',36,13,242,99);
monument('crag',54,23,222,98);
monument('ledge',83,37,230,79);
monument('crag',56,73,246,94);
for (const [x,y,frame] of [
  [16,62,7],[8,59,3],[14,39,16],[30,31,12],[35,41,4],[39,48,18],[56,44,9],
  [65,43,23],[82,52,3],[55,59,21],[64,56,0],[70,11,22],[64,14,3],[74,15,18],
  [81,25,7],[96,25,12],[83,66,16],[69,66,16],[82,13,4],[94,13,4],[61,71,9],
] as [number,number,number][]) place('ruins.engravings',x,y,[64,120],65,35,frame);

export const crystals: [number,number,number][] = [
  [15,66,2],[18,59,5],[9,45,0],[30,38,4],[34,50,7],[41,43,3],[52,43,2],[55,50,1],
  [41,53,8],[57,60,9],[64,39,6],[77,40,11],[68,14,0],[72,14,3],[85,21,4],[91,21,5],
  [83,10,14],[92,10,15],[87,9,3],[90,11,0],[72,70,12],[80,70,13],[70,62,10],[82,62,11],
];
for (const [x,y] of crystals) block('crystal',x*t,y*t,74,32);

function site(id:string,col:number,row:number,tree=false) {
  const {x,y}=at(col,row);
  const base=resourceAt({key:tree?'ext.maple.green':'ext.rocks.mossy',x,y,depth:y,
    anchorX:tree?218:79,anchorY:tree?363:92})!;
  ruinResources.push({...base,id:'ruins.'+id,mandatory:true});
  block(id,x,y,tree?66:114,tree?38:44);
}
site('gate',7,66);
site('wood',9,53,true);
site('falls',14,27);
site('arch',36,35);
site('court',55,40);
site('altar',58,17,true);
site('stairs',74,44);
site('east',95,46,true);
site('roots',61,61);
site('south',88,70);

for (const [x,y] of [[3,42],[4,75],[20,74],[36,21],[52,14],[68,8],[94,39],[96,62],[53,68]] as Pair[])
  place('maple.autumn',x,y,[182,357],66,38);
for (let x=3; x<98; x+=5) {
  if (!wet(x,5)) place('ext.spruce.adult',x,4+(x%3),[122,333],44,30);
  if (x>14 && x<38) place('ext.spruce.adult',x,78,[122,333],44,30);
}
for (let y=8; y<77; y+=4) for (let x=3; x<100; x+=5) {
  const variant=Math.imul(x*471 ^ y*359,2654435761)>>>16;
  const col=x+variant%3, row=y+(variant%2);
  if (col>=cols || mask(col,row,wet) || mask(col,row,stone)) continue;
  if (variant%3===0) place('ext.flowers.white',col,row,[24,32]);
  else place('region.sous-bois',col,row,[64,120],0,0,[0,2,4,6,16,20][variant%6]!);
}
for (const [x,y] of [[19,26],[21,39],[23,43],[26,50],[31,59],[34,65],[42,73]] as Pair[])
  place('ext.lilies',x,y,[42,36]);
