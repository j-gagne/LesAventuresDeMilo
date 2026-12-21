import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const sha = '17b5bf74f3ec8d61d84edd3de0fc9bd5da0ea2c9';
const repository = resolve(process.argv[2] ?? '../MiloLearningEngine');
const target = resolve('node_modules/@j-gagne/milo-learning-engine');
const git = (...args) => execFileSync('git', ['-C', repository, ...args]);
assert.equal(git('rev-parse', sha + '^{commit}').toString().trim(), sha);
const archive = git('archive', '--format=tar', sha, 'package.json', 'dist');
mkdirSync(target, { recursive: true });
execFileSync('tar', ['-xf', '-', '-C', target], { input: archive });
const pkg = JSON.parse(readFileSync(resolve(target, 'package.json'), 'utf8'));
assert.equal(pkg.name, '@j-gagne/milo-learning-engine');
assert.equal(pkg.version, '0.3.0');
console.log(pkg.name, pkg.version, sha);
