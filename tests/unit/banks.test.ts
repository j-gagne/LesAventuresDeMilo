import { expect, it } from 'vitest';
import { bankWorld as world, bankResources, bankPlaces, fishingSpots, bankFrame } from '../../src/content/maps/banks';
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

it('relie les deux quais, tous les repères et chaque récolte sans traverser la rivière à pied', () => {
  expect([world.width,world.height]).toEqual([96*32,100*32]);
  const foot = settings.footprint;
  const nav = new Navigation(world, foot, settings.navigation.cellSize);
  for (const {stand,water} of fishingSpots) {
    expect(isFree(stand,world,foot)).toBe(true);
    expect(isFree(water,world,foot)).toBe(false);
    expect(canTravel(stand,water,world,foot)).toBe(false);
  }
  const goals = {...bankPlaces, ...Object.fromEntries(bankResources.map(r => [r.id,resourceApproach(r,world)]))};
  for (const [id,point] of Object.entries(goals)) {
    expect(point,id).toBeDefined();
    const route = nav.findPath(world.spawn,point!,0);
    expect(route.status,id).toBe('found');
    expect(route.path.slice(1).every((p,i) => canTravel(route.path[i]!,p,world,foot)),id).toBe(true);
  }
  for (const [x,y] of [[55.5,16.5],[59.5,72.5]] as [number,number][]) {
    const cross = (row:number) => canTravel({x:(x-4)*32,y:row*32},{x:(x+4)*32,y:row*32},world,foot);
    expect(cross(y)).toBe(true);
    expect(cross(y-1)).toBe(false);
  }
  const checkpoint = {zone:world.id,point:world.spawn,villageReturn:villageWorld.spawn,facing:'east'};
  expect(resumeZone(checkpoint,true)).toEqual(checkpoint);
  expect(resumeZone(checkpoint,false).zone).toBe(villageWorld.id);
  const frames = new Set<number>();
  for (let y=0;y<100;y++) for(let x=0;x<96;x++) frames.add(bankFrame(x,y));
  expect([...frames].every(i => Number.isInteger(i) && i>=0 && (i<37 || (i>=42 && i<74)))).toBe(true);
  expect([...frames].filter(i=>i>=42).length).toBeGreaterThan(18);
}, 15000);

it.each(['axe','pickaxe'])('impose le défi %s, même après reprise et renouvellement', tool => {
  const resource = bankResources.find(r => r.tool === tool)!;
  const first = spawn(emptySave(), [...villageResources,...bankResources].map(resource => ({resource})), () => 0.99);
  expect(bankResources.every(r => first.adventure!.flags[r.id])).toBe(true);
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
  const other = bankResources.find(r => r.tool !== tool)!;
  file.data.game.adventure!.flags[other.id] = false;
  expect(() => parseArchive(JSON.stringify(file))).toThrow();
});
