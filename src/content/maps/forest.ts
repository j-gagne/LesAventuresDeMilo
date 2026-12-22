import { resourceAt, type Resource } from '../harvest';
import type { World, Obstacle } from '../../domain/geometry';
import type { Placement } from './erables-village';
import { trailFrame } from './erables-terrain';
import { tileSize as t } from './erables';

export const forestAnchors = {
  tent: [128, 180],
  fire: [128, 180],
  wood: [128, 180],
  bench: [128, 180],
  pack: [128, 180],
  map: [128, 180],
  lamp: [128, 180],
  tower: [256, 480],
  arch: [192, 480],
  pillar: [192, 480],
  broken: [192, 480],
  rubble: [64, 120],
  seal: [64, 120],
  stone: [64, 120],
  log: [128, 176],
  hollow: [128, 176],
  crag: [192, 240],
  ledge: [192, 240],
  grotto: [192, 240],
  cave: [192, 240],
} as const;
export const forestObjects: (Placement & { frame?: number })[] = [];
export const forestResources: Resource[] = [];
const obstacles: Obstacle[] = [];
type Pair = [number, number];
const cols = 144, rows = 100;
const trails: Pair[][] = [
  [[52,100],[52,89],[47,81],[48,74],[43,68],[43,58],[48,51],[45,42],[51,35],[67,29],[70,17],[56,10]],
  [[52,89],[36,85],[28,80],[18,80],[13,70],[18,63],[32,57],[45,61]],
  [[18,63],[13,51],[24,46],[32,49],[45,42]],
  [[48,51],[55,57],[65,59],[75,56],[80,48],[75,38],[67,29]],
  [[80,48],[88,39],[92,29],[94,24]],
  [[75,56],[72,66],[77,74],[71,82.5],[86,82.5],[97,75],[111,76],[122,70],[129,59],[129,50]],
  [[47,81],[59,85],[71,82.5]], [[111,76],[116,85],[121,91]],
  [[79,50],[87,54.5],[102,54.5],[110,61],[122,70]],
];
// Sommets de terrain précalculés. Les deux ponts ont chacun une section droite.
const stride = cols + 1;
const road = new Uint8Array(stride * (rows + 1));
for (const line of trails) for (let i = 1; i < line.length; i++) {
  const [ax, ay] = line[i - 1]!, [bx, by] = line[i]!;
  const dx = bx - ax, dy = by - ay;
  for (let y = Math.max(0, Math.floor(Math.min(ay, by) - 2)); y <= Math.min(rows, Math.max(ay, by) + 2); y++) {
    for (let x = Math.floor(Math.min(ax, bx) - 2); x <= Math.max(ax, bx) + 2; x++) {
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(x - ax - dx * u, y - ay - dy * u) <= 1.65) road[y * stride + x] = 1;
    }
  }
}
const dirt = (x: number, y: number) => !!road[y * stride + x];
const bends: Pair[] = [[0,125],[12,125],[24,114],[32,114],[44,100],[51,94],[58,94],[72,86],[79,78],[86,78],[100,55]];
const river = Array.from({ length: rows + 1 }, (_, y) => {
  const i = bends.findIndex(([row]) => row >= y);
  const [end, right] = bends[i]!;
  if (!i) return right;
  const [start, left] = bends[i - 1]!;
  return Math.round(left + (right - left) * (y - start) / (end - start));
});
const wet = (x: number, y: number) => (x >= river[y]! - 2 && x <= river[y]! + 3) ||
  ((x - 21) / 10) ** 2 + ((y - 93) / 5) ** 2 <= 1;
// Raccord de l’arche sans modifier le semis déterministe de la forêt.
const forestPath = (x: number,y: number) => dirt(x,y) ||
  (y>=48 && y<=54 && Math.abs(x-(129+(54-y)*0.6))<=1.6);
