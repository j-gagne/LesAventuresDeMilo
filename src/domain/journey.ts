import { sites, stone, trail } from '../content/tracks';
import { fragments, instructions, quest, slots } from '../content/tornMap';
import { adventures, chapters, interlude, levels, missions, type Level, type Mission, type Objective, type Unlock } from '../content/journey';
import { cottage } from '../content/house';
import { villageObjects } from '../content/maps/erables-village';
import { resourceAt } from '../content/harvest';
import { addCopies, enterHouse, replaceHouse, starter, pieceKey } from './house';
import type { Save } from './inventory';

export interface Journey {
  xp: number;
  claimed: number[];
  completed: string[];
  seen: string[];
  tracking: string;
  steps?: string[];
}

export function validJourney(p: Journey) {
  return !!p && (p.steps === undefined || (Array.isArray(p.steps) && p.steps.every(v => typeof v === 'string'))) &&
    Number.isSafeInteger(p.xp) && p.xp >= 0 && typeof p.tracking === 'string' &&
    Array.isArray(p.claimed) && p.claimed.every(n => Number.isSafeInteger(n) && n > 0) &&
    [p.completed, p.seen].every(a => Array.isArray(a) && a.every(v => typeof v === 'string')) && validSteps(p);
}

export function progress(xp: number) {
  const index = levels.reduce((i, l, n) => xp >= l.threshold ? n : i, 0);
  const level = levels[index]!, next = levels[index + 1];
  return { level, number: index + 1, next, remaining: next ? next.threshold - xp : 0,
    fraction: next ? (xp - level.threshold) / (next.threshold - level.threshold) : 1 };
}

function deliver(s: Save, reward: Level): Save {
  if (reward.coins) s = { ...s, coins: s.coins + reward.coins };
  if (!reward.furniture) return s;
  const state = enterHouse(s);
  const home = state.houses![cottage.id]!;
  return replaceHouse(state, { ...home, pieces: addCopies(home.pieces, reward.furniture, 1) });
}

export const villageResources = villageObjects.flatMap(p => resourceAt(p) ?? []);
const initial = starter().pieces;
export const adventureOf = (m: Mission) => adventures.find(a => a.id === m.adventure)!;
const satisfied = (j: Journey, ids: readonly string[] = []) => ids.every(id => j.completed.includes(id));
export function chapter(j: Journey) {
  return chapters.reduce((current, c) => satisfied(j, c.requires) ? c : current, chapters[0]!);
}
export function unlocked(j: Journey, kind: Unlock['kind'], id: string) {
  return missions.some(m => j.completed.includes(m.id) && m.unlocks?.some(u => u.kind === kind && u.id === id));
}

function achieved(s: Save, o: Objective, steps: readonly string[] = []) {
  const pieces = s.houses?.[cottage.id]?.pieces ?? [];
  switch (o.kind) {
    case 'tool': return !!s.inventory[o.item];
    case 'harvest': return o.crop === 'tree'
      ? villageResources.some(r => r.tool === 'axe' && (s.harvest?.[r.id]?.revision ?? 0) >= 3)
      : villageResources.some(r => r.tool === 'watering-can' && r.base !== 'strawberry' &&
        (s.harvest?.[r.id]?.revision ?? 0) >= (r.ripe ? 1 : 2));
    case 'craft': return pieces.some(p => p.id === o.furniture && (p.copy ?? 1) > 1);
    case 'decorate': return pieces.some(p => {
      const old = initial.find(o => pieceKey(o) === pieceKey(p));
      return !!p.at && (!!p.color || old?.at?.x !== p.at.x || old?.at?.y !== p.at.y);
    });
    case 'observe':
    case 'piece':
    case 'dialogue':
    case 'challenge': return steps.includes(o.id);
  }
}

export function journey(s: Save): Journey {
  return s.journey ?? { xp: 0, claimed: [], completed: missions.filter(m =>
    m.objectives.every(o => achieved(s, o))).map(m => m.id), seen: [], tracking: '' };
}

function finish(s: Save, j: Journey, m: Mission, prize?: Pick<Level, 'coins' | 'furniture'>): Save {
  const next = prize ? deliver(s, { threshold: 0, ...prize }) : s;
  return { ...next, journey: { ...j, completed: [...j.completed, m.id], tracking: j.tracking === m.id ? '' : j.tracking } };
}

