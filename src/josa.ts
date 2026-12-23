/** 앞 단어의 끝소리: 받침 없음, ㄹ 받침, 그 밖의 받침 */
export type Ending = 'vowel' | 'rieul' | 'consonant';

interface Pair {
  /** 받침 있는 말 뒤 */
  closed: string;
  /** 받침 없는 말 뒤 */
  open: string;
  /** ㄹ 받침을 받침 없는 말처럼 다룬다 (서울로) */
  rieulOpen?: boolean;
  /**
   * `이/가`처럼 빗금으로 쓴 표기 바로 뒤에 붙을 수 있는 한글(정규식).
   * `길이/가로`, `사과/와인`을 조사로 잘못 읽지 않도록 여기 없는 한글이 이어지면 바꾸지 않는다.
   */
  after?: string;
  /** `는`, `를`로 시작하는 단어는 없으므로 `은/는`, `을/를` 뒤에는 어떤 말이 이어져도 된다. */
  distinct?: boolean;
}

const END = '(?![가-힣])';
const PARTICLE = `(?:의|는|도|만|요)${END}`;

const PAIRS: Pair[] = [
  { closed: '은', open: '는', distinct: true, after: `(?:요|커녕)${END}` },
  { closed: '이', open: '가' },
  { closed: '을', open: '를', distinct: true },
  { closed: '과', open: '와', after: PARTICLE },
  { closed: '으로', open: '로', rieulOpen: true, after: `(?:서|써|부터)?(?:까지)?${PARTICLE}|(?:서|써|부터|까지)${END}` },
  { closed: '으로서', open: '로서', rieulOpen: true, after: PARTICLE },
  { closed: '으로써', open: '로써', rieulOpen: true, after: PARTICLE },
  { closed: '으로부터', open: '로부터', rieulOpen: true, after: PARTICLE },
  { closed: '아', open: '야' },
  { closed: '이나', open: '나', after: `마${END}` },
  { closed: '이랑', open: '랑', after: `은${END}|${PARTICLE}` },
  { closed: '이란', open: '란' },
  { closed: '이라', open: '라', after: '[고는도면서니며야기던든지]|거나' },
  { closed: '이에요', open: '예요' },
  { closed: '이었', open: '였', after: '[가-힣]' },
  { closed: '이어', open: '여', after: '[서야도요]' },
];

const notations = new Map<string, Pair>();
const patterns: [notation: string, pattern: string, lookahead: string][] = [];

function add(notation: string, pair: Pair, lookahead = ''): void {
  notations.set(notation, pair);
  patterns.push([notation, notation.replace(/[()/]/g, '\\$&'), lookahead]);
}

for (const pair of PAIRS) {
  const { closed, open, after } = pair;
  const strict = after ? `(?=${after}|[^가-힣]|$)` : END;

  add(`${closed}(${open})`, pair);
  // `작가(이)라고`의 `가(이)`나 `평야(아)야`의 `야(아)`는 단어의 일부다.
  add(`${open}(${closed})`, pair, closed === '이' ? END : `(?!${open})`);
  add(`${closed}/${open}`, pair, pair.distinct ? '' : strict);
  // `테헤란/이란`, `분야/아`와 구별할 수 없는 순서는 지원하지 않는다.
  if (!/^(?:이[나랑란라어]?|아)$/.test(closed)) add(`${open}/${closed}`, pair, strict);

  if (closed.slice(1) === open) {
    // (으)로, (이)나
    add(`(${closed[0]})${open}`, pair);
  } else if (closed.length === 1) {
    // (은)는
    add(`(${closed})${open}`, pair);
  } else {
    // (이)에요, (이)었, (이)어
    add(`(이)${closed.slice(1)}`, pair, closed === '이어' ? strict : '');
  }
}

patterns.sort((a, b) => b[0].length - a[0].length);

/** 문장 속 조사 표기를 찾는 정규식 */
export const NOTATION = patterns.map(([, pattern, lookahead]) => pattern + lookahead).join('|');

/** 조사만 따로 받은 문자열의 표기. 앞뒤 단어와 헷갈릴 일이 없으므로 뒤에 오는 글자를 따지지 않는다. */
export const LEADING_NOTATION = new RegExp(`^(?:${patterns.map(([, pattern]) => pattern).join('|')})`);

export function choose(notation: string, ending: Ending): string {
  const pair = notations.get(notation)!;
  const open = ending === 'vowel' || (ending === 'rieul' && pair.rieulOpen);
  return open ? pair.open : pair.closed;
}
