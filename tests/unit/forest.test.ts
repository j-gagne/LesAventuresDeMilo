import { expect, it } from 'vitest';
import { forestWorld as world, forestResources, landmarks } from '../../src/content/maps/forest';
import { villageWorld } from '../../src/content/maps/erables-village';
import { settings } from '../../src/content/prototype-settings';
import { Navigation } from '../../src/domain/navigation';
import { canTravel } from '../../src/domain/collisions';
import { offer, resourceApproach } from '../../src/domain/harvest';
import { spawn, attempt } from '../../src/domain/adventure';
import { emptySave } from '../../src/domain/inventory';
import { reconcile, villageResources } from '../../src/domain/journey';
import { erablesPickups } from '../../src/content/erables-pickups';
import { erablesChests } from '../../src/content/erables-chests';
import { archive, parseArchive } from '../../src/domain/portableSave';
import { resumeZone } from '../../src/domain/zonePosition';

it('relie les repères et tous les sites de récolte depuis le village par les ponts', () => {
  expect([world.width, world.height]).toEqual([144*32,100*32]);
  const foot = settings.footprint;
  const nav = new Navigation(world, foot, settings.navigation.cellSize);
  const goals = Object.entries(landmarks).map(([id,[x,y]]) => ({id, point:{x:x*32,y:y*32}}));
  expect(new Set(forestResources.map(r => r.id)).size).toBe(forestResources.length);
  for (const r of forestResources) goals.push({id:r.id,point:resourceApproach(r,world)!});
  for (const {id,point} of goals) {
    expect(point,id).toBeDefined();
    const route = nav.findPath(world.spawn,point,0);
    expect(route.status,id).toBe('found');
    expect(route.path.slice(1).every((p,i) => canTravel(route.path[i]!,p,world,foot)),id).toBe(true);
  }
  expect(canTravel({x:90*32,y:53*32},{x:99*32,y:53*32},world,foot)).toBe(false);
  const checkpoint = {zone:world.id,point:world.spawn,villageReturn:villageWorld.spawn,facing:'east'};
  expect(resumeZone(checkpoint,true)).toEqual(checkpoint);
  expect(resumeZone(checkpoint,false).zone).toBe(villageWorld.id);
}, 15000);

it.each(['axe','pickaxe'])('préserve le défi %s après transfert sans dupliquer la récolte', tool => {
  const resource = forestResources.find(r => r.tool === tool)!;
  const first = spawn(emptySave(), [...villageResources,...forestResources].map(resource => ({resource})), () => 0);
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
  const result = attempt(restored,restored,{resource},answer);
  expect(result.earned).toBe(true);
  expect(result.save.inventory[tool === 'axe' ? 'log' : 'stone']).toBe(4);
  expect(attempt(result.save,restored,{resource},answer).save).toBe(result.save);
  delete file.data.game.adventure!.flags[resource.id];
  expect(() => parseArchive(JSON.stringify(file))).toThrow();
});
