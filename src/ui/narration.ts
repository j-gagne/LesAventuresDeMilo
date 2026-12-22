import { education } from '../content/education';

export function narrationText(text: string) {
  // Évite la lecture de Za comme le sigle « zone d’activité ».
  return text.replace(/\bZa\b/g, 'Zah');
}

export const speakers = [
  { id: 'za', name: 'Za', pitch: 1.14, gender: 'f', sample: 'Viens vite, Milo ! J’ai trouvé un indice !' },
  { id: 'flo', name: 'Flo', pitch: 1.07, gender: 'f', sample: 'Regarde, les petites fleurs du verger s’ouvrent.' },
  { id: 'sophie', name: 'Sophie', pitch: 1, gender: 'f', sample: 'Prends ton temps, Milo. Je suis là.' },
  { id: 'jo', name: 'Jo', pitch: 0.98, gender: 'm', sample: 'Salut Milo ! On va chercher des pierres ?' },
  { id: 'pierre', name: 'Pierre', pitch: 0.92, gender: 'm', sample: 'Bienvenue dans mon atelier, mon ami !' },
  { id: 'gisele', name: 'Gisèle', pitch: 0.95, gender: 'f', sample: 'Bonjour mon grand ! Le pain est tout chaud.' },
  { id: 'emilie', name: 'Émilie', pitch: 1.03, gender: 'f', sample: 'Ouvrons ce livre et découvrons son histoire.' },
  { id: 'mathi', name: 'Mathi', pitch: 1.1, gender: 'f', sample: 'Quelle belle surprise de te voir au magasin !' },
  { id: 'maxou', name: 'Maxou', pitch: 1.17, gender: 'f', sample: 'Ça mord ! Attrape ta canne, Milo !' },
  { id: 'denis', name: 'Denis', pitch: 0.87, gender: 'm', sample: 'Bienvenue à la mairie de notre beau village.' },
];

// Web Speech ne fournit pas le genre. Les voix inconnues restent disponibles en secours.
function gender(name: string) {
  if (/\b(Claude|Thomas|Daniel|Paul|Henri|Antoine|Jean|Sylvain|male)\b/i.test(name)) return 'm';
  if (/\b(Amélie|Amelie|Chantal|Audrey|Aurélie|Julie|Hortense|Caroline|Denise|Sylvie|Virginie|female)\b/i.test(name)) return 'f';
}

function frenchLanguage(voice: SpeechSynthesisVoice) {
  try {
    const locale = new Intl.Locale(voice.lang.trim().replaceAll('_', '-'));
    if (locale.language === 'fr') return locale.region ? 'fr-' + locale.region : 'fr';
  } catch { /* Ignorer les codes de langue invalides. */ }
  return undefined;
}

export function frenchVoices(voices: SpeechSynthesisVoice[]) {
  return voices.flatMap(voice => {
    const lang = frenchLanguage(voice);
    return lang ? [{ voice, lang, rank: lang === 'fr-CA' ? 0 : lang === 'fr-FR' ? 1 : 2 }] : [];
  }).sort((a, b) => a.rank - b.rank);
}

export function settingsFor(voices: SpeechSynthesisVoice[], speaker?: string, learning = false) {
  const ranked = frenchVoices(voices);
  const profile = speakers.find(p => p.id === speaker);
  let selected = ranked[0];
  if (profile && selected) {
    const matches = ranked.filter(v => gender(v.voice.name) === profile.gender);
    const unknown = ranked.filter(v => !gender(v.voice.name));
    const pool = matches.length ? matches : unknown.length ? unknown : ranked;
    const index = speakers.filter(p => p.gender === profile.gender).indexOf(profile);
    selected = pool[index % pool.length];
  }
  return { voice: selected?.voice ?? null, lang: selected?.lang ?? education.language,
    pitch: profile?.pitch ?? 1, rate: learning ? education.rates.learning : education.rates.normal };
}

export interface Line { text: string; learning?: boolean; speaker?: string | undefined }

export class Narration {
  private static active?: Narration;
  private cancel?: () => void;
  constructor(private readonly onSpeak?: (utterance: SpeechSynthesisUtterance) => void) {}

  stop() {
    this.cancel?.();
    delete this.cancel;
  }

  speak(text: string, speaker?: string) {
    this.play([{ text: narrationText(text), speaker }]);
  }

  play(lines: Line[], end?: () => void, error?: () => void) {
    Narration.active?.stop();
    const synth = window.speechSynthesis;
    if (!synth || document.hidden) { error?.(); return; }
    Narration.active = this;
    let index = 0;
    const next = () => {
      const line = lines[index++];
      if (!line) { delete this.cancel; end?.(); return; }
      try {
        const u = new SpeechSynthesisUtterance(line.text);
        const settings = settingsFor(synth.getVoices(), line.speaker, line.learning);
        if (settings.voice) u.voice = settings.voice;
        u.lang = settings.lang;
        u.pitch = settings.pitch;
        u.rate = settings.rate;
        const detach = () => { u.onend = u.onerror = null; delete this.cancel; };
        this.cancel = () => { detach(); synth.cancel(); };
        u.onend = () => { detach(); next(); };
        u.onerror = () => { detach(); error?.(); };
        synth.speak(u);
        this.onSpeak?.(u);
      } catch { this.stop(); error?.(); }
    };
    // Safari peut publier les voix en plusieurs lots, ou ne jamais émettre l’événement.
    if (synth.addEventListener && !frenchVoices(synth.getVoices()).length) {
      const ready = () => { this.stop(); next(); };
      const changed = () => { if (frenchVoices(synth.getVoices()).length) ready(); };
      const timer = window.setTimeout(ready, 500);
      synth.addEventListener('voiceschanged', changed);
      this.cancel = () => {
        window.clearTimeout(timer);
        synth.removeEventListener('voiceschanged', changed);
      };
    } else next();
  }
}
