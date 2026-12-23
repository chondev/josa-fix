import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');
const read = (file) => readFileSync(new URL(`../dist/${file}`, import.meta.url), 'utf8');

test('ESM으로 불러올 수 있다', async () => {
  assert.equal((await import('josa-fix')).version, pkg.version);
});

test('CommonJS로 불러올 수 있다', () => {
  assert.equal(require('josa-fix').version, pkg.version);
});

for (const file of ['josa-fix.js', 'josa-fix.min.js']) {
  test(`${file}은 전역에 JosaFix만 추가한다`, () => {
    const page = vm.createContext({ Josa: 'existing' });
    vm.runInContext(read(file), page);
    assert.equal(page.JosaFix.version, pkg.version);
    assert.equal(page.JosaFix.fix('버튼(button)을/를 「학교」(으)로'), '버튼(button)을 「학교」로');
    assert.deepEqual(Object.keys(page).sort(), ['Josa', 'JosaFix']);
  });

  test(`${file}은 페이지 인코딩에 영향받지 않게 ASCII로만 이루어진다`, () => {
    assert.match(read(file), /^[\x00-\x7f]*$/);
  });
}

test('ESM과 CommonJS용 타입 파일이 있다', () => {
  for (const file of ['index.d.ts', 'index.d.cts']) {
    assert.match(read(file), /function fix\(text: string\): string/);
    assert.doesNotMatch(read(file), /^import|from '/m);
  }
});
