import { trail, stone, trailTitle } from '../content/tracks';
import { observeTrack, trackInstruction } from '../domain/journey';
import prints from './prints.svg';
import symbol from './symbol.svg';
import './assembly.css';
import { assembly } from './assembly';
import { quest } from '../content/tornMap';
import { assembling, mapInstruction, placePiece } from '../domain/journey';
import { interlude, levels, missions, type Level, type Mission } from '../content/journey';
import { Narration } from './narration';
import { furnishing } from '../content/house';
import { adventureOf, availableMissions, chapter, claimGift, gifts, journey, missionProgress,
  progress, status, unlocked, type Journey } from '../domain/journey';
import type { Save } from '../domain/inventory';
import { localSave, type snapshot } from '../services/saveRepository';
import { settingsPanel } from './settings';
import { picture } from '../game/rendering/houseView';
import { icon } from './bag';
import { action, art, character, el, pictureOf } from './villageArt';
import { showMap, type MapData } from './map';

const byId = (id: string) => document.getElementById(id)!;
const illustration = (m: Mission) => m.icon === 'chair' || m.icon === 'bouquet' ? picture(m.icon) : icon(m.icon);
function label(l: Level) {
  if (l.coins) return l.coins + ' pièces';
  if (l.gift) return l.gift === 'both' ? 'Surprise de Flo et Za' : 'Cadeau de ' + character(l.gift).name;
  return l.furniture ? furnishing.get(l.furniture)!.name : 'Départ';
}
function award(l: Level) {
  if (l.coins) return icon('coin');
  if (l.gift) return art(l.gift === 'za' ? 'violet' : 'vert');
  return l.furniture ? picture(l.furniture) : art('stars');
}

export class VillageUI {
  private readonly hud = byId('village-hud');
  private readonly panel = byId('village-panel') as HTMLDialogElement;
  private readonly content = byId('village-content');
  private readonly abort = new AbortController();
  private save?: Save;
  private disposeMap: (() => void) | undefined;
  private celebration: number[] = [];
  private readonly narration = new Narration();
  private busy = false;
  private after: (() => void) | undefined;

  constructor(private readonly pause: (open: boolean) => void, private readonly apply: (s: Save) => void,
    private readonly data: (s: Save) => MapData, canOpen: () => boolean, private readonly capture: () => ReturnType<typeof snapshot>,
    private readonly exploring = false, private readonly zone?:string) {
    const options = { signal: this.abort.signal };
    const image = (id: string, url: string) => { byId(id).querySelector('img')!.src = url; };
    image('profile-button', art('face'));
    image('purse', icon('coin'));
    image('bag-open', art('sac'));
    image('go-home', art('maison'));
    image('map-button', icon('treasure-map'));
    const on = (id: string, run: () => void) => byId(id).addEventListener('click', () => {
      if (!document.querySelector('dialog[open]') && canOpen() && this.save) run();
    }, options);
    if (!exploring) {
      on('profile-button', () => this.profile());

      on('tracking', () => this.book());
    }
    on('journal-button', () => this.book());
    on('map-button', () => this.map());
    byId('village-close').onclick = () => this.panel.close();
    this.panel.addEventListener('close', () => {
      this.cleanup();
      this.pause(false);
      this.after?.();
      this.after = undefined;
    }, options);
    document.addEventListener('close', () => window.setTimeout(() => this.congratulate(), 0), { ...options, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.narration.stop(); }, options);
  }

