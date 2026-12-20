import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createContentRepository, createContentService, parseSchoolProgram } from '@j-gagne/milo-learning-engine';

const root = fileURLToPath(new URL('../public/assets/', import.meta.url));
const manifest = JSON.parse(await readFile(resolve(root, 'manifest.json'), 'utf8'));
assert.equal(manifest.schemaVersion, 1, 'Version du manifeste non prise en charge');
assert.ok(Array.isArray(manifest.assets), 'assets doit être un tableau');
const identifiers = new Set();
const paths = new Set();

for (const asset of manifest.assets) {
  for (const field of ['id', 'path', 'author', 'license', 'source']) {
    assert.equal(typeof asset[field], 'string', `Champ requis : ${field}`);
    assert.ok(asset[field].trim().length > 0, `Champ vide : ${field}`);
  }
  assert.match(asset.id, /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/u, 'Identifiant stable attendu');
  assert.ok(!identifiers.has(asset.id), `Identifiant dupliqué : ${asset.id}`);
  assert.ok(!paths.has(asset.path), `Chemin dupliqué : ${asset.path}`);
  assert.ok(!/[\\?#:]/u.test(asset.path), 'Chemin local attendu');
  const localPath = relative(root, resolve(root, asset.path));
  assert.ok(localPath && !localPath.startsWith(`..${sep}`) && localPath !== '..', 'Ressource hors assets');
  assert.ok((await stat(resolve(root, asset.path))).isFile(), `Fichier absent : ${asset.path}`);
  identifiers.add(asset.id);
  paths.add(localPath.split(sep).join('/'));
}

const entries = await readdir(root, { recursive: true, withFileTypes: true });
for (const entry of entries) {
  if (!entry.isFile()) continue;
  const path = relative(root, resolve(entry.parentPath, entry.name)).split(sep).join('/');
  assert.ok(path === 'manifest.json' || paths.has(path), `Provenance non documentée : ${path}`);
}

const school = JSON.parse(await readFile(new URL('../src/content/school.json', import.meta.url), 'utf8'));
const service = createContentService(createContentRepository(parseSchoolProgram(school)));
assert.equal(school.programId, 'milo-school-program');
assert.deepEqual(service.validate().filter(issue => issue.severity === 'error'), []);
console.log(`Manifeste valide · ${manifest.assets.length} ressources · programme ${school.contentRevision} · semaine ${service.activeWeek}`);
