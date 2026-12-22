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

const subpath = process.argv.includes('--pages-subpath');
const pages = subpath || process.argv.includes('--pages');
for (const directory of pages ? [subpath ? 'dist-subpath' : 'dist'] : ['dist', 'dist-subpath']) {
  const output = resolve(root, directory);
  const entries = await readdir(output, { recursive: true, withFileTypes: true });
  const html = await readFile(resolve(output, 'index.html'), 'utf8');
  const allowed = new Set(['index.html', 'manifest.webmanifest', 'assets/manifest.json']);
  if (pages) {
    const manifest = JSON.parse(await readFile(resolve(output, 'assets/manifest.json'), 'utf8'));
    for (const { path } of manifest.assets) {
      assert.ok(path.endsWith('.png'));
      allowed.add('assets/' + path);
    }
    const bundles = [...html.matchAll(/(?:src|href)="\/LesAventuresDeMilo\/(assets\/index-[\w-]+\.(?:js|css))"/gu)];
    for (const extension of ['.js', '.css']) {
      assert.ok(bundles.some(([, path]) => path.endsWith(extension)), 'Base Pages incorrecte pour ' + extension);
    }
    for (const [, path] of bundles) allowed.add(path);
    // BootScene importe ces SVG avec ?no-inline. Vite choisit le suffixe
    // selon les octets du fichier, y compris les fins de ligne du checkout.
    const svgPaths = new Set();
    for (const [, bundle] of bundles) {
      if (!bundle.endsWith('.js')) continue;
      const js = await readFile(resolve(output, bundle), 'utf8');
      for (const [, path] of js.matchAll(/["'`]\/LesAventuresDeMilo\/(assets\/[\w-]+\.svg)["'`]/gu)) {
        svgPaths.add(path);
      }
    }
    for (const name of ['prints', 'symbol']) {
      const paths = [...svgPaths].filter(path => path.startsWith(`assets/${name}-`));
      assert.equal(paths.length, 1, `Un seul SVG attendu dans le JavaScript Pages : ${name}`);
      const [path] = paths;
      assert.deepEqual(await readFile(resolve(output, path)), await readFile(resolve(root, 'src/ui', name + '.svg')));
      allowed.add(path);
    }
  }
  let count = 0;
  for (const entry of entries) {
    assert.ok(!entry.isSymbolicLink(), 'Lien symbolique interdit dans le build');
    if (!entry.isFile()) continue;
    const filename = resolve(entry.parentPath, entry.name);
    const path = relative(output, filename).split(sep).join('/');
    assert.ok(path === 'index.html' || path === 'manifest.webmanifest' || path.startsWith('assets/'), `Fichier inattendu dans le build : ${path}`);
    assert.ok(!/(^|\/)(\.env[^/]*|private|saves|references)(\/|$)|\.(map|pem|key)$/u.test(path), `Fichier privé ou source : ${path}`);
    if (pages) assert.ok(allowed.delete(path), 'Fichier hors liste Pages ' + path);
    const contents = await readFile(filename);
    assert.ok(!referenceHashes.has(createHash('sha256').update(contents).digest('hex')), `Référence artistique copiée : ${path}`);
    count++;
  }
  if (pages) assert.equal(allowed.size, 0, 'Fichiers Pages manquants');
  assert.ok(!html.includes('/src/'), 'Le HTML doit charger le code construit');
  console.log(`${directory} : ${count} fichiers contrôlés, aucune référence artistique ni fichier privé détecté.`);
}