  sync(s: Save) {
    if (this.exploring) {
      this.hud.classList.toggle('with-quest',availableMissions(journey(s)).some(m=>m.id===quest || m.id===trail));
      this.save = s;
      this.hud.hidden = false;
      return;
    }
    const j = journey(s), p = progress(j.xp);
    if (this.save) {
      const old = progress(journey(this.save).xp).number;
      for (let n = old + 1; n <= p.number; n++) this.celebration.push(n);
    }
    this.save = s;
    this.hud.hidden = false;
    const face = byId('profile-button');
    face.style.setProperty('--arc', p.fraction * 360 + 'deg');
    face.querySelector('b')!.textContent = String(p.number);
    byId('purse').querySelector('b')!.textContent = String(s.coins);
    byId('journal-button').classList.toggle('news', availableMissions(j).some(m => !j.seen.includes(m.id)));
    const tracked = missions.find(m => m.id === j.tracking);
    byId('tracking').hidden = !tracked;
    byId('tracking').textContent = tracked ? '⚑ ' + tracked.title : '';
    this.congratulate();
  }

  private celebrationTimer?: number;

  private cleanup() {
    window.clearTimeout(this.celebrationTimer);
    this.narration.stop();
    this.disposeMap?.();
    this.disposeMap = undefined;
    this.content.replaceChildren();
  }

  private open(mode: string, title: string) {
    this.cleanup();
    this.panel.dataset.screen = mode;
    this.panel.setAttribute('aria-label', title);
    if (!this.panel.open) { this.pause(true); this.panel.showModal(); }
  }

  private async update(change: (j: Journey, s: Save) => Save) {
    if (this.busy) return;
    this.busy = true;
    try {
      const save = await localSave.update(s => change(journey(s), s));
      if (!this.abort.signal.aborted) { this.apply(save); return save; }
    } catch { this.content.append(el('strong', 'Sauvegarde impossible. Réessaie !')); }
    finally { this.busy = false; }
  }

  private profile() {
    this.open('profile', 'Profil de Milo');
    const j = journey(this.save!), p = progress(j.xp);
    const top = el('div', '', 'profile-top'), details = el('div');
    const bar = el('progress');
    bar.max = 1;
    bar.value = p.fraction;
    const percent = (p.fraction * 100).toLocaleString('fr-CA', { maximumFractionDigits: 2 });
    details.append(el('b', 'MILO   •   NIVEAU ' + p.number), el('h2', p.level.title ?? 'Niveau ' + p.number),
      bar, el('span', j.xp + ' étoiles · ' + percent + ' %'),
      el('div', p.next ? 'Encore ' + p.remaining + ' étoiles pour le niveau ' + (p.number + 1) : 'Tous les niveaux sont atteints !'));
    const settings = action('⚙ Paramètres', () => {
      this.open('settings', 'Ma partie');
      this.content.append(settingsPanel(this.capture, () => this.profile()));
    });
    top.append(pictureOf(art('face')), details, settings);
    const cards = el('div', '', 'level-list');
    levels.forEach((l, i) => {
      const claimed = l.gift ? j.claimed.includes(i + 1) : i < p.number;
      const card = el('div', '', claimed ? 'obtained' : '');
      card.append(el('b', 'Niveau ' + (i + 1)), pictureOf(award(l)), el('span', label(l) + (claimed ? ' ✓' : '')));
      if (l.gift && !claimed && i < p.number) card.append(action('Voir la carte', () => this.map(l.gift === 'both' ? 'flo' : l.gift)));
      cards.append(card);
    });
    this.content.append(top, el('h3', 'Mes récompenses   ·   Glisse pour voir la suite →'), cards);
    const active = cards.children[p.number - 1] as HTMLElement;
    cards.scrollLeft = active.offsetLeft - cards.offsetLeft;
  }

  private congratulate() {
    if (!this.celebration.length || document.querySelector('dialog[open]') || this.abort.signal.aborted) return;
    const n = this.celebration.shift()!, l = levels[n - 1]!;
    this.open('level', 'Niveau ' + n);
    const message = l.gift && l.gift !== 'both' ? character(l.gift).name + ' a un cadeau pour toi !' : label(l);
    const reward = el('div', message, 'level-prize');
    reward.prepend(pictureOf(award(l)));
    this.content.append(el('h1', 'Niveau ' + n + ' !'), el('strong', l.title ?? ''), pictureOf(art('saut')), reward,
      action('Continuer', () => this.panel.close(), 'green'));
    this.celebrationTimer = window.setTimeout(() => this.panel.close(), 5000);
    for (let i = 0; i < 14; i++) {
      const star = pictureOf(icon('star'));
      star.className = 'confetti';
      star.style.left = (i % 2 ? 68 : 4) + (i * 13 % 27) + '%';
      star.style.top = (7 + i * 23 % 78) + '%';
      star.style.animationDelay = i * 35 + 'ms';
      this.content.append(star);
    }
  }

