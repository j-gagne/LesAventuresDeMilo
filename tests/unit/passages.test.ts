import { expect, it } from 'vitest';
import { connections, passages, signAt, zoneNames } from '../../src/domain/passages';
import { villageWorld } from '../../src/content/maps/erables-village';
import { meadowWorld } from '../../src/content/maps/meadow';
import { bankWorld } from '../../src/content/maps/banks';
import { forestWorld } from '../../src/content/maps/forest';
import { sanctuaryWorld } from '../../src/content/maps/sanctuary';
import { ruinWorld } from '../../src/content/maps/ruins';
import { settings } from '../../src/content/prototype-settings';
import { Navigation } from '../../src/domain/navigation';
import { distance } from '../../src/domain/geometry';
import { canTravel } from '../../src/domain/collisions';
import { resumeZone } from '../../src/domain/zonePosition';
import { emptySave } from '../../src/domain/inventory';

const worlds=[villageWorld,bankWorld,meadowWorld,forestWorld,ruinWorld,sanctuaryWorld];
const save=emptySave();
it('ne révèle aucune sortie verrouillée et le mode temporaire ne change pas les missions',()=>{
  const before=structuredClone(save);
  expect(passages(villageWorld.id,save,false)).toEqual([]);
  expect(passages(forestWorld.id,save,false).map(p=>p.target)).toEqual([villageWorld.id]);
  expect(passages(villageWorld.id,save,true)).toHaveLength(4);
  expect(passages(forestWorld.id,save,true).some(p=>p.target===sanctuaryWorld.id)).toBe(true);
  expect(passages(villageWorld.id,save,false)).toEqual([]);
  expect(save).toEqual(before);
  expect(resumeZone(undefined,false).point).toEqual(villageWorld.spawn);
});
it('relie les six cartes par cinq chemins praticables avec arrivée hors du seuil',()=>{
  expect(connections).toHaveLength(5);
  for (const world of worlds) {
    const nav=new Navigation(world,settings.footprint,settings.navigation.cellSize);
    const exits=passages(world.id,save,true);
    expect(exits.length).toBeGreaterThan(0);
    for (const exit of exits) {
      expect(exit.name).toBe(zoneNames[exit.target]);
      expect(nav.findPath(world.spawn,exit,0).status,exit.name).toBe('found');
      expect(signAt(exits,{x:exit.x,y:exit.labelY})).toBe(exit);
      const reverse=passages(exit.target,save,true).find(p=>p.target===world.id)!;
      expect(reverse.entry).toEqual(exit.retreat);
      expect(distance(reverse.entry,exit)).toBeGreaterThan(64);
      expect(canTravel(reverse.entry,exit,world,settings.footprint),world.id).toBe(true);
      const position={zone:world.id,point:reverse.entry,villageReturn:villageWorld.spawn,facing:'east'};
      expect(resumeZone(position,true).point).toEqual(position.point);
      expect(resumeZone(position,false,save).zone).toBe(villageWorld.id);
    }
  }
});

it('ouvre les quatre destinations avec les trois outils historiques sans révéler le sanctuaire',()=>{
  const old=emptySave();
  old.inventory.axe=1;
  old.inventory.pickaxe=1;
  expect(passages(villageWorld.id,old,false)).toEqual([]);
  old.inventory['watering-can']=1;
  const before=structuredClone(old);
  const exits=passages(villageWorld.id,old,false);
  expect(exits.map(p=>p.target)).toEqual([forestWorld.id,bankWorld.id,meadowWorld.id,ruinWorld.id]);
  for (const p of exits)
    expect(resumeZone({zone:p.target,point:p.entry},false,old).zone).toBe(p.target);
  expect(passages(forestWorld.id,old,false).map(p=>p.target)).toEqual([villageWorld.id]);
  expect(resumeZone({zone:sanctuaryWorld.id},false,old).zone).toBe(villageWorld.id);
  expect(old).toEqual(before);
});
