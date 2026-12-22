import { canFind, nextTrack, journey, earn, solvedObjective } from './journey';
import { challengeXP } from '../content/journey';
import { education } from '../content/education';
import { chestDelayMs } from '../content/erables-chests';
import { harvestRules, type Resource } from '../content/harvest';
import type { Recipe } from '../content/recipes';
import { available, claim, type Chest } from './chests';
import { craft, requirements, revision } from './crafting';
import { boosted, yieldType } from './food';
import { harvest, stage } from './harvest';
import { collect, grant, type AdventureState, type Pickup, type Reward, type Save, type Ticket } from './inventory';

export type Action = { track: string } | { fragment: string } | { resource: Resource } | { pickup: Pickup } | { chest: Chest } | { recipe: Recipe } | { resident: string };
type Kind = keyof typeof education.frequency;
export function keyOf(a: Action) {
  if ('track' in a) return a.track;
  if ('fragment' in a) return a.fragment;
  if ('resident' in a) return 'resident.' + a.resident;
  if ('recipe' in a) return 'craft.' + a.recipe.furniture;
  return 'resource' in a ? a.resource.id : 'pickup' in a ? a.pickup.id : a.chest.id;
}

export function kindOf(a: Action): Kind | undefined {
  if ('recipe' in a) return 'craft';
  if ('resident' in a || 'fragment' in a || 'track' in a) return 'resident';
  if ('chest' in a) return a.chest.kind;
  if ('resource' in a) {
    if (a.resource.tool === 'axe') return 'tree';
    if (a.resource.tool === 'pickaxe') return 'rock';
  }
  const type = yieldType('pickup' in a ? a.pickup.item : a.resource.rewards[0]!.item);
  return type === 'fruit' || type === 'vegetable' ? type : undefined;
}

function draw(kind: Kind, random: () => number, action: Action) {
  if ('resource' in action && action.resource.mandatory) return true;
  return random() * 100 < Math.max(50, education.frequency[kind]);
}

export function spawn(save: Save, actions: Action[], random = Math.random): Save {
  const data: AdventureState = save.adventure ?? { flags: {}, pending: {}, serial: 0, last: '' };
  const flags = { ...data.flags };
  for (const a of actions) {
    const key = keyOf(a), kind = kindOf(a);
    if (kind && flags[key] === undefined) flags[key] = draw(kind, random, a);
  }
  return { ...save, adventure: { ...data, flags } };
}

export function chooseGuide(random: () => number) {
  const { za, flo, sophie } = education.guides;
  const n = random() * (za + flo + sophie);
  return n < za ? 'za' : n < za + flo ? 'flo' : 'sophie';
}

// La révision de l'action et le numéro du défi sont contrôlés dans la transaction IndexedDB.
function eligible(s: Save, before: Save, a: Action) {
  if ('track' in a) {
    const site = nextTrack(journey(s));
    return !!site?.family && site.id === a.track;
  }
  if ('fragment' in a) return canFind(journey(s),a.fragment);
  if ('resident' in a) return true;
  if ('recipe' in a) return revision(s) === revision(before) && requirements(a.recipe, s.inventory).every(c => !c.missing);
  if ('chest' in a) return s.chests[a.chest.id] === before.chests[a.chest.id] && available(s, a.chest);
  if ('pickup' in a) return !s.collected.includes(a.pickup.id);
  const r = a.resource;
  return s.harvest?.[r.id]?.revision === before.harvest?.[r.id]?.revision && stage(s, r) !== 'waiting' &&
    (stage(s, r) === 'ripe' || (r.tool !== 'hand' && !!s.inventory[r.tool]));
}

export function finalStep(s: Save, a: Action) {
  if (!('resource' in a)) return true;
  const r = a.resource;
  if (r.tool === 'watering-can') return stage(s, r) === 'ripe';
  return (s.harvest?.[r.id]?.hits ?? 0) + 1 >= harvestRules[r.tool].blows;
}

export interface Resolution { save: Save; ticket?: Ticket; rewards?: Reward[]; earned?: boolean }
export function attempt(current: Save, before: Save, a: Action, solved?: { serial: number; word: string },
  random = Math.random): Resolution {
  const key = keyOf(a), kind = kindOf(a);
  const ticket = current.adventure?.pending[key];
  if (!eligible(current, before, a) || (solved && ticket?.serial !== solved.serial)) return { save: current };
  const save = spawn(current, [a], random);
  const data = save.adventure!;
  const final = finalStep(save, a);
  const gated = !!kind && final && (('resource' in a && a.resource.mandatory) || data.flags[key] || ticket || education.frequency[kind] === 100);
  if (gated && !solved) {
    if (ticket) return { save, ticket };
    const serial = data.serial + 1;
    const subject = random() < education.mathShare ? 'math' : 'fr';
    const history = subject === 'fr' ? data.recentFrench?.join('|') : undefined;
    const next: Ticket = { serial, subject,
      seed: Math.floor(random() * 4294967296), avoid: history && history.length <= 512 ? history : data.last, helped: false,
      guide: 'resident' in a ? a.resident : 'track' in a ? 'flo' : key==='map.za' ? 'za' : chooseGuide(random) };
    return { save: { ...save, adventure: { ...data, serial, pending: { ...data.pending, [key]: next } } }, ticket: next };
  }
  if (solved && !gated) return { save: current };

  let next: Save;
  let base: readonly Reward[] = [];
  const extra: Reward[] = [];
  if ('resource' in a) {
    next = harvest(save, a.resource, save.harvest?.[key]?.revision ?? 0);
    if (final) base = a.resource.rewards;
  } else if ('pickup' in a) {
    base = [a.pickup];
    next = collect(save, { ...a.pickup, ...boosted(save, a.pickup) });
  } else if ('chest' in a) {
    next = claim(save, a.chest, save.chests[key], chestDelayMs);
    base = a.chest.rewards;
  } else if ('recipe' in a) {
    next = craft(save, a.recipe.furniture, revision(before));
    if (solved) for (const { item, required } of requirements(a.recipe, save.inventory)) {
      const quantity = Math.floor(required * education.refund);
      if (quantity) extra.push({ item, quantity });
    }
  } else next = save;
  if (next === save && !('resident' in a || 'fragment' in a || 'track' in a)) return { save: current };
  const rewards = base.map(r => 'chest' in a ? { ...r } : boosted(save, r));
  if (solved && kind) {
    if ('resource' in a || 'pickup' in a) base.forEach(({ item, quantity }, i) => {
      const bonus = quantity * education.extraHarvest;
      extra.push({ item, quantity: bonus });
      rewards[i]!.quantity += bonus;
    });
    if ('recipe' in a) rewards.push(...extra);
    const coin = { item: 'coin', quantity: education.coins[kind] } as const;
    extra.push(coin);
    const coins = rewards.find(r => r.item === 'coin');
    if (coins) coins.quantity += coin.quantity;
    else rewards.push(coin);
    next = solvedObjective(earn(grant(next, extra), challengeXP), key);
  }
  if (final && kind) {
    const pending = { ...data.pending };
    delete pending[key];
    const flags = { ...data.flags, [key]: draw(kind, random, a) };
    const recentFrench = solved && ticket?.subject === 'fr'
      ? [...new Set([solved.word, ...data.recentFrench ?? []])].slice(0,5) : data.recentFrench;
    next = { ...next, adventure: { ...data, ...(recentFrench ? { recentFrench } : {}), flags, pending, last: solved?.word ?? data.last } };
  }
  return { save: next, rewards, earned: !!solved };
}
