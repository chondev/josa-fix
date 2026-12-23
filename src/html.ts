import { type Edit, TextRun } from './run.js';

/** 앞뒤 글이 이어지는 태그. 숫자는 react-i18next의 <1> 표기다. */
const INLINE_TAG =
  /^(?:\d+|a|abbr|b|bdi|bdo|big|cite|code|data|del|dfn|em|font|i|ins|kbd|label|mark|q|s|samp|small|span|strike|strong|sub|sup|time|tt|u|var|wbr)$/i;

export function isInlineTag(name: string): boolean {
  return INLINE_TAG.test(name);
}

/** 주석의 시작이나 태그. 따옴표로 감싼 속성값에는 <, >가 들어갈 수 있다. */
const MARKUP = /<!--|<\/?(?:[a-z](?:"[^"]*"|'[^']*'|[^<>"'])*|[a-z][^<>]*|\d+\s*\/?)>/gi;

const ENTITIES: Record<string, string> = {
  quot: '"', apos: "'", amp: '&', lt: '<', gt: '>', nbsp: ' ',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
};

/** 이스케이프 문자를 푼다. 위치가 달라지지 않도록 남는 자리는 판별할 때 무시하는 문자로 채운다. */
function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (entity, dec, hex, name) => {
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    const char = name ? ENTITIES[name.toLowerCase()] : code <= 0x10ffff ? String.fromCodePoint(code) : undefined;
    return char ? char.padEnd(entity.length, '\u200b') : entity;
  });
}

/**
 * HTML일 수 있는 문자열을 읽어 이어지는 글을 run에 넣는다. 마지막 글은 비우지 않고 남긴다.
 * 태그의 속성값과 주석, script, style은 읽지 않고, code, pre, textarea는 읽기만 한다.
 */
export function readHtml(input: string, run: TextRun, edits: Edit[] = []): void {
  const markup = new RegExp(MARKUP);
  /** 닫는 표기가 더 없는 것으로 확인된 이름. 같은 검색을 되풀이하지 않는다. */
  const unclosed = new Set<string>();
  /** 바꾸지 않는 code나 pre의 이름과 중첩된 깊이 */
  let kept = '';
  let depth = 0;
  let last = 0;

  const read = (end: number, editable = depth === 0) => {
    if (end <= last) return;
    const base = last;
    run.add(
      decodeEntities(input.slice(base, end)),
      editable ? (found) => found.forEach(([from, to, josa]) => edits.push([base + from, base + to, josa])) : undefined,
    );
    last = end;
  };

  /** 닫는 표기의 위치. 없으면 -1 */
  const findClosing = (name: string, from: number): number => {
    if (unclosed.has(name)) return -1;
    const closing = name === '!--' ? /-->/g : new RegExp(`</${name}(?=[\\s/>])`, 'gi');
    closing.lastIndex = from;
    const index = closing.exec(input)?.index ?? -1;
    if (index < 0) unclosed.add(name);
    return index;
  };

  for (let match = markup.exec(input); match; match = markup.exec(input)) {
    const [tag] = match;
    const start = match.index;
    const end = markup.lastIndex;

    if (tag === '<!--') {
      const closing = findClosing('!--', end);
      if (closing < 0) continue; // 주석이 아닌 글자
      read(start);
      last = markup.lastIndex = closing + 3;
      continue;
    }

    read(start);
    last = end;
    const opening = tag[1] !== '/';
    const name = /[a-z\d][^\s/>]*/i.exec(tag)![0].toLowerCase();

    if (/^(?:script|style|textarea)$/.test(name)) {
      const closing = opening ? findClosing(name, end) : -1;
      if (name === 'textarea') run.flush();
      // 안에 있는 태그 모양의 글자는 태그가 아니므로 닫는 태그까지 건너뛴다.
      if (closing >= 0) last = markup.lastIndex = closing;
      continue;
    }
    if (depth > 0) {
      if (name === kept) depth += opening ? 1 : -1;
    } else if (opening && /^(?:code|pre)$/.test(name) && findClosing(name, end) >= 0) {
      // 닫는 태그가 없으면 HTML이 아니라 `<code>`를 설명하는 문장으로 본다.
      kept = name;
      depth = 1;
    }
    if (!isInlineTag(name)) run.flush();
  }
  read(input.length);
}
