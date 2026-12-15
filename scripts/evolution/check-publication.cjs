// Run from the monorepo with both publication checkouts next to it.
const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');
const root = resolve(__dirname, '../..');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim();
for (const name of ['Menu-Flow-backend', 'Menu-Flow-frontend']) {
  const target = resolve(root, '..', name);
  if (git(root, 'status', '--porcelain', '--', name) || git(target, 'status', '--porcelain')) {
    throw new Error('Há alterações locais em ' + name);
  }
  const expected = git(root, 'rev-parse', 'HEAD:' + name);
  const received = git(target, 'rev-parse', 'HEAD^{tree}');
  if (expected !== received)
    throw new Error(name + ' diverge do monorepo. Esperado ' + expected + ', encontrado ' + received);
  console.log(name, git(target, 'rev-parse', 'HEAD'), 'tree', received);
}
