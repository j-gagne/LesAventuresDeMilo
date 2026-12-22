import { expect, it } from 'vitest';
import { missions } from '../../src/content/journey';
import { frenchVoices, narrationText, settingsFor, speakers } from '../../src/ui/narration';

it('classe les langues françaises et exclut les voix anglaises même avec un nom français', () => {
  const voices = ['en-CA', 'fr_BE', 'fr-FR', 'FR_ca', 'fr-?', 'en-US'].map(lang => ({
    name: 'Amélie', lang, localService: true, default: lang === 'en-CA', voiceURI: lang,
  }));
  expect(frenchVoices(voices).map(v => v.lang)).toEqual(['fr-CA', 'fr-FR', 'fr-BE']);
  for (const id of [undefined, ...speakers.map(p => p.id)]) {
    expect(settingsFor(voices.slice(0, 1), id)).toMatchObject({ voice: null, lang: 'fr-CA' });
    expect(settingsFor(voices, id).lang).toMatch(/^fr-/);
  }
  expect(settingsFor(voices.slice(0, 3)).lang).toBe('fr-FR');
});

it('préserve les noms affichés et distingue Za du sigle à l’oral', () => {
  const text = missions.find(m => m.id === 'axe')!.text;
  expect(text).toContain('Va voir Za pour');
  expect(narrationText(text)).toContain('Va voir Zah pour');
  const others = 'Jo, Flo, Denis, Pierre, Gisèle, Mathi et Émilie';
  expect(narrationText(others)).toBe(others);
});

it('privilégie le français canadien et distingue les dix profils même avec une seule voix', () => {
  const voices = ['Thomas', 'Amélie', 'Claude', 'Audrey'].map((name, i) => ({
    name, lang: i === 1 || i === 2 ? 'fr-CA' : 'fr-FR', localService: true, default: false, voiceURI: name,
  }));
  expect(settingsFor(voices).voice?.name).toBe('Amélie');
  expect(settingsFor(voices, 'za').voice?.name).toBe('Amélie');
  expect(settingsFor(voices, 'jo').voice?.name).toBe('Claude');
  expect(settingsFor(voices, 'pierre').voice?.name).toBe('Thomas');
  expect(settingsFor([], 'jo').voice).toBeNull();
  expect(new Set(speakers.map(p => settingsFor(voices.slice(0, 1), p.id).pitch)).size).toBe(10);
});