// Les preuves historiques restent valables, même pour une activité libre réalisée avant sa mission.
export function reconcile(before: Save, after: Save): Save {
  const previous = journey(before);
  let j = after.journey ?? previous;
  for (const m of missions) {
    if (j.completed.includes(m.id) || (m.prize && 'choices' in m.prize)) continue;
    if (adventureOf(m).category === 'main' && status(j, m) === 'Verrouillée') continue;
    if (!m.objectives.every(o => achieved(after, o, j.steps))) continue;
    const historic = previous.completed.includes(m.id) || m.objectives.every(o => achieved(before, o, previous.steps));
    after = finish(after, j, m, historic ? undefined : m.prize?.automatic);
    if ((m.id===quest || m.id===trail) && !historic) after=earn(after,50);
    j = after.journey!;
  }
  return { ...after, journey: j };
}

export function chooseReward(s: Save, missionId: string, choice: string): Save {
  const j = journey(s);
  const m = availableMissions(j).find(m => m.id === missionId);
  if (!m?.prize || !('choices' in m.prize) || !Object.hasOwn(m.prize.choices, choice) ||
    !m.objectives.every(o => achieved(s, o, j.steps))) return s;
  return finish(s, j, m, m.prize.choices[choice]);
}

export function earn(s: Save, amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0) throw Error('Expérience invalide');
  const old = journey(s), xp = old.xp + amount;
  for (const level of levels) {
    if (level.threshold > old.xp && level.threshold <= xp && !level.gift) s = deliver(s, level);
  }
  return { ...s, journey: { ...old, xp } };
}

export function gifts(j: Journey, id: string) {
  return levels.flatMap((l, i) => l.gift && l.threshold <= j.xp && !j.claimed.includes(i + 1) &&
    (l.gift === id || (l.gift === 'both' && ['flo', 'za'].includes(id))) ? [i + 1] : []);
}

export function claimGift(s: Save, id: string, number: number): Save {
  const j = journey(s);
  if (!gifts(j, id).includes(number)) return s;
  return { ...deliver(s, levels[number - 1]!), journey: { ...j, claimed: [...j.claimed, number] } };
}

function pendingStep(j: Journey, m: Mission) {
  return m.objectives.find(o => 'id' in o && !j.steps?.includes(o.id));
}

export function status(j: Journey, m: Mission) {
  if (j.completed.includes(m.id)) return 'Terminée';
  const chapter = chapters.find(c => c.id === adventureOf(m).chapter)!;
  if (!satisfied(j, chapter.requires) || !satisfied(j, m.requires)) return 'Verrouillée';
  const step = pendingStep(j, m);
  const started = m.objectives.some(o => 'id' in o && j.steps?.includes(o.id));
  if (started && (!step || (step.kind === 'dialogue' && step === m.objectives.at(-1)))) return 'Prête à terminer';
  return started || j.tracking === m.id ? 'En cours' : 'Disponible';
}

export function availableMissions(j: Journey) {
  return missions.filter(m => !['Terminée', 'Verrouillée'].includes(status(j, m)));
}

export function missionProgress(s: Save, m: Mission) {
  const j = journey(s), done = j.completed.includes(m.id);
  if (m.id===trail) return {value:sites.filter(f=>f.id!==stone && j.steps?.includes(f.id)).length,total:5};
  if (m.id===quest) return {value:fragmentCount(j),total:4};
  if (m.objectives.length === 1 && m.objectives[0]?.kind === 'harvest' && m.objectives[0].crop === 'tree') {
    const hits = Math.max(0, ...villageResources.filter(r => r.tool === 'axe').map(r => s.harvest?.[r.id]?.hits ?? 0));
    return { value: done ? 3 : hits, total: 3 };
  }
  const total = m.objectives.length;
  return { value: done ? total : m.objectives.filter(o => achieved(s, o, j.steps)).length, total };
}

