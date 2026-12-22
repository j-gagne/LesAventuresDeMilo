import { expect, it } from 'vitest';
import { ruinWorld as world, ruinResources, ruinPlaces, arches, bridges, chambers, stairs, ruinFrame } from '../../src/content/maps/ruins';
import { villageWorld } from '../../src/content/maps/erables-village';
import { settings } from '../../src/content/prototype-settings';
import { Navigation } from '../../src/domain/navigation';
import { canTravel, isFree } from '../../src/domain/collisions';
import { offer, resourceApproach } from '../../src/domain/harvest';
import { spawn, attempt } from '../../src/domain/adventure';
import { emptySave } from '../../src/domain/inventory';
import { reconcile, villageResources } from '../../src/domain/journey';
import { erablesPickups } from '../../src/content/erables-pickups';
import { erablesChests } from '../../src/content/erables-chests';
import { archive, parseArchive } from '../../src/domain/portableSave';
import { resumeZone } from '../../src/domain/zonePosition';

it('relie les chambres, tous les repères et chaque récolte sans traverser la rivière à pied', () => {
  expect([world.width,world.height]).toEqual([102*32,80*32]);
  const foot = settings.footprint;
  const nav = new Navigation(world, foot, settings.navigation.cellSize);
  for (const {x,y} of [...arches,...stairs]) {
    expect(canTravel({x,y:y-260},{x,y:y+20},world,foot)).toBe(true);
    expect(isFree({x:x+106,y:y-20},world,foot)).toBe(false);
  }
  for (const {entrance:{x,y}} of chambers) {
    expect(canTravel({x,y:y+96},{x,y:y-96},world,foot)).toBe(true);
    expect(isFree({x:x-70,y:y-10},world,foot)).toBe(false);
  }
  const goals = {...ruinPlaces, ...Object.fromEntries(chambers.map(c => [c.id,c.center])), ...Object.fromEntries(ruinResources.map(r => [r.id,resourceApproach(r,world)]))};
  for (const [id,point] of Object.entries(goals)) {
    expect(point,id).toBeDefined();
    const route = nav.findPath(world.spawn,point!,0);
    expect(route.status,id).toBe('found');
    expect(route.path.slice(1).every((p,i) => canTravel(route.path[i]!,p,world,foot)),id).toBe(true);
  }
  for (const {x,y} of bridges) {
    const cross = (row:number) => canTravel({x:x-144,y:row},{x:x+144,y:row},world,foot);
    expect(cross(y)).toBe(true);
    expect(cross(y-64)).toBe(false);
  }
  const checkpoint = {zone:world.id,point:world.spawn,villageReturn:villageWorld.spawn,facing:'east'};
  expect(resumeZone(checkpoint,true)).toEqual(checkpoint);
  expect(resumeZone(checkpoint,false).zone).toBe(villageWorld.id);
  const frames = new Set<number>();
  for (let y=0;y<80;y++) for(let x=0;x<102;x++) frames.add(ruinFrame(x,y));
  expect([...frames].every(i => Number.isInteger(i) && i>=0 && (i<37 || (i>=42 && i<74)))).toBe(true);
  // Quatre dalles, douze contours sans diagonales isolées et deux rives des ponts.
  expect(new Set([...frames].filter(i=>i>=42))).toEqual(new Set([
    42,43,44,45,46,47,48,49,51,52,53,54,56,57,58,59,65,68,
  ]));
}, 15000);

it.each(['axe','pickaxe'])('impose le défi %s, même après reprise et renouvellement', tool => {
  const resource = ruinResources.find(r => r.tool === tool)!;
  const first = spawn(emptySave(), [...villageResources,...ruinResources].map(resource => ({resource})), () => 0.99);
  expect(ruinResources.every(r => first.adventure!.flags[r.id])).toBe(true);
  const ready = spawn(first, [...erablesPickups.map(pickup => ({pickup})), ...erablesChests.map(chest => ({chest}))]);
  let game = reconcile(ready,offer(ready, tool === 'axe' ? 'za' : 'jo'));
  for (let i=0;i<2;i++) game = attempt(game,game,{resource}).save;
  const pending = attempt(game,game,{resource});
  expect(pending.ticket).toBeDefined();
  expect(pending.rewards).toBeUndefined();
  const file = archive({game:pending.save,practice:[],position:{outside:villageWorld.spawn,facing:'south'}});
  const restored = parseArchive(JSON.stringify(file)).data.game;
  expect(attempt(restored,restored,{resource}).ticket).toEqual(pending.ticket);
  const answer = {serial:pending.ticket!.serial,word:'word-ami'};
  const result = attempt(restored,restored,{resource},answer,() => 0.99);
  expect(result.earned).toBe(true);
  expect(result.save.inventory[tool === 'axe' ? 'log' : 'stone']).toBe(4);
  expect(result.save.adventure!.flags[resource.id]).toBe(true);
  expect(attempt(result.save,restored,{resource},answer).save).toBe(result.save);
  const other = ruinResources.find(r => r.tool !== tool)!;
  file.data.game.adventure!.flags[other.id] = false;
  expect(() => parseArchive(JSON.stringify(file))).toThrow();
});
