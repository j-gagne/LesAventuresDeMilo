import { sites, trail } from '../content/tracks';
import { fragments,quest } from '../content/tornMap';
import { sanctuaryResources } from '../content/maps/sanctuary';
import { ruinResources } from '../content/maps/ruins';
import { meadowResources } from '../content/maps/meadow';
import { bankResources } from '../content/maps/banks';
import { forestResources } from '../content/maps/forest';
import { version } from '../../package.json';
import { mathi } from '../content/commerce';
import { education } from '../content/education';
import { chestDelayMs, erablesChests } from '../content/erables-chests';
import { erablesPickups } from '../content/erables-pickups';
import { erablesResidents } from '../content/erables-residents';
import { foods, type Food } from '../content/food';
import { harvestRules, toolIds } from '../content/harvest';
import { cottage, room } from '../content/house';
import { challengeXP, levels, missions } from '../content/journey';
import { villageWorld } from '../content/maps/erables-village';
import { settings } from '../content/prototype-settings';
import { recipes } from '../content/recipes';
import { finalStep, keyOf, kindOf, type Action } from './adventure';
import { available } from './chests';
import { isFree } from './collisions';
import type { Point } from './geometry';
import { stage } from './harvest';
import { arrange, insideWorld, starter } from './house';
import { parseSave, type Save } from './inventory';
import { canFind, nextTrack, fragmentCount, availableMissions, journey, villageResources } from './journey';
import type { Facing } from './movement';
import { practiceKey, type Statistics } from './practice';

export const maxBytes = 5 * 1024 * 1024;
export interface Position {
  outside: Point;
  inside?: Point;
  facing: Facing;
}
export interface Snapshot {
  game: Save;
  position: Position;
  practice: Statistics[];
}
export interface Archive {
  format: 'les-aventures-de-milo';
  schemaVersion: 1;
  gameVersion: string;
  exportedAt: string;
  data: Snapshot;
}

function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Données de partie invalides');
}
function fields(value: object, keys: string) {
  check(value && Object.getPrototypeOf(value) === Object.prototype &&
    Object.keys(value).every(k => keys.split(' ').includes(k)));
}
function date(value: string) {
  check(typeof value === 'string' && value.length === 24 && new Date(value).toISOString() === value);
}
function identifier(value: string) {
  check(typeof value === 'string' && /^[\p{L}\p{N}_.:+,|/-]{1,512}$/u.test(value));
}
function unique(values: unknown[]) {
  check(new Set(values).size === values.length);
}
const skills = {
  reading: ['lecture-orale', 'lecture-phrase'], spell: ['orthographe'], complete: ['segments'],
  math: Object.keys(education.mathLimits).filter(k => k !== 'includeZero'),
};
function validatePractice(records: Statistics[]) {
  check(Array.isArray(records));
  for (const s of records) {
    fields(s, 'version type skill contentId attempts independent assisted errors guided lastPractice');
    identifier(s.contentId);
    date(s.lastPractice);
    check(s.version === 1 && typeof s.type === 'string' && Object.hasOwn(skills, s.type) && skills[s.type].includes(s.skill));
    const counts = [s.attempts, s.independent, s.assisted, s.errors, s.guided];
    check(counts.every(n => Number.isSafeInteger(n) && n >= 0 && n <= 1e9) && s.attempts > 0 &&
      s.attempts === s.independent + s.assisted + s.errors + s.guided &&
      s.guided === (s.type === 'reading' ? s.attempts : 0));
  }
  unique(records.map(practiceKey));
}

