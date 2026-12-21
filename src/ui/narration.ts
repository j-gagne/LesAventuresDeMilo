import { education } from '../content/education';

// Le carnet et les conversations suivent les mêmes réglages que les défis.
export class Narration {
  private current: SpeechSynthesisUtterance | undefined;

  stop() {
    if (!this.current) return;
    this.current = undefined;
    window.speechSynthesis?.cancel();
  }

  speak(text: string) {
    this.stop();
    const synth = window.speechSynthesis;
    if (!synth || !text || document.hidden) return;
    try {
      const voice = new SpeechSynthesisUtterance(text);
      voice.lang = education.language;
      voice.rate = education.rate;
      const voices = synth.getVoices();
      voice.voice = voices.find(v => v.lang.toLowerCase() === voice.lang.toLowerCase()) ??
        voices.find(v => v.lang.startsWith('fr')) ?? null;
      voice.onend = voice.onerror = () => { if (this.current === voice) this.current = undefined; };
      this.current = voice;
      synth.speak(voice);
    } catch { this.current = undefined; }
  }
}