  gift(id: string) {
    const n = gifts(journey(this.save!), id)[0];
    if (!n) return;
    this.open('gift', 'Mon cadeau');
    const l = levels[n - 1]!;
    const people = el('div', '', 'gift-people');
    for (const who of l.gift === 'both' ? ['flo', 'za'] : [id]) people.append(pictureOf(character(who).image, character(who).name));
    people.append(pictureOf(award(l)));
    const take = action('Ouvrir mon cadeau', async () => {
      take.disabled = true;
      const saved = await this.update((_, s) => claimGift(s, id, n));
      if (!saved) { take.disabled = false; return; }
      if (this.panel.open && this.panel.dataset.screen === 'gift') this.content.replaceChildren(el('h2', 'Dans ta maison !'),
        pictureOf(picture(l.furniture!)), el('strong', furnishing.get(l.furniture!)!.name),
        action('Merci !', () => this.panel.close(), 'green'));
    }, 'green');
    this.content.append(el('h2', label(l)), people, el('p', l.gift === 'both' ? 'Une surprise de tes deux sœurs !' : 'J’ai une surprise pour toi !'), take);
  }

  async observe(id:string) {
    const save=await this.update((_,s)=>observeTrack(s,id));
    if (!save?.journey?.steps?.includes(id)) return;
    const message=trackInstruction(save.journey);
    this.open('gift',trailTitle);
    this.content.append(el('h2',id===stone?'La pierre mystérieuse':'Des empreintes !'),
      pictureOf(id===stone?symbol:prints),el('strong',message),
      action('🔊 Écouter',()=>this.narration.speak(message)),
      action('Continuer',()=>this.panel.close(),'green'));
    this.narration.speak(message);
  }

  puzzle() {
    if (!this.save || !assembling(journey(this.save))) return;
    this.open('assembly','La carte déchirée');
    assembly(this.content,journey(this.save).steps ?? [],this.narration,async id=>{
      const saved=await this.update((_,s)=>placePiece(s,id));
      return !!saved?.journey?.steps?.includes(id);
    },()=>this.panel.close());
  }