const allResources = [...villageResources, ...forestResources, ...bankResources, ...meadowResources, ...ruinResources, ...sanctuaryResources];
const actions: Action[] = [
  ...sites.filter(f=>f.family).map(f=>({track:f.id})),
  ...fragments.map(f=>({fragment:f.id})),
  ...erablesChests.map(chest => ({ chest })), ...erablesPickups.map(pickup => ({ pickup })),
  ...allResources.map(resource => ({ resource })), ...recipes.map(recipe => ({ recipe })),
  ...erablesResidents.map(person => ({ resident: person.id })),
];
const challenges = new Map(actions.filter(kindOf).map(a => [keyOf(a), a]));
function validateAdventure(s: Save) {
  const a = s.adventure;
  check(a);
  fields(a, 'serial flags pending last recentFrench');
  check(a.serial <= 1e9);
  a.recentFrench?.forEach(identifier);
  if (a.last) identifier(a.last);
  for (const id of Object.keys(a.flags)) check(challenges.has(id));
  const visited = new Set(Object.keys(a.flags).map(id => id.split('.')[0]));
  for (const [key, action] of challenges) {
    // Les anciens exports peuvent omettre une zone entière avant sa première visite.
    const prefix = key.split('.')[0]!;
    if (['forest','banks','meadow','ruins','sanctuary'].includes(prefix) && !visited.has(prefix)) {
      check(!s.harvest?.[key]);
      continue;
    }
    if ('resource' in action && action.resource.mandatory) check(a.flags[key] === true);
    if (!('recipe' in action || 'resident' in action || 'track' in action || 'fragment' in action)) check(Object.hasOwn(a.flags, key));
    if (education.frequency[kindOf(action)!] === 100) check(a.flags[key] !== false);
  }
  unique(Object.values(a.pending).map(t => t.serial));
  for (const [id, t] of Object.entries(a.pending)) {
    fields(t, 'subject serial seed guide avoid helped');
    const action = challenges.get(id);
    check(action && a.flags[id] === true && t.seed >= 0 && t.seed < 2 ** 32 && finalStep(s, action));
    check('resident' in action ? t.guide === action.resident : Object.hasOwn(education.guides, t.guide));
    if (t.avoid) identifier(t.avoid);
    if ('track' in action) check(nextTrack(journey(s))?.id===id && t.guide==='flo');
    if ('fragment' in action) check(canFind(journey(s),id));
    if ('pickup' in action) check(!s.collected.includes(id));
    if ('chest' in action) check(available(s, action.chest));
    if ('resource' in action) check(stage(s, action.resource) !== 'waiting');
    // Les matériaux d'une recette peuvent avoir été vendus depuis le tirage.
    // attempt revérifie les coûts et exige toujours la résolution du ticket.
  }
}

function validateWorld(s: Save, pos: Position) {
  fields(pos, 'outside inside facing');
  fields(pos.outside, 'x y');
  check(['north', 'south', 'east', 'west'].includes(pos.facing) && isFree(pos.outside, villageWorld, settings.footprint));
  check(s.activeMs <= 1e13 && s.coins <= 1e12 && Object.values(s.inventory).every(n => n <= 1e9));
  check(toolIds.every(id => (s.inventory[id] ?? 0) <= 1));
  check(s.collected.every(id => erablesPickups.some(p => p.id === id)));
  for (const [id, due] of Object.entries(s.chests)) {
    const chest = erablesChests.find(c => c.id === id);
    check(chest && (chest.kind === 'gold' ? due === null : due !== null && due <= s.activeMs + chestDelayMs));
  }
  for (const [id, end] of Object.entries(s.powers ?? {})) {
    check(foods[id as Food].value && end <= s.activeMs + 1e13);
  }
  for (const [id, p] of Object.entries(s.harvest ?? {})) {
    fields(p, 'revision hits due');
    const r = allResources.find(r => r.id === id);
    check(r && p.revision <= 1e9 && p.due <= s.activeMs + harvestRules[r.tool].delay);
    if (r.tool === 'hand') {
      check(!p.hits && p.due > 0);
    } else if (r.tool === 'watering-can') {
      check(!p.hits && !!p.due === (p.revision % 2 === (r.ripe ? 0 : 1)));
      check(s.inventory[r.tool] || (r.ripe && p.revision === 1));
    } else check(s.inventory[r.tool] && p.revision % 3 === p.hits && !!p.due === !p.hits);
  }
  if (s.houses) fields(s.houses, cottage.id);
  const h = s.houses?.[cottage.id];
  if (pos.inside !== undefined) {
    fields(pos.inside, 'x y');
    check(h && isFree(pos.inside, insideWorld(h.pieces), settings.footprint) &&
      Math.hypot(pos.outside.x - cottage.x, pos.outside.y - cottage.y) < 10);
  }
  if (!h) return;
  fields(h, 'version revision pieces storage');
  check(h.revision <= 1e9 && Object.values(h.storage).every(n => n <= 1e9));
  for (const p of h.pieces) {
    fields(p, 'id copy at color');
    check((p.copy ?? 1) <= 1e9);
    if (p.at) fields(p.at, 'x y');
  }
  check(h.pieces[0] && arrange(h, h.pieces[0], pos.inside ?? room.door));
}