export function forestFrame(x: number, y: number) {
  const variant = Math.imul(x * 379 ^ y * 113, 2654435761) >>> 16;
  const mask = +wet(x,y) + 2 * +wet(x+1,y) + 4 * +wet(x+1,y+1) + 8 * +wet(x,y+1);
  return mask ? mask === 15 ? 21 + variant % 2 : 22 + mask : trailFrame(x, y, forestPath, variant);
}
function block(id: string, x: number, y: number, width: number, height: number) {
  obstacles.push({ id: id + '.' + x + '.' + y, x: x - width / 2, y: y - height, width, height });
}
for (let y = 0; y < rows; y++) {
  if (y === 54 || y === 82) {
    const x = (river[y]! + 0.5) * t;
    forestObjects.push({ key: 'ext.bridge.wood', x, y: y*t + 68, anchorX: 130, anchorY: 108, depth: 2 });
    continue;
  }
  for (let x = 0; x < cols; x++) {
    if (forestFrame(x,y) < 21) continue;
    const start = x;
    while (x + 1 < cols && forestFrame(x + 1,y) >= 21) x++;
    block('water', (start+x+1)*t/2, (y+1)*t, (x-start+1)*t, t);
  }
}
function decor(name: keyof typeof forestAnchors, col: number, row: number, w: number, h: number) {
  const [anchorX, anchorY] = forestAnchors[name];
  const x = col*t, y = row*t;
  forestObjects.push({ key: 'forest.' + name, x, y, anchorX, anchorY, depth: y });
  if (w) block(name, x, y, w, h);
}
// Les points ouverts devant les monuments servent aussi à vérifier la navigation.
export const landmarks = {
  observatoire: [24,46], campement: [28,80], cercle: [64,55], grotte: [94,24],
  refuge: [56,10], ruines: [129,59], tronc: [121,91], 'pont nord': [94,54.5], 'pont sud': [78,82.5], entrée: [52,94],
} satisfies Record<string, Pair>;
decor('tower',24,44,266,97);
decor('lamp',30,46,38,18);
decor('tent',26,77,152,63);
decor('wood',20,77,110,40);
decor('fire',30,81,92,42);
decor('bench',35,81,144,42);
decor('pack',23,80,71,32);
decor('map',27,83,0,0);
decor('crag',85,21,244,106);
decor('cave',94,22,290,114);
decor('ledge',103,21,250,111);
decor('grotto',56,8,284,94);
decor('arch',129,54,0,0);
for (const x of [124.9,133.1]) block('arch',x*t,54*t,86,68);
decor('pillar',120,58,96,63);
decor('broken',136,62,93,54);
decor('rubble',123,60,61,36);
decor('hollow',121,89,196,65);
decor('log',111,90,193,42);
for (const [x,y] of [[58,54],[59,50],[61,48],[67,48],[69,50],[70,54],[67,56],[61,56]] as Pair[]) decor('stone',x,y,60,36);
decor('seal',64,51,85,51);
for (const [x,y,frame] of [
  [43,95,2],[45,95,6],[60,94,1],[59,95,20],[48,91,0],[56,92,8],[49,97,16],[57,98,19],
  [23,78,5],[33,78,18],[20,81,0],[24,83,9],[34,84,20],[37,82,2],
  [19,45,1],[21,45,7],[28,45,18],[31,47,19],[25,49,6],
  [58,55,1],[59,55,5],[61,57,20],[67,57,20],[65,52,7],[63,52,7],[69,55,0],
  [88,22,1],[90,22,6],[98,22,3],[100,23,7],[55,9,8],[60,9,0],
  [120,59,1],[123,61,6],[133,55,0],[136,63,1],[124,90,8],[118,90,4],
] as [number, number, number][]) {
  forestObjects.push({ key:'region.sous-bois',frame,x:x*t,y:y*t,anchorX:64,anchorY:120,depth:y*t });
}
for (const y of [7,11,28,31]) {
  forestObjects.push({ key: 'forest.waterfall', frame: 0, x: (river[y]!+0.5)*t, y: y*t, anchorX: 96, anchorY: 64, depth: 1 });
}

function harvestSite(name: string, col: number, row: number, rock = false, autumn = false) {
  const x = col*t, y = row*t;
  const [key, anchorX, anchorY] = rock ? ['ext.rocks.mossy',79,92] as const :
    autumn ? ['maple.autumn',182,357] as const : ['ext.maple.green',218,363] as const;
  forestResources.push({ ...resourceAt({ key,x,y,anchorX,anchorY,depth:y })!, id: 'forest.' + name });
  block(name,x,y,rock ? 114 : 66,rock ? 44 : 38);
}
harvestSite('entry-maple',46,94);
harvestSite('entry-rock',58,94,true);
harvestSite('camp',36,76,false,true);
harvestSite('pond',11,86);
harvestSite('lookout',32,43,true);
harvestSite('west',39,60);
harvestSite('ring',54,52,false,true);
harvestSite('north',63,17);
harvestSite('cave',88,26,true);
harvestSite('ridge',79,32,true);
harvestSite('bank',66,76);
harvestSite('east',105,62,false,true);
harvestSite('ruins',116,65,true);
harvestSite('log',128,86);
harvestSite('south',91,90,true);

// Grappes déterministes. Garder une marge au sud des chemins pour les cimes.
let seed = 611;
function jitter(n: number) {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
  return Math.floor(seed / 4294967296 * n);
}
const reserves: Pair[] = [[24,42],[28,77],[64,51],[94,21],[56,7],[129,54],[121,88],[52,94]];
function open(x: number, y: number, tree: boolean) {
  if (reserves.some(([a,b]) => Math.abs(x-a)<10 && Math.abs(y-b)<9)) return false;
  if (forestResources.some(r => Math.abs(x-r.x/t)<6 && Math.abs(y-r.y/t)<6)) return false;
  for (let row = Math.max(0,y-(tree ? 7 : 1)); row <= Math.min(rows,y+1); row++) {
    for (let col = x-2; col <= x+2; col++) if (wet(col,row) || dirt(col,row)) return false;
  }
  return true;
}
for (let y=4; y<rows; y+=5) for (let x=2; x<cols-2; x+=6) {
  const col = x+jitter(3), row = y+jitter(3);
  if (row >= rows || !open(col,row,true)) continue;
  const [key,anchorX,anchorY] = jitter(5) === 0 ? ['maple.autumn',182,357] as const :
    jitter(3) === 0 ? ['ext.maple.green',218,363] as const : ['ext.spruce.adult',122,333] as const;
  forestObjects.push({key,x:col*t,y:row*t,anchorX,anchorY,depth:row*t});
  block(key,col*t,row*t,56,36);
}
for (let y=2; y<rows; y+=4) for (let x=2; x<cols-2; x+=4) {
  const col = x+jitter(3), row = y+jitter(3);
  if (row >= rows || !open(col,row,false)) continue;
  forestObjects.push({key:'region.sous-bois',frame:jitter(24),x:col*t,y:row*t,anchorX:64,anchorY:120,depth:row*t});
}
export const forestWorld: World = {
  id: 'foret-erables', width: cols*t, height: rows*t, spawn: { x:52*t, y:94*t }, obstacles,
};