  private book() {
    this.open('book', 'Mes missions');
    const j = journey(this.save!);
    const list = el('div', '', 'mission-list'), details = el('div', '', 'mission-detail');
    const pages = el('div', '', 'mission-pages');
    pages.append(list, details);
    const current = chapter(j);
    const main = missions.filter(m => adventureOf(m).chapter === current.id && adventureOf(m).category === 'main');
    const count = main.filter(m => j.completed.includes(m.id)).length;
    const heading = el('h2', current.title + '  ·  ' + count + '/' + main.length);
    const header = el('div', '', 'mission-header');
    header.append(heading);
    this.content.append(header, pages);
    const select = (m: Mission) => {
      const state = status(j, m), figure = el('div', '', 'mission-art');
      for (const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mission === m.id));
      figure.append(pictureOf(character(m.guide).image, character(m.guide).name), pictureOf(m.id===trail ? (j.steps?.includes(stone)?symbol:prints) : illustration(m)));
      const done = state === 'Terminée';
      const text = m.id===trail ? trackInstruction(j) : m.id===quest && !done ? mapInstruction(j,this.zone) : done && m.unlocks?.some(u => u.id === interlude.event) ? interlude.journal :
        done ? 'Bravo ! Mission terminée.' : m.text;
      const meter = el('progress');
      const { value, total } = missionProgress(this.save!, m);
      meter.max = total;
      meter.value = value;
      meter.setAttribute('aria-label', 'Progression');
      const buttons = el('div', '', 'mission-actions');
      buttons.append(action('🔊 Écouter', () => this.narration.speak(text)));
      if (!done) {
        const follow = async (go: boolean) => {
          const saved = await this.update((old,s) => ({ ...s, journey: { ...old,
            tracking: old.completed.includes(m.id) || (!go && old.tracking === m.id) ? '' : m.id } }));
          if (!saved || !this.panel.open || this.panel.dataset.screen !== 'book') return;
          if (go) this.map(m.id===quest || m.id===trail ? m.id : m.target);
          else { this.book(); }
        };
        if (m.id===quest && assembling(j)) buttons.append(action('Assembler',()=>this.puzzle(),'green'));
        else buttons.append(action(j.tracking === m.id ? 'Ne plus suivre' : 'Suivre', () => void follow(false)),
          action('M’y conduire', () => void follow(true), 'green'));
      }
      details.replaceChildren(figure, el('strong', text), meter, el('span', value + '/' + total + ' · Récompense · ' + m.reward), buttons);
      this.narration.speak(text);
    };
    const visible = missions.filter(m => (!this.exploring || m.id===quest || m.id===trail) && status(j, m) !== 'Verrouillée');
    const waiting = unlocked(j, 'event', interlude.event);
    const preferred = visible.find(m => m.id === j.tracking) ??
      (waiting ? visible.find(m => (m.id===quest || m.id===trail) && !j.completed.includes(m.id)) : undefined) ??
      availableMissions(j)[0] ?? visible[0]!;
    const show = (group: string) => {
      for (const b of header.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.group === group));
      list.replaceChildren();
      const entries = visible.filter(m => adventureOf(m).category === group);
      entries.sort((a,b) => Number(j.completed.includes(a.id)) - Number(j.completed.includes(b.id)));
      for (const m of entries) {
        const b = action('', () => select(m));
        b.dataset.mission = m.id;
        const text = el('span', m.title);
        text.append(el('small', character(m.guide).name + ' · ' + status(j,m)));
        b.append(pictureOf(m.id===trail ? (j.steps?.includes(stone)?symbol:prints) : illustration(m)), text);
        list.append(b);
      }
      select(entries.includes(preferred) ? preferred : entries[0]!);
      list.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
    };
    for (const group of ['main', 'side'] as const) {
      if (!visible.some(m => adventureOf(m).category === group)) continue;
      const b = action(group === 'main' ? 'Histoire principale' : 'Missions secondaires', () => show(group));
      b.dataset.group = group;
      header.append(b);
    }
    show(adventureOf(preferred).category);
    const ids = availableMissions(j).filter(m=>visible.includes(m)).map(m => m.id);
    if (ids.some(id => !j.seen.includes(id))) void this.update((old,s) => ({ ...s,
      journey: { ...old, seen: [...new Set([...old.seen, ...ids])] } }));
  }

  private map(focus?: string) {
    this.open('map', 'Ma carte');
    const data = this.data(this.save!);
    const j = journey(this.save!);
    if (!this.exploring) for (const d of data.places) {
      d.note = availableMissions(j).filter(m => m.target === d.id).map(m => m.title).join(' · ');
      d.gift = !!gifts(j, d.id).length;
    }
    if (data.objectiveId) {
      const target=data.places.find(d=>d.id===data.objectiveId);
      if (target && !target.resident) target.note=[target.note,j.completed.includes(quest)?trailTitle:'La carte déchirée'].filter(Boolean).join(' · ');
      if (focus===quest || focus===trail) focus=data.objectiveId;
    }
    this.disposeMap = showMap(this.content, { ...data, travel: d => {
      this.after = () => data.travel(d);
      this.panel.close();
    } }, focus);
  }

  destroy() {
    this.hud.classList.remove("with-quest");
    this.abort.abort();
    this.cleanup();
    this.panel.close();
    this.hud.hidden = byId('tracking').hidden = true;
  }
}