function validateJourney(s: Save) {
  const j = s.journey;
  check(j);
  fields(j, 'xp claimed completed seen tracking steps');
  const tracks = sites.filter(f=>f.family && j.steps?.includes(f.id)).length;
  check(j.xp >= (fragmentCount(j)+tracks)*challengeXP+[quest,trail].filter(id=>j.completed.includes(id)).length*50);
  check(j.xp <= 1e10 && j.xp % challengeXP === 0);
  for (const ids of [j.seen, j.completed]) {
    unique(ids);
    check(ids.every(id => missions.some(m => m.id === id)));
  }
  check(!j.tracking || availableMissions(j).some(m => m.id === j.tracking));
  const evidence = { ...s };
  delete evidence.journey;
  const proven = journey(evidence).completed;
  check(proven.every(id => j.completed.includes(id)));
  check(j.completed.every(id => id === 'decorate' ? !!s.houses?.[cottage.id] :
    proven.includes(id) || missions.find(m => m.id === id)?.objectives.every(o => 'id' in o)));
  unique(j.claimed);
  check(j.claimed.every(n => levels[n - 1]?.gift && levels[n - 1]!.threshold <= j.xp));
  const pieces = s.houses?.[cottage.id]?.pieces ?? [];
  const common = new Set([...starter().pieces.map(p => p.id), ...recipes.map(r => r.furniture),
    ...mathi.filter(g => g.kind === 'decor').map(g => g.id)]);
  levels.forEach((level, i) => {
    if (!level.furniture || common.has(level.furniture)) return;
    const earned = level.threshold <= j.xp && (!level.gift || j.claimed.includes(i + 1));
    check(pieces.filter(p => p.id === level.furniture).length === Number(earned));
    if (earned) common.add(level.furniture);
  });
  check(pieces.every(p => common.has(p.id)));
}

export function validateSnapshot(data: Snapshot) {
  fields(data, 'game position practice');
  fields(data.game, 'schemaVersion activeMs chests inventory coins collected journey adventure powers houses harvest');
  check(data.game.schemaVersion === 2);
  const pieces = data.game.houses?.[cottage.id]?.pieces;
  // Borner le travail de vérification des collisions avant d'examiner la disposition.
  if (pieces) check(Array.isArray(pieces) && pieces.length <= 20000 && pieces.filter(p => p?.at).length <= 512);
  const game = parseSave(data.game);
  validateWorld(game, data.position);
  validateJourney(game);
  validateAdventure(game);
  validatePractice(data.practice);
  return data;
}

export function archive(data: Snapshot, now = new Date()): Archive {
  return { format: 'les-aventures-de-milo', schemaVersion: 1, gameVersion: version,
    exportedAt: now.toISOString(), data: validateSnapshot(data) };
}

export function parseArchive(text: string): Archive {
  if (new TextEncoder().encode(text).length > maxBytes) throw Error('Fichier trop volumineux');
  const file: Archive = JSON.parse(text);
  fields(file, 'format schemaVersion gameVersion exportedAt data');
  check(file.format === 'les-aventures-de-milo');
  // Point d’entrée des migrations du conteneur, distinctes de celles de Save.
  if (file.schemaVersion !== 1) throw Error('Version de sauvegarde non prise en charge');
  check(typeof file.gameVersion === 'string' && /^\d+\.\d+\.\d+$/.test(file.gameVersion));
  date(file.exportedAt);
  validateSnapshot(file.data);
  return file;
}
