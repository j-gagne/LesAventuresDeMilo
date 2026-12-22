import { expect, it } from 'vitest';
import { missions } from '../../src/content/journey';
import { offer } from '../../src/domain/harvest';
import { emptySave, parseSave, type Save } from '../../src/domain/inventory';
import { acknowledge, adventureOf, availableMissions, chapter, dialogue, journey, missionProgress,
  reconcile, status, unlocked, validSteps } from '../../src/domain/journey';

const intro = missions.find(m => m.id === 'erables.intro')!;
const tools = ['axe', 'pickaxe', 'watering-can'];
const initial = () => reconcile(emptySave(), emptySave());
function meet(s: Save, resident: string) {
  return reconcile(s, offer(s, resident));
}

it('ouvre les trois missions principales et les activités libres sans dévoiler le mystère', () => {
  const j = journey(initial());
  expect(availableMissions(j).filter(m => adventureOf(m).category === 'main').map(m => m.id)).toEqual(tools);
  expect(availableMissions(j).map(m => m.id)).toContain('decorate');
  expect(chapter(j).id).toBe('prologue');
  expect(dialogue(j, 'za').step).toBeUndefined();
  expect(status(j, intro)).toBe('Verrouillée');
});

for (const order of ['za jo flo', 'za flo jo', 'jo za flo', 'jo flo za', 'flo za jo', 'flo jo za']) {
  it('débloque Za uniquement après le troisième don dans l’ordre ' + order, () => {
    let s = initial();
    for (const resident of order.split(' ')) {
      expect(status(journey(s), intro)).toBe('Verrouillée');
      expect(acknowledge(s, 'za', 'za.tools')).toBe(s);
      s = meet(s, resident);
      expect(meet(s, resident)).toEqual(s);
    }
    expect(s.inventory).toEqual({ axe: 1, pickaxe: 1, 'watering-can': 1 });
    expect(journey(s).completed).toHaveLength(3);
    expect(status(journey(s), intro)).toBe('Disponible');
    expect(chapter(journey(s)).id).toBe('mystery');
    expect(availableMissions(journey(s)).map(m => m.id)).toContain('tree');
  });
}

it('reprend les preuves anciennes sans nouveau gain et rappelle la consigne suivie', () => {
  const old = parseSave({ ...emptySave(), inventory: { axe: 1, pickaxe: 1, 'watering-can': 1 }, coins: 22 });
  for (const save of [old, { ...old, journey: { ...journey(initial()), tracking: 'pickaxe' } }]) {
    const updated = reconcile(save, save);
    const j = journey(updated);
    expect(j).toMatchObject({ completed: tools, xp: 0, tracking: '' });
    expect(updated.coins).toBe(22);
    expect(updated.inventory).toEqual(old.inventory);
    expect(reconcile(updated, updated)).toEqual(updated);
  }
  const j = journey(meet(initial(), 'za'));
  expect(dialogue({ ...j, tracking: 'tree' }, 'za').text).toContain('trois coups');
});

it('ne valide que le message courant, une fois, puis laisse le village libre', () => {
  let s = ['za', 'jo', 'flo'].reduce(meet, initial());
  expect(acknowledge(s, 'jo', 'za.tools')).toBe(s);
  expect(acknowledge(s, 'za', 'za.map')).toBe(s);
  for (const [i, id] of ['za.tools', 'za.map', 'za.forest'].entries()) {
    const j = journey(s);
    expect(status(j, intro)).toBe(['Disponible', 'En cours', 'Prête à terminer'][i]);
    expect(dialogue(j, 'za').step).toBe(id);
    expect(missionProgress(s, intro)).toEqual({ value: i, total: 3 });
    expect(unlocked(j, 'event', 'erables.introduced')).toBe(false);
    s = parseSave(structuredClone(acknowledge(s, 'za', id)));
    expect(validSteps(journey(s))).toBe(true);
    expect(acknowledge(s, 'za', id)).toBe(s);
  }
  const j = journey(s);
  expect(status(j, intro)).toBe('Terminée');
  expect(unlocked(j, 'event', 'erables.introduced')).toBe(true);
  expect(availableMissions(j).filter(m => adventureOf(m).category === 'main').map(m=>m.id)).toEqual(['torn-map']);
  expect(dialogue(j, 'za').text).toContain('Retrouve les trois autres');
  expect(meet(s, 'za')).toEqual(s);
  expect([j.xp, s.coins]).toEqual([0, 0]);
});