export function dialogue(j: Journey, resident: string) {
  const list = availableMissions(j).filter(m => m.guide === resident);
  for (const m of list) {
    const step = pendingStep(j, m);
    if (step?.kind === 'dialogue') return { text: step.message, step: step.id, last: step === m.objectives.at(-1) };
  }
  if (resident==='flo' && j.completed.includes(quest)) return {text:trackInstruction(j)};
  if (resident==='za' && j.completed.includes(quest)) return {text:'Merci Milo ! Va parler à Flo.'};
  if (resident==='za' && j.completed.includes('erables.intro')) {
    return {text:fragmentCount(j) ? mapInstruction(j) : interlude.message};
  }
  const reminder = list.find(m => m.id === j.tracking);
  const waiting = resident === interlude.guide && unlocked(j, 'event', interlude.event);
  return { text: reminder?.text ?? (waiting ? interlude.message : '') };
}

function recordStep(s: Save, id: string) {
  const j = journey(s);
  return reconcile(s, { ...s, journey: { ...j, steps: [...(j.steps ?? []), id] } });
}

// Le bouton confirme uniquement le message affiché. Un double toucher ancien est sans effet.
export function acknowledge(s: Save, resident: string, id: string) {
  return dialogue(journey(s), resident).step === id ? recordStep(s, id) : s;
}

// Appelé uniquement sur le chemin de réussite d'un ticket vérifié par attempt.
export function solvedObjective(s: Save, action: string) {
  const j = journey(s);
  if (canFind(j,action)) return recordStep(s,action);
  for (const m of availableMissions(j)) {
    const o = pendingStep(j, m);
    if (o?.kind === 'challenge' && o.action === action) return recordStep(s, o.id);
  }
  return s;
}

export function validSteps(j: Journey) {
  const steps = j.steps ?? [];
  const known = new Set<string>();
  for (const m of missions) {
    const ids = m.objectives.flatMap(o => 'id' in o ? [o.id] : []);
    if (!ids.length) continue;
    const recorded = steps.filter(id => ids.includes(id));
    if (m.id===quest) {
      if (recorded.length && !j.completed.includes('erables.intro')) return false;
      if (new Set(recorded).size!==recorded.length || recorded.some((id,i)=>
        i===0 ? id!==ids[0] : i<4 ? !ids.slice(1,4).includes(id) : i<8 ? !slots.includes(id) : id!=='map.end')) return false;
    } else if (recorded.some((id, i) => id !== ids[i])) return false;
    const open = status({ ...j, completed: j.completed.filter(id => id !== m.id) }, m) !== 'Verrouillée';
    if (!open && (recorded.length || j.seen.includes(m.id))) return false;
    const done = j.completed.includes(m.id);
    if (done && recorded.length !== ids.length) return false;
    if (!done && recorded.length === ids.length && !m.objectives.some(o => !('id' in o)) &&
      !(m.prize && 'choices' in m.prize)) return false;
    ids.forEach(id => known.add(id));
  }
  return steps.every(id => known.has(id));
}

export function fragmentCount(j:Journey) {
  return fragments.filter(f=>j.steps?.includes(f.id)).length;
}
export function canFind(j:Journey,id:string) {
  return j.completed.includes('erables.intro') && !j.steps?.includes(id) &&
    fragments.some((f,i)=>f.id===id && (!i || j.steps?.includes('map.za')));
}
export function assembling(j:Journey) {
  return fragmentCount(j)===4 && slots.some(id=>!j.steps?.includes(id));
}
export function placePiece(save:Save,id:string) {
  const j=journey(save);
  return assembling(j) && slots.includes(id) && !j.steps?.includes(id) ? recordStep(save,id) : save;
}
export function mapInstruction(j:Journey,zone?:string) {
  const local=fragments.findIndex(f=>f.zone===zone && canFind(j,f.id));
  if (local>=0) return instructions[local]!;
  const i=fragments.findIndex(f=>!j.steps?.includes(f.id));
  return instructions[i>=0 ? i : assembling(j)?4:5]!;
}

export function nextTrack(j: Journey) {
  if (j.completed.includes(quest) && j.steps?.includes('tracks.start'))
    return sites.find(f => !j.steps?.includes(f.id));
}

export function observeTrack(s: Save, id: string) {
  const site = nextTrack(journey(s));
  return site && site.id === id && !site.family ? recordStep(s, id) : s;
}

export function trackInstruction(j: Journey) {
  if (j.completed.includes(trail)) return 'Va voir Émilie à la bibliothèque du village.';
  if (!j.steps?.includes('tracks.start')) return 'Va parler à Flo au village.';
  return nextTrack(j)?.hint ?? 'La pierre porte le signe de ta carte ! Montre-la à Flo au village.';
}
