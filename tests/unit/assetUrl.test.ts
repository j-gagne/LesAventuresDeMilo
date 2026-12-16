import { describe, expect, it } from 'vitest';
import { assetUrl } from '../../src/platform/assetUrl';

describe('chemins de ressources portables', () => {
  it.each([
    ['/', 'assets/manifest.json', '/assets/manifest.json'],
    ['./', 'assets/manifest.json', './assets/manifest.json'],
    ['/LesAventuresDeMilo/', 'assets/manifest.json', '/LesAventuresDeMilo/assets/manifest.json'],
    ['/autre-hebergeur/jeu', '/assets/manifest.json', '/autre-hebergeur/jeu/assets/manifest.json'],
    ['https://example.test/jeu/', 'assets/manifest.json', 'https://example.test/jeu/assets/manifest.json'],
  ])('respecte la base %s', (base, path, expected) => {
    expect(assetUrl(path, base)).toBe(expected);
  });

  it.each(['', '../docs/references/erables.png', 'assets/../secret', 'assets\\image.png', 'https://example.test/image.png', 'assets/file?token=secret', 'assets/file#fragment'])('rejette un chemin non local ou ambigu : %s', (path) => {
    expect(() => assetUrl(path, './')).toThrow();
  });
});
