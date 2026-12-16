import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const references = resolve(root, 'docs/references');
const referenceHashes = new Set(await Promise.all((await readdir(references)).map(async (name) => {
  return createHash('sha256').update(await readFile(resolve(references, name))).digest('hex');
})));

for (const directory of ['dist', 'dist-subpath']) {
  const output = resolve(root, directory);
  const entries = await readdir(output, { recursive: true, withFileTypes: true });
  let count = 0;
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const filename = resolve(entry.parentPath, entry.name);
    const path = relative(output, filename).split(sep).join('/');
    assert.ok(path === 'index.html' || path.startsWith('assets/'), `Fichier inattendu dans le build : ${path}`);
    assert.ok(!/(^|\/)(\.env[^/]*|private|saves|references)(\/|$)|\.(map|pem|key)$/u.test(path), `Fichier privé ou source : ${path}`);
    const contents = await readFile(filename);
    assert.ok(!referenceHashes.has(createHash('sha256').update(contents).digest('hex')), `Référence artistique copiée : ${path}`);
    count++;
  }
  const html = await readFile(resolve(output, 'index.html'), 'utf8');
  assert.ok(!html.includes('/src/'), 'Le HTML doit charger le code construit');
  console.log(`${directory} : ${count} fichiers contrôlés, aucune référence artistique ni fichier privé détecté.`);
}
