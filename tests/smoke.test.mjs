import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('arquivos essenciais e licença MIT completa', () => {
  for (const p of ['index.html','src/main.js','src/style.css','vite.config.js','assets/grafico.svg','docs/publishing-flow.gif','public/assets/ara-421-logo.png','.github/workflows/ci.yml','CHANGELOG.md'])
    assert.ok(existsSync(new URL(`../${p}`, import.meta.url)), p);
  assert.equal(statSync(new URL('../LICENSE', import.meta.url)).size, 1064);
  assert.match(read('LICENSE'), /Copyright \(c\) 2026 allyxzs/);
});

test('package, porta 4210 e sintaxe do main.js', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts.test, 'node --test tests/smoke.test.mjs');
  assert.ok(pkg.dependencies.jszip);
  assert.match(read('vite.config.js'), /port: 4210/);
  execFileSync(process.execPath, ['--check', new URL('../src/main.js', import.meta.url).pathname]);
});

test('README: GIF no topo e rede/PAT documentados', () => {
  const readme = read('README.md');
  assert.ok(readme.indexOf('docs/publishing-flow.gif') < readme.indexOf('## Recursos'));
  assert.match(readme, /127\.0\.0\.1:4210/);
  assert.match(readme, /api\.github\.com/);
  assert.match(readme, /localStorage/);
});

test('publicador: limites, proteções do ZIP e API Git Database', () => {
  const src = read('src/main.js');
  for (const s of ['https://api.github.com','MAX_ZIP_BYTES','MAX_FILES = 500','isPotentialSecretPath','safePath','/git/blobs','/git/trees','/git/commits','Bearer'])
    assert.ok(src.includes(s), s);
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(src), 'token não é persistido');
  assert.match(read('index.html'), /id="app"/);
  assert.match(read('assets/grafico.svg'), /<\/svg>\s*$/);
  assert.match(read('.gitattributes'), /linguist-language=JavaScript/);
});
