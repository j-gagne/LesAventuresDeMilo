import { canFind, acknowledge, dialogue, journey } from '../domain/journey';
import type { Save } from '../domain/inventory';
import { localSave } from '../services/saveRepository';
import { Narration } from './narration';

export class Conversation {
  private readonly voice = new Narration();
  private readonly message = document.querySelector<HTMLElement>('#resident-message')!;
  private readonly next = document.querySelector<HTMLButtonElement>('#resident-next')!;
  private readonly replay = document.querySelector<HTMLButtonElement>('#resident-replay')!;
  private speaker = '';
  private session = 0;

  constructor(private readonly dialog: HTMLDialogElement, private readonly apply: (s: Save) => void, signal: AbortSignal) {
    this.replay.addEventListener('click', () => this.voice.speak(this.message.textContent ?? '', this.speaker), { signal });
    // Les activités ouvrent un autre dialogue par-dessus la conversation.
    dialog.addEventListener('click', e => {
      if (e.target instanceof Element && e.target.closest('form')) this.voice.stop();
    }, { signal, capture: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.voice.stop(); }, { signal });
    dialog.addEventListener('close', () => this.stop(), { signal });
    signal.addEventListener('abort', () => this.stop(), { once: true });
  }

  private stop() {
    this.session++;
    this.voice.stop();
    this.next.onclick = null;
  }

  async open(id: string, greeting: string, gift: Promise<string | undefined>, current: () => Save | undefined) {
    const session = ++this.session;
    this.speaker = id;
    this.next.hidden = this.replay.disabled = true;
    this.message.textContent = '';
    this.dialog.showModal();
    const present = await gift;
    const active = () => this.session === session && this.dialog.open;
    const display = (save: Save | undefined, giftText?: string) => {
      if (!active()) return;
      const line = save && dialogue(journey(save), id);
      const challenge=this.dialog.querySelector<HTMLInputElement>('#paid-challenge')!;
      challenge.value=id==='za' && save && canFind(journey(save),'map.za') ? 'Défi de la carte' : 'Défi';
      const text = giftText || line?.text || greeting;
      this.message.textContent = text;
      this.replay.disabled = false;
      this.next.disabled = false;
      this.next.hidden = !line?.step;
      this.next.textContent = !giftText && line?.last ? 'Terminer' : 'Suite →';
      if (!document.querySelector('dialog[open]:not(#greeting)')) this.voice.speak(text, id);
      const step = line?.step;
      if (!step) return;
      this.next.onclick = async () => {
        if (giftText) { display(current()); return; }
        this.next.disabled = true;
        try {
          const saved = await localSave.update(s => acknowledge(s, id, step));
          this.apply(saved);
          display(saved);
        } catch {
          if (!active()) return;
          this.next.disabled = false;
          this.message.textContent = 'Je n’ai pas pu noter la suite. Réessaie !';
          this.voice.speak(this.message.textContent, id);
        }
      };
    };
    display(current(), present);
  }
}
