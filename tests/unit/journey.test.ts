import { expect, it } from 'vitest';
import { claimGift, earn, gifts, journey, progress, reconcile, villageResources } from '../../src/domain/journey';
import { attempt } from '../../src/domain/adventure';
import { emptySave, parseSave } from '../../src/domain/inventory';
import { cottage } from '../../src/content/house';
import { starter } from '../../src/domain/house';
import { villageWorld } from '../../src/content/maps/erables-village';
import { settings } from '../../src/content/prototype-settings';
import { itinerary, places } from '../../src/domain/destinations';
import { Navigation } from '../../src/domain/navigation';
import { erablesResidents } from '../../src/content/erables-residents';
import { distance } from '../../src/domain/geometry';

it('affiche la fraction depuis le dernier seuil et franchit plusieurs niveaux sans doubler les gains', () => {
  const p = progress(280);
  expect(p).toMatchObject({ number: 4, remaining: 40 });
  expect(p.fraction * 100).toBeCloseTo(63.64,2);
  const s = earn({ ...emptySave(), inventory: { star: 4 } }, 280);
  expect(s.coins).toBe(30);
  expect(s.inventory.star).toBe(4);
  const next = earn(s, 40);
  expect(next.coins).toBe(30);
  expect(next.houses![cottage.id]!.pieces.filter(p => p.id === 'plant')).toHaveLength(1);
  expect(gifts(next.journey, 'flo')).toEqual([5]);
  expect(claimGift(next, 'za', 5)).toBe(next);
});

it('attribue tous les prix automatiques et une seule surprise commune, même après rechargement', () => {
  const s = parseSave(earn(emptySave(), 4500));
  expect(progress(journey(s).xp)).toMatchObject({ number: 20, fraction: 1, remaining: 0 });
  expect(s.coins).toBe(345);
  expect(gifts(journey(s),'flo')).toEqual([5,12,20]);
  expect(gifts(journey(s),'za')).toEqual([8,15,20]);
  const claimed = parseSave(structuredClone(claimGift(s,'za',20)));
  expect(claimGift(claimed,'flo',20)).toBe(claimed);
  expect(claimed.houses![cottage.id]!.pieces.filter(p => p.id === 'gold-trophy')).toHaveLength(1);
});

it('ne crédite aucune expérience avant réussite ni à la répétition du même défi', () => {
  const a = { resident: 'flo' };
  const s = emptySave();
  const pending = attempt(s,s,a);
  expect(journey(pending.save).xp).toBe(0);
  const solved = { serial: pending.ticket!.serial, word: 'math:test' };
  const win = attempt(pending.save,s,a,solved).save;
  expect(journey(win).xp).toBe(10);
  expect(attempt(win,s,a,solved).save).toBe(win);
});

it('reconnaît les preuves historiques et exclut les achats et les simples arrosages', () => {
  const tree = villageResources.find(r => r.tool === 'axe')!;
  const vegetable = villageResources.find(r => r.tool === 'watering-can' && !r.ripe && r.base !== 'strawberry')!;
  const house = starter();
  house.pieces.push({ id: 'chair', copy: 2, at: { x: 320, y: 240 } });
  const legacy = parseSave({ ...emptySave(), inventory: { axe: 1, carrot: 1 }, houses: { [cottage.id]: house },
    harvest: { [tree.id]: { revision: 3, hits: 0, due: 5 }, [vegetable.id]: { revision: 1, hits: 0, due: 5 } } });
  const migrated = reconcile(legacy,legacy);
  expect(migrated.journey!.completed).toEqual(['axe','tree','chair','decorate']);
  expect(migrated.journey!.xp).toBe(0);
  expect(migrated.houses).toEqual(legacy.houses);
  expect(reconcile(migrated,migrated)).toEqual(migrated);
  const updated = reconcile(migrated,{ ...migrated, harvest: { [vegetable.id]: { revision: 2, hits: 0, due: 0 } } });
  expect(updated.journey!.completed).toContain('vegetable');
});

it('prévoit des trajets sans téléportation, à distance de conversation des dix habitants', () => {
  const nav = new Navigation(villageWorld,settings.footprint,settings.navigation.cellSize);
  const player = villageWorld.spawn;
  for (const r of erablesResidents) {
    const [x,y] = r.stops[0]!;
    const target = { id:r.id, name:r.id, resident:r.id, x,y };
    const path = itinerary(nav,player,target).path;
    expect(path[0]).toEqual(player);
    expect(distance(path.at(-1)!,target)).toBeGreaterThan(0);
    expect(distance(path.at(-1)!,target)).toBeLessThanOrEqual(49);
  }
  const destinations = places(emptySave(),player,nav);
  expect(destinations.map(d => d.id)).toEqual(expect.arrayContaining(['home','tree','vegetable','bridge']));
  for (const d of destinations) expect(itinerary(nav,player,d).status,d.id).not.toBe('unreachable');
});
