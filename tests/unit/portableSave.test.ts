import { sites } from '../../src/content/tracks';
import { forestWorld } from '../../src/content/maps/forest';
import { nextTrack, observeTrack } from '../../src/domain/journey';
import { objective } from '../../src/domain/objective';
import { fragments,slots } from '../../src/content/tornMap';
import { placePiece, fragmentCount, journey } from '../../src/domain/journey';
import { bankWorld } from '../../src/content/maps/banks';
import { meadowWorld } from '../../src/content/maps/meadow';
import { villageWorld } from '../../src/content/maps/erables-village';
import { settings } from '../../src/content/prototype-settings';
import { Navigation } from '../../src/domain/navigation';
import { expect, it } from 'vitest';
import { erablesChests } from '../../src/content/erables-chests';
import { erablesPickups } from '../../src/content/erables-pickups';
import { cottage, room } from '../../src/content/house';
import { attempt, spawn } from '../../src/domain/adventure';
import { emptySave } from '../../src/domain/inventory';
import { acknowledge, claimGift, earn, reconcile, villageResources } from '../../src/domain/journey';
import { archive, parseArchive, maxBytes } from '../../src/domain/portableSave';
import { recordPractice } from '../../src/domain/practice';

const chest = erablesChests.find(c => c.kind === 'gold')!;
function example() {
  const start = spawn(emptySave(), [...erablesChests.map(chest => ({ chest })),
    ...erablesPickups.map(pickup => ({ pickup })), ...villageResources.map(resource => ({ resource }))]);
  const waiting = attempt(start, start, { chest }).save;
  const game = reconcile(start, claimGift(earn(waiting, 320), 'flo', 5));
  game.activeMs = 800;
  game.powers = { apple: 120000 };
  game.houses![cottage.id]!.storage = { log: 4 };
  const practice = recordPractice(undefined, { contentId: 'word-ami', skill: 'segments', type: 'complete' },
    'error', new Date().toISOString());
  return archive({ game, practice: [practice], position: {
    outside: { x: cottage.x, y: cottage.y }, inside: room.door, facing: 'north',
  } });
}

it('transporte la maison, les durées, les cadeaux et le défi sans distribuer de récompense', () => {
  const original = example();
  const result = parseArchive(JSON.stringify(original));
  expect(result).toEqual(original);
  const s = result.data.game;
  expect(claimGift(s, 'flo', 5)).toBe(s);
  const retry = attempt(s, s, { chest });
  expect(retry.ticket).toEqual(s.adventure!.pending[chest.id]);
  expect(retry.rewards).toBeUndefined();
  const solved = { serial: retry.ticket!.serial, word: 'word-ami' };
  const after = attempt(s, s, { chest }, solved).save;
  expect(after.chests[chest.id]).toBeNull();
  expect(attempt(after, s, { chest }, solved).save).toBe(after);
});

it('refuse les fichiers incomplets, trop gros ou de version inconnue', () => {
  const file = example();
  for (const text of ['{', '{}', ' '.repeat(maxBytes + 1), JSON.stringify({ ...file, schemaVersion: 2 }),
    JSON.stringify({ ...file, format: 'autre' })]) expect(() => parseArchive(text)).toThrow();
});

it('rejette les données incohérentes et les champs étrangers', () => {
  const { data } = example();
  const game = data.game, j = game.journey!, a = game.adventure!, t = a.pending[chest.id]!;
  const bad = [
    { coins: -1 }, { inventory: { axe: 2 } }, { debug: true }, { collected: ['inconnu'] },
    { journey: { ...j, claimed: [] } }, { journey: { ...j, claimed: [5, 8] } },
    { journey: { ...j, completed: ['axe'] } }, { chests: { [chest.id]: null } },
    { harvest: { inconnu: { due: 1, revision: 1, hits: 0 } } },
    { adventure: { ...a, flags: { ...a.flags, [chest.id]: false } } },
    ...[{ seed: -1 }, { guide: 'debug' }, { solved: true }, { serial: 0 }].map(patch =>
      ({ adventure: { ...a, pending: { [chest.id]: { ...t, ...patch } } } })),
  ];
  for (const patch of bad) expect(() => archive({ ...data, game: { ...game, ...patch } })).toThrow();
  expect(() => archive({ ...data, position: { ...data.position, inside: { x: -1, y: 0 } } })).toThrow();
  expect(() => archive({ ...data, practice: [...data.practice, ...data.practice] })).toThrow();
  expect(() => archive({ ...data, practice: [{ ...data.practice[0]!, attempts: 9 }] })).toThrow();
});

