import { applyTo } from './dom.js';
import { addWord, findEnding } from './ending.js';
import { readHtml } from './html.js';
import { isKorean } from './i18next.js';
import { choose, LEADING_NOTATION } from './josa.js';
import { applyEdits, type Edit, TextRun } from './run.js';

declare const __VERSION__: string;

/** 라이브러리 버전. 빌드할 때 package.json의 값으로 채워진다. */
export const version: string = __VERSION__;

/**
 * 문장 속 `은(는)`, `을/를`, `(으)로` 같은 표기를 앞 단어에 맞는 조사로 바꾼다.
 * 앞 단어를 판별할 수 없으면 원래 표기를 그대로 둔다.
 * HTML 문자열이면 태그의 속성값과 주석, `code`, `pre`, `script`, `style`, `textarea` 안은 바꾸지 않는다.
 *
 * @example fix('홍길동은(는) 사과을/를 샀습니다') // 홍길동은 사과를 샀습니다
 */
export function fix(text: string): string {
  const input = text == null ? '' : String(text);
  const edits: Edit[] = [];
  const run = new TextRun();
  readHtml(input, run, edits);
  run.flush();
  return applyEdits(input, edits);
}

/**
 * 지정한 영역의 화면 문구에서 조사 표기를 바꾼다. 텍스트만 바꾸므로 요소와 이벤트는 그대로 유지된다.
 * `code`, `pre`, 입력란, `data-josa-ignore`를 붙인 요소는 바꾸지 않는다.
 *
 * @param root 변환할 요소. 없으면(null) 아무 일도 하지 않는다.
 * @param options.ignore 추가로 제외할 요소의 CSS 선택자
 * @example apply(document.querySelector('#message'))
 */
export function apply(root: { readonly nodeType: number } | null | undefined, options?: { ignore?: string }): void {
  if (root) applyTo(root as Node, options?.ignore);
}

/**
 * 단어 뒤에 알맞은 조사를 붙인다. 단어를 판별할 수 없으면 조사 표기를 그대로 붙인다.
 *
 * @param josa `을/를`, `은(는)`, `(으)로` 같은 조사 표기
 * @throws {TypeError} 지원하지 않는 조사 표기일 때
 * @example attach('button', '을/를') // button을
 */
export function attach(word: string | number, josa: string): string {
  const input = word == null ? '' : String(word);
  const notation = LEADING_NOTATION.exec(josa)?.[0];
  if (!notation) throw new TypeError(`josa-fix: 지원하지 않는 조사 표기입니다: ${josa}`);

  const run = new TextRun();
  readHtml(input, run);
  const ending = findEnding(run.text);
  return input + (ending ? choose(notation, ending) : notation) + josa.slice(notation.length);
}

/**
 * 잘못 판별되는 단어의 발음을 한글로 등록한다. 대소문자는 구분하지 않는다.
 *
 * @throws {TypeError} 발음이 한글로 끝나지 않을 때
 * @example addWords({ LaTeX: '레이텍' }) // LaTeX를 → LaTeX을
 */
export function addWords(words: Record<string, string>): void {
  for (const [word, reading] of Object.entries(words)) addWord(word, reading);
}

/**
 * i18next 후처리 플러그인. 값이 채워진 한국어 문구의 조사를 바꾸고, 다른 언어의 문구는 그대로 둔다.
 *
 * @example i18next.use(JosaFix.i18next).init({ postProcess: ['josa-fix'] })
 */
export const i18next: {
  type: 'postProcessor';
  name: 'josa-fix';
  process(value: string, key: string | string[], options: any, translator: any): string;
} = {
  type: 'postProcessor',
  name: 'josa-fix',
  process(value, key, options, translator) {
    return typeof value === 'string' && isKorean(key, options, translator) ? fix(value) : value;
  },
};
