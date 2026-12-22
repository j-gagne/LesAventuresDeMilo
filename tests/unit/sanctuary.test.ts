import { expect, it } from 'vitest';
import { sanctuaryWorld as world, sanctuaryResources, sanctuaryPlaces, arch, bridges, tree, reserve, underTree, sanctuaryFrame } from '../../src/content/maps/sanctuary';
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

it('relie le sanctuaire et ses ressources en respectant le bassin et les deux ponts', () => {
  expect([world.width,world.height]).toEqual([80*32,48*32]);
  const foot = settings.footprint;
  const nav = new Navigation(world, foot, settings.navigation.cellSize);
  expect(canTravel(arch,{x:arch.x,y:arch.y-100},world,foot)).toBe(true);
  expect(isFree({x:34*32,y:33*32},world,foot)).toBe(false);
  expect(sanctuaryResources).toHaveLength(8);
  const goals = {...sanctuaryPlaces, reserve,
    ...Object.fromEntries(sanctuaryResources.map(r => [r.id,resourceApproach(r,world)]))};
  for (const [id,point] of Object.entries(goals)) {
    expect(point,id).toBeDefined();
    const route = nav.findPath(world.spawn,point!,0);
    expect(route.status,id).toBe('found');
    expect(route.path.slice(1).every((p,i) => canTravel(route.path[i]!,p,world,foot)),id).toBe(true);
  }
  for (const {x,y} of bridges) {
    const cross = (row:number) => canTravel({x:x-128,y:row},{x:x+128,y:row},world,foot);
    expect(cross(y)).toBe(true);
    expect(cross(y-64)).toBe(false);
  }
  const checkpoint = {zone:world.id,point:world.spawn,villageReturn:villageWorld.spawn,facing:'east'};
  expect(resumeZone(checkpoint,true)).toEqual(checkpoint);
  expect(resumeZone(checkpoint,false).zone).toBe(villageWorld.id);
  for (let y=0;y<48;y++) for (let x=0;x<80;x++) {
    const frame=sanctuaryFrame(x,y);
    if (frame>=21 && !bridges.some(p=>p.y===y*32+16))
      expect(isFree({x:x*32+16,y:y*32+16},world,foot)).toBe(false);
  }
},15000);

it('laisse Milo entrer entre les racines et contourner le tronc sous la canopée',()=>{
  const foot=settings.footprint;
  const hollow=sanctuaryPlaces['entre les racines'];
  expect(canTravel(sanctuaryPlaces['arbre ancestral'],hollow,world,foot)).toBe(true);
  expect(canTravel(hollow,sanctuaryPlaces['sous la canopée'],world,foot)).toBe(false);
  expect(isFree({x:tree.x+98,y:hollow.y},world,foot)).toBe(false);
  expect(underTree(sanctuaryPlaces['sous la canopée'])).toBe(true);
  expect(underTree(hollow)).toBe(false);
  expect(underTree(sanctuaryPlaces['cercle de pierres'])).toBe(false);
});

it.each(['axe','pickaxe'])('impose le défi %s, même après reprise et renouvellement', tool => {
  const resource = sanctuaryResources.find(r => r.tool === tool)!;
  const first = spawn(emptySave(), [...villageResources,...sanctuaryResources].map(resource => ({resource})), () => 0.99);
  expect(sanctuaryResources.every(r => first.adventure!.flags[r.id])).toBe(true);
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
  const other = sanctuaryResources.find(r => r.tool !== tool)!;
  file.data.game.adventure!.flags[other.id] = false;
  expect(() => parseArchive(JSON.stringify(file))).toThrow();
});
