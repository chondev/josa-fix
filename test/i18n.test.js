import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { FluentBundle, FluentResource } from '@fluent/bundle';
import * as intlify from '@intlify/core-base';
import i18next from 'i18next';
import { IntlMessageFormat } from 'intl-messageformat';
import Polyglot from 'node-polyglot';
import { fix, i18next as josaFix } from 'josa-fix';

const resources = {
  ko: {
    translation: {
      deleted: '{{name}}을(를) 삭제했습니다',
      raw: '{{- name}}은(는) 없습니다',
      bold: '<b>{{name}}</b>은(는) 없습니다',
      trans: '<1>{{name}}</1>이(가) 있습니다',
      nested: '$t(fruit)와(과) {{name}}',
      fruit: '사과',
      items_other: '{{count}}을(를) 선택',
      list: ['{{name}}은(는)', '{{name}}이(가)'],
      koOnly: '{{name}}은(는) 한국어',
    },
  },
  en: { translation: { deleted: 'Deleted {{name}}을(를)', enOnly: 'English {{name}}은(는)' } },
};

async function create(options) {
  const instance = i18next.createInstance();
  await instance.use(josaFix).init({ resources, postProcess: ['josa-fix'], showSupportNotice: false, ...options });
  return instance;
}

test('i18next: 한국어 문구의 조사를 바꾼다', async () => {
  const { t } = await create({ lng: 'ko' });
  assert.equal(t('deleted', { name: '사과' }), '사과를 삭제했습니다');
  assert.equal(t('deleted', { name: 'button' }), 'button을 삭제했습니다');
  assert.equal(t('raw', { name: '"학교"' }), '"학교"는 없습니다');
  assert.equal(t('bold', { name: '책' }), '<b>책</b>은 없습니다');
  assert.equal(t('trans', { name: '사과' }), '<1>사과</1>가 있습니다');
  assert.equal(t('nested', { name: '배' }), '사과와 배');
  assert.equal(t('items', { count: 3 }), '3을 선택');
  assert.deepEqual(t('list', { name: '책', returnObjects: true }), ['책은', '책이']);
});

test('i18next: HTML 이스케이프된 값 뒤의 조사를 바꾼다', async () => {
  const { t } = await create({ lng: 'ko' });
  assert.equal(t('deleted', { name: '"사과"' }), '&quot;사과&quot;를 삭제했습니다');
  assert.equal(t('deleted', { name: "'책'" }), '&#39;책&#39;을 삭제했습니다');
  assert.equal(t('deleted', { name: '<사과>' }), '&lt;사과&gt;를 삭제했습니다');
});

test('i18next: 값이 비었거나 채워지지 않으면 표기를 그대로 둔다', async () => {
  const { t } = await create({ lng: 'ko' });
  assert.equal(t('deleted', { name: '' }), '을(를) 삭제했습니다');
  assert.equal(t('deleted', { skipInterpolation: true }), '{{name}}을(를) 삭제했습니다');
});

for (const postProcessPassResolved of [false, true]) {
  test(`i18next: 문구가 실제로 나온 언어로 판단한다 (postProcessPassResolved: ${postProcessPassResolved})`, async () => {
    const name = '사과';
    const en = await create({ lng: 'en', fallbackLng: 'ko', postProcessPassResolved });
    assert.equal(en.t('deleted', { name }), 'Deleted 사과을(를)');
    assert.equal(en.t('koOnly', { name }), '사과는 한국어');
    assert.equal(en.t('deleted', { name, lng: 'ko' }), '사과를 삭제했습니다');
    assert.equal(en.getFixedT('ko')('deleted', { name }), '사과를 삭제했습니다');

    const ko = await create({ lng: 'ko-KR', fallbackLng: 'en', postProcessPassResolved });
    assert.equal(ko.t('deleted', { name }), '사과를 삭제했습니다');
    assert.equal(ko.t('enOnly', { name }), 'English 사과은(는)');
    assert.equal(ko.t('none', { name, defaultValue: '{{name}}은(는) 기본값' }), '사과는 기본값');

    for (const empty of ['', null]) {
      const missing = await create({
        lng: 'ko', fallbackLng: 'en', postProcessPassResolved, returnEmptyString: false,
        resources: { en: { translation: { empty } } },
      });
      assert.equal(missing.t('empty', { name, defaultValue: '{{name}}은(는) 기본값' }), '사과는 기본값');
    }

    await ko.changeLanguage('en');
    assert.equal(ko.t('deleted', { name }), 'Deleted 사과을(를)');
    assert.equal(ko.t('none', { name, defaultValue: '{{name}}은(는)' }), '사과은(는)');
  });
}

test('i18next: <script>로 함께 넣어도 동작한다', () => {
  const page = vm.createContext({ console });
  vm.runInContext(readFileSync(new URL('../node_modules/i18next/i18next.min.js', import.meta.url), 'utf8'), page);
  vm.runInContext(readFileSync(new URL('../dist/josa-fix.min.js', import.meta.url), 'utf8'), page);
  page.resources = resources;
  const result = vm.runInContext(
    `i18next.use(JosaFix.i18next).init({
      lng: 'ko', resources, postProcess: ['josa-fix'], initAsync: false, showSupportNotice: false,
    });
    i18next.t('deleted', { name: '사과' });`,
    page,
  );
  assert.equal(result, '사과를 삭제했습니다');
});

// 다른 라이브러리는 결과 문자열에 fix를 적용한다.
const CASES = [['사과', '사과를 삭제했습니다'], ['책', '책을 삭제했습니다'], ['HTML', 'HTML을 삭제했습니다'], ['"학교"', '"학교"를 삭제했습니다']];

test('FormatJS (react-intl)', () => {
  const message = new IntlMessageFormat('{name}을(를) 삭제했습니다', 'ko');
  for (const [name, expected] of CASES) assert.equal(fix(message.format({ name })), expected);
  const count = new IntlMessageFormat('{count, number}을(를) 선택', 'ko');
  assert.equal(fix(count.format({ count: 10000 })), '10,000을 선택');
});

test('vue-i18n', () => {
  const context = intlify.createCoreContext({
    locale: 'ko',
    messages: { ko: { deleted: '{name}을(를) 삭제했습니다' } },
    messageCompiler: intlify.compile,
  });
  for (const [name, expected] of CASES) {
    assert.equal(fix(intlify.translate(context, 'deleted', { name })), expected);
  }
});

test('Fluent: 값 앞뒤의 방향 제어 문자를 건너뛴다', () => {
  const bundle = new FluentBundle('ko');
  bundle.addResource(new FluentResource('deleted = { $name }을(를) 삭제했습니다'));
  const { value } = bundle.getMessage('deleted');
  for (const [name, expected] of CASES) {
    const result = bundle.formatPattern(value, { name });
    assert.match(result, /\u2068.*\u2069/);
    assert.equal(fix(result).replace(/[\u2068\u2069]/g, ''), expected);
  }
});

test('Polyglot', () => {
  const polyglot = new Polyglot({ locale: 'ko', phrases: { deleted: '%{name}을(를) 삭제했습니다' } });
  for (const [name, expected] of CASES) assert.equal(fix(polyglot.t('deleted', { name })), expected);
});