it('importe une archive 5G puis conserve la progression de Za sans valider un saut de dialogue', () => {
  const legacy = parseArchive(JSON.stringify(example())).data;
  expect(legacy.game.journey?.steps).toBeUndefined();
  const transfer = (game: typeof legacy.game) => parseArchive(JSON.stringify(archive({ ...legacy, game }))).data.game;
  const ready = reconcile(legacy.game, { ...legacy.game, inventory: { axe: 1, pickaxe: 1, 'watering-can': 1 } });
  const partial = transfer(acknowledge(ready, 'za', 'za.tools'));
  expect(partial.journey?.steps).toEqual(['za.tools']);
  const done = transfer(acknowledge(acknowledge(partial, 'za', 'za.map'), 'za', 'za.forest'));
  expect(done.journey?.completed).toContain('erables.intro');
  expect(acknowledge(done, 'za', 'za.forest')).toBe(done);
  expect(done.houses).toEqual(legacy.game.houses);
  expect(done.adventure).toEqual(legacy.game.adventure);
  expect(done.journey?.claimed).toEqual([5]);
  for (const steps of [['za.map'], ['za.tools', 'za.tools'], ['secret'], []]) {
    const bad = structuredClone(done);
    bad.journey!.steps = steps;
    expect(() => transfer(bad)).toThrow();
  }
  expect(() => transfer({ ...legacy.game, journey: { ...legacy.game.journey!, steps: ['za.tools'] } })).toThrow();
});

it('conserve les quatre défis, le puzzle et les 50 XP de Za, puis la piste et les 50 XP uniques de Flo',()=>{
  const data=parseArchive(JSON.stringify(example())).data;
  const transfer=(game:typeof data.game)=>parseArchive(JSON.stringify(archive({...data,game}))).data.game;
  let game=reconcile(data.game,{...data.game,inventory:{axe:1,pickaxe:1,'watering-can':1}});
  for (const id of ['za.tools','za.map','za.forest']) game=acknowledge(game,'za',id);
  const start=journey(game).xp;
  expect(attempt(game,game,{fragment:'map.garden'}).ticket).toBeUndefined();
  expect(placePiece(game,slots[0]!)).toBe(game);
  let count=0;
  for (const index of [0,3,1,2]) {
    const f=fragments[index]!;
    if (index) {
      const world=[villageWorld,bankWorld,meadowWorld].find(w=>w.id===f.zone)!;
      expect(new Navigation(world,settings.footprint,32).findPath(world.spawn,f,0).status,f.id).toBe('found');
    }
    const action={fragment:f.id};
    const first=attempt(game,game,action);
    game=transfer(first.save);
    expect(fragmentCount(journey(game))).toBe(count);
    expect(attempt(game,game,action).ticket).toEqual(first.ticket);
    const answer={serial:first.ticket!.serial,word:'word-ami'};
    const next=transfer(attempt(game,game,action,answer).save);
    expect(attempt(next,game,action,answer).save).toBe(next);
    game=next;
    expect(fragmentCount(journey(game))).toBe(++count);
  }
  expect(acknowledge(game,'za','map.end')).toBe(game);
  for(const id of [...slots].reverse()){
    game=transfer(placePiece(game,id));
    expect(placePiece(game,id)).toBe(game);
  }
  expect(journey(game).xp).toBe(start+40);
  game=transfer(acknowledge(game,'za','map.end'));
  expect(journey(game).xp).toBe(start+90);
  expect(acknowledge(game,'za','map.end')).toBe(game);
  expect(journey(game).completed).toContain('torn-map');
  expect(nextTrack(journey(game))).toBeUndefined();
  game=transfer(acknowledge(game,'flo','tracks.start'));
  expect(observeTrack(game,'tracks.stone')).toBe(game);
  expect(attempt(game,game,{track:'tracks.3'}).ticket).toBeUndefined();
  for (const site of sites) {
    expect(objective(journey(game),site.zone,[])?.id).toBe(site.id);
    const world=site.zone===bankWorld.id?bankWorld:forestWorld;
    expect(new Navigation(world,settings.footprint,32).findPath(world.spawn,site,0).status).toBe('found');
    const action={track:site.id};
    if (site.family) {
      expect(observeTrack(game,site.id)).toBe(game);
      const first=attempt(game,game,action);
      game=transfer(first.save);
      expect(attempt(game,game,action).ticket).toEqual(first.ticket);
      expect(nextTrack(journey(game))).toEqual(site);
      const answer={serial:first.ticket!.serial,word:'word-ami'};
      game=transfer(attempt(game,game,action,answer).save);
      expect(attempt(game,game,action,answer).save).toBe(game);
    } else {
      expect(attempt(game,game,action).ticket).toBeUndefined();
      game=transfer(observeTrack(game,site.id));
    }
  }
  expect(journey(game).xp).toBe(start+120);
  game=transfer(acknowledge(game,'flo','tracks.end'));
  expect(journey(game).xp).toBe(start+170);
  expect(acknowledge(game,'flo','tracks.end')).toBe(game);
  expect(journey(game).completed).toContain('tracks');
});
