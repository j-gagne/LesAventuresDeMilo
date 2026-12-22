import { sites } from '../content/tracks';
import { fragmentCount,journey } from '../domain/journey';
import { challengeXP } from '../content/journey';
import kit from '../../art/incoming/pnj-v2/manifest.json';
import { attempt, keyOf, type Action, type Resolution } from '../domain/adventure';
import { checkpoint } from '../domain/chests';
import type { Reward, Save } from '../domain/inventory';
import { items } from '../content/catalog';
import { assetUrl } from '../platform/assetUrl';
import type { SaveRepository } from '../services/saveRepository';
import { icon } from './bag';
import { ChallengePanel } from './challenge';

function guide(id: string) {
  const art = kit.characters.find(c => c.id === id)!;
  return { name: art.name, portrait: assetUrl('assets/characters/pnj/' + art.portrait, import.meta.env.BASE_URL) };
}

export class Adventure {
  // Le dialogue de l’habitant maintient la pause pendant les exercices libres.
  private readonly panel = new ChallengePanel(() => {});
  private active = false;
  private audio?: AudioContext;
  private destroyed = false;
  constructor(private readonly repository: SaveRepository, private readonly pause: (open: boolean) => void) {}

  free(id: string, close: () => void) {
    if (!this.active) this.panel.open(guide(id), close);
  }

  async run(before: Save, action: Action, now = before.activeMs): Promise<Resolution> {
    if (this.active) return { save: await this.repository.load() };
    this.active = true;
    const key = keyOf(action);
    const parent = document.querySelector<HTMLDialogElement>('dialog#craft[open], dialog#treasure[open]') ??
      document.querySelector<HTMLDialogElement>('#greeting[open]');
    const transact = async (solved?: { serial: number; word: string }) => {
      let outcome: Resolution;
      const committed = await this.repository.update(current => {
        outcome = attempt(checkpoint(current, now), before, action, solved);
        return outcome.save;
      });
      return { ...outcome!, save: committed };
    };
    try {
      const first = await transact();
      const ticket = first.ticket;
      if (!ticket || this.destroyed || (parent && !parent.open)) return first;
      this.pause(true);
      let result: Promise<Resolution> | undefined;
      const assist = () => {
        void this.repository.update(s => {
          const data = s.adventure;
          if (data?.pending[key]?.serial !== ticket.serial) return s;
          return { ...s, adventure: { ...data, pending: { ...data.pending, [key]: { ...ticket, helped: true } } } };
        }).catch(() => { document.querySelector<HTMLElement>('#practice-warning')!.hidden = false; });
      };
      let failed = false;
      await this.panel.ask(guide(ticket.guide), ticket, assist, word => {
        if (!('chest' in action || 'recipe' in action)) {
          try {
            this.audio ??= new AudioContext();
            void this.audio.resume().catch(() => {});
          } catch { /* Le jeu reste disponible sans audio. */ }
        }
        result = transact({ serial: ticket.serial, word }).catch(() => { failed = true; return first; });
      },sites.find(site=>site.id===key)?.family);
      const final = result ? await result : { save: await this.repository.load() };
      if (failed) throw Error('Sauvegarde impossible');
      if (final.earned && final.rewards && !this.destroyed && !('chest' in action)) {
        this.celebrate(final.rewards, 'recipe' in action ? parent : null,
          'fragment' in action ? fragmentCount(journey(final.save)) : 0);
      }
      return final;
    } finally {
      this.active = false;
      this.pause(false);
    }
  }

  private celebrate(rewards: Reward[], parent: HTMLElement | null, count:number) {
    const banner = document.createElement('div');
    banner.className = 'earned';
    banner.setAttribute('role', 'status');
    for (const { item, quantity } of [{ item: 'star', quantity: challengeXP } as const, ...rewards]) {
      const image = new Image();
      image.src = icon(item);
      image.alt = items.get(item)!.name;
      banner.append(image);
      if (quantity) banner.append('+' + quantity);
    }
    if (count) {
      const paper=new Image();
      paper.src=icon('treasure-map');
      paper.alt='Morceaux de carte';
      banner.append(paper,count+'/4');
    }
    (parent ?? document.body).append(banner);
    window.setTimeout(() => banner.remove(), 1600);
    const audio = this.audio;
    if (parent || audio?.state !== 'running') return;
    [659, 784, 1047].forEach((hz, i) => {
      const start = audio.currentTime + i * 0.08;
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = hz;
      gain.gain.setValueAtTime(0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
      tone.connect(gain).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 0.26);
    });
  }

  destroy() {
    this.destroyed = true;
    this.panel.destroy();
    void this.audio?.close().catch(() => {});
  }
}
