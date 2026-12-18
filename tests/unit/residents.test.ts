import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import kit from '../../art/incoming/pnj-v2/manifest.json';
import { erablesResidents } from '../../src/content/erables-residents';
import { villageWorld } from '../../src/content/maps/erables-village';
import { Resident, residentFoot } from '../../src/domain/resident';
import { isFree } from '../../src/domain/collisions';

it('associe les dix habitants à leurs portraits et aux indices exacts du kit v2', () => {
  expect(kit.characters).toHaveLength(10);
  expect(kit.frameSize).toEqual([112, 104]);
  expect(kit.anchorPx).toEqual([56, 96]);
  expect(erablesResidents.map(r => r.id).sort()).toEqual(kit.characters.map(a => a.id).sort());
  for (const art of kit.characters) {
    for (const kind of ['sprite', 'portrait'] as const) {
      const png = readFileSync('public/assets/characters/pnj/' + art[kind]);
      expect(createHash('sha256').update(png).digest('hex')).toBe(kind === 'sprite' ? art.spriteSha256 : art.portraitSha256);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(kind === 'sprite' ? [112 * art.columns, 416] : [256, 256]);
    }
    const walk = ['flo', 'gisele'].includes(art.id) ? 7 : 8;
    for (const [row, direction] of (['south', 'east', 'north', 'west'] as const).entries()) {
      const frames = art.animations[direction];
      const first = row * (walk + 2);
      expect(frames.idle).toEqual([first, first + 1]);
      expect(frames.walk).toEqual(Array.from({ length: walk }, (_, i) => first + i + 2));
    }
  }
});

it('valide chaque circuit, les pauses et les empreintes dans le village actuel', () => {
  const far = { x: 0, y: 0 };
  for (const data of erablesResidents) {
    const npc = new Resident(data, villageWorld);
    expect(isFree(npc.position, villageWorld, residentFoot)).toBe(true);
    npc.advance(data.firstPause, far);
    expect(npc.walking).toBe(false);
    npc.advance(50, far);
    expect(npc.walking).toBe(true);
    for (let i = 0; i < 400; i++) {
      npc.advance(100, far);
      expect(isFree(npc.position, villageWorld, residentFoot)).toBe(true);
    }
  }
});

it('place Flo au verger et Za sur la place avec leurs propres portraits et animations', () => {
  for (const [id, role, start, frames] of [
    ['flo', 'Protectrice des animaux', [3160, 1518], 7],
    ['za', 'Exploratrice', [1760, 1232], 8],
  ] as const) {
    const npc = erablesResidents.find(r => r.id === id)!;
    expect(npc.role).toContain(role);
    expect(npc.stops[0]).toEqual(start);
    const art = kit.characters.find(c => c.id === npc.id)!;
    expect(art.portrait).toBe('portraits/' + id + '.png');
    expect(art.sprite).toBe('sprites/' + id + '.png');
    expect(art.walkFramesPerDirection).toBe(frames);
  }
});
