import { expect, it } from 'vitest';
import { meadowWorld as world, meadowPlaces, meadowResources, pasture } from '../../src/content/maps/meadow';
import { settings } from '../../src/content/prototype-settings';
import { Navigation } from '../../src/domain/navigation';
import { canTravel, isFree } from '../../src/domain/collisions';
import { resourceApproach, stage } from '../../src/domain/harvest';
import { spawn, attempt } from '../../src/domain/adventure';
import { emptySave } from '../../src/domain/inventory';
import { reconcile, villageResources } from '../../src/domain/journey';
import { erablesPickups } from '../../src/content/erables-pickups';
import { erablesChests } from '../../src/content/erables-chests';
import { villageWorld } from '../../src/content/maps/erables-village';
import { archive, parseArchive } from '../../src/domain/portableSave';
import { resumeZone } from '../../src/domain/zonePosition';

it('relie les lieux et les récoltes à pied, contourne l’étang et conserve le pâturage libre', () => {
  expect([world.width, world.height]).toEqual([150*32,80*32]);
  const foot = settings.footprint;
  const nav = new Navigation(world, foot, settings.navigation.cellSize);
  const goals = {...meadowPlaces, ...Object.fromEntries(meadowResources.map(r => [r.id,resourceApproach(r,world)]))};
  for (const [id,point] of Object.entries(goals)) {
    expect(point,id).toBeDefined();
    const route = nav.findPath(world.spawn,point!,0);
    expect(route.status,id).toBe('found');
    expect(route.path.slice(1).every((p,i) => canTravel(route.path[i]!,p,world,foot)),id).toBe(true);
  }
  const pond = {x:76*32,y:49*32};
  expect(isFree(pond,world,foot)).toBe(false);
  for (let x=pasture.x+32; x<pasture.x+pasture.width; x+=32)
    for (let y=pasture.y+32; y<pasture.y+pasture.height; y+=32)
      expect(isFree({x,y},world,foot)).toBe(true);
  const saved = {zone:world.id,point:meadowPlaces.étang,villageReturn:villageWorld.spawn,facing:'east'};
  expect(resumeZone(saved,true)).toEqual(saved);
  expect(resumeZone({...saved,point:pond},true).point).toEqual(world.spawn);
  expect(resumeZone(saved,false).zone).toBe(villageWorld.id);
},15000);

it.each(['apple','strawberry'] as const)('cueillette %s sans outil, défi persistant, repousse et gain unique', item => {
  const resource = meadowResources.find(r => r.rewards[0]?.item === item)!;
  const initial = spawn(emptySave(),[...villageResources,...meadowResources].map(resource => ({resource})),()=>0.99);
  expect(meadowResources.every(r => initial.adventure!.flags[r.id])).toBe(true);
  const ready = spawn(initial,[...erablesPickups.map(pickup => ({pickup})), ...erablesChests.map(chest => ({chest}))]);
  const game = reconcile(ready,ready);
  const pending = attempt(game,game,{resource});
  expect(pending.ticket).toBeDefined();
  expect(pending.save.inventory[item]).toBeUndefined();
  const file = archive({game:pending.save,practice:[],position:{outside:villageWorld.spawn,facing:'south'}});
  const restored = parseArchive(JSON.stringify(file)).data.game;
  expect(attempt(restored,restored,{resource}).ticket).toEqual(pending.ticket);
  const solved = {serial:pending.ticket!.serial,word:'word-ami'};
  const result = attempt(restored,restored,{resource},solved);
  expect(result.save.inventory[item]).toBe(2);
  expect(stage(result.save,resource)).toBe('waiting');
  expect(attempt(result.save,restored,{resource},solved).save).toBe(result.save);
  const next = {...result.save, activeMs:result.save.harvest![resource.id]!.due};
  expect(stage(next,resource)).toBe('ripe');
  expect(attempt(next,next,{resource}).ticket!.serial).toBeGreaterThan(solved.serial);
  file.data.game.adventure!.flags[resource.id] = false;
  expect(() => parseArchive(JSON.stringify(file))).toThrow();
});
