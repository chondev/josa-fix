import { englishEnding } from './english.js';
import type { Ending } from './josa.js';

/** 앞 단어를 찾을 때 살펴보는 최대 길이. 긴 문서에서도 처리 시간이 늘지 않게 한다. */
export const MAX_LOOKBEHIND = 1000;

/** 앞 단어가 이어지는 태그. 숫자는 react-i18next의 <1> 표기다. */
const INLINE_TAG =
  /^(?:\d+|a|abbr|b|bdi|bdo|big|cite|code|data|del|dfn|em|font|i|ins|kbd|label|mark|q|s|samp|small|span|strike|strong|sub|sup|time|tt|u|var|wbr)$/i;

const ENTITIES: Record<string, string> = {
  quot: '"', apos: "'", amp: '&', lt: '<', gt: '>', nbsp: ' ',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
};

const customWords = new Map<string, Ending>();

export function isInlineTag(name: string): boolean {
  return INLINE_TAG.test(name);
}

/** 판별에 방해되는 문자를 정리한다. */
function normalize(text: string): string {
  return text
    // 전각 영문·숫자·기호
    .replace(/[\uff01-\uff5e]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    // 보이지 않는 문자. 번역 라이브러리가 값 앞뒤에 넣는 방향 제어 문자를 포함한다.
    .replace(/[\u200b-\u200f\u2060-\u2069\ufeff]/g, '');
}

/** HTML 문자열에서 화면에 보이는 글자만 남긴다. 문단이 나뉘는 태그는 줄바꿈으로 바꿔 앞 문단의 단어와 이어지지 않게 한다. */
function toPlainText(text: string): string {
  const plain = text
    .replace(/<\/?(?:[a-z]|\d+\/?>)[^<>]*>?/gi, (tag) => {
      if (!tag.endsWith('>')) return tag;
      return isInlineTag(/[a-z\d-]+/i.exec(tag)![0]) ? '' : '\n';
    })
    .replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (entity, dec, hex, name) => {
      if (name) return ENTITIES[name.toLowerCase()] ?? entity;
      const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
      return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    });
  return normalize(plain);
}

function customEnding(text: string): Ending | undefined {
  const lower = text.toLowerCase();
  let found = '';
  for (const word of customWords.keys()) {
    if (word.length <= found.length || !lower.endsWith(word)) continue;
    const before = lower.charAt(lower.length - word.length - 1);
    // 다른 단어의 일부면 제외한다.
    if (/^[a-z\d]/.test(word) && /[a-z\d]/.test(before)) continue;
    found = word;
  }
  return customWords.get(found);
}

function hangulEnding(text: string): Ending | null {
  const code = text.charCodeAt(text.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const final = (code - 0xac00) % 28;
    return final === 0 ? 'vowel' : final === 8 ? 'rieul' : 'consonant';
  }
  // 자모가 풀린 한글 (macOS 파일 이름)
  if (code >= 0x1161 && code <= 0x1175) return 'vowel';
  if (code >= 0x11a8 && code <= 0x11c2) return code === 0x11af ? 'rieul' : 'consonant';
  // 낱자 이름: ㄱ(기역), ㄹ(리을), ㅏ(아). ㅋㅋ처럼 이어지면 판별하지 않는다.
  if (/(?:^|[^ㄱ-ㅣ])[ㄱ-ㅣ]$/.test(text)) {
    return code === 0x3139 ? 'rieul' : code <= 0x314e ? 'consonant' : 'vowel';
  }
  return null;
}

function numberEnding(text: string): Ending | null {
  const number = /(?:\d[\d,]*\.)?\d[\d,]*$/.exec(text)![0].replace(/,/g, '');
  const last = Number(number.slice(-1));
  if (last !== 0) {
    // 일, 이, 삼, 사, 오, 육, 칠, 팔, 구
    if (last === 1 || last === 7 || last === 8) return 'rieul';
    return last === 3 || last === 6 ? 'consonant' : 'vowel';
  }
  const zeros = /^[1-9]\d*?(0+)$/.exec(number)?.[1]?.length ?? 1;
  // 십, 백, 천, 만, 억 / 조 / 경 / 해
  if (zeros < 12) return 'consonant';
  if (zeros < 16) return 'vowel';
  if (zeros < 20) return 'consonant';
  return zeros < 24 ? 'vowel' : null;
}

function wordEnding(text: string): Ending | null {
  const last = text.slice(-1);
  if (/\d/.test(last)) return numberEnding(text);

  // 값이 채워지지 않은 자리표시자: %s, %1$s
  if (/%(?:\d+\$)?[sdif@]$/.test(text)) return null;

  const unit = /\d ?(?:([kmμµ]?g)|[kcmnμµ]?m|m?[lL]|[KMGTP]B)$/.exec(text);
  if (unit) return unit[1] ? 'consonant' : 'vowel'; // 그램 / 미터, 리터, 바이트

  const latin = /[a-z\u00c0-\u024f\u0300-\u036f]+$/i.exec(text)?.[0];
  if (latin) {
    const ascii = latin.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return /^[a-z]+$/i.test(ascii) ? englishEnding(ascii) : null;
  }

  if (/[%‰℃℉°$+&]/.test(last)) return 'vowel'; // 퍼센트, 도, 달러, 플러스, 앤드
  if (/[#₩]/.test(last)) return 'consonant'; // 샵, 원
  return hangulEnding(text);
}

/** 닫는 괄호와 짝이 맞는 여는 괄호의 위치 */
function openingParen(text: string): number {
  let depth = 0;
  for (let i = text.length - 1; i >= 0; i--) {
    if (text[i] === ')') depth++;
    else if (text[i] === '(' && --depth === 0) return i;
  }
  return -1;
}

/** 곧은 따옴표가 닫는 따옴표인지 본다. 영어 줄임표(it's)는 세지 않는다. */
function isClosingQuote(text: string): boolean {
  const quote = text.slice(-1);
  const line = text.slice(text.lastIndexOf('\n') + 1, -1).replace(/([a-z])'(?=[a-z])/gi, '$1');
  return line.split(quote).length % 2 === 0;
}

function plainEnding(text: string): Ending | null {
  for (let rest = text; rest; rest = rest.slice(0, -1)) {
    const custom = customEnding(rest);
    if (custom) return custom;

    const last = rest.slice(-1);
    if (last === ')') {
      const open = openingParen(rest);
      if (open >= 0) {
        const inside = plainEnding(rest.slice(open + 1, -1));
        const before = rest.slice(0, open);
        const outside = plainEnding(before.trimEnd());
        if (!outside) return inside;
        // 사과(apple)는 → 괄호 앞의 말에 맞춘다.
        if (before === before.trimEnd()) return outside;
        // 사과 (apple), 1. (사과) → 어느 쪽에 붙은 조사인지 알 수 없으면 바꾸지 않는다.
        return !inside || inside === outside ? outside : null;
      }
    } else if (/["'`]/.test(last)) {
      if (!isClosingQuote(rest)) return null;
    } else if (!/[\]>’”」』》〉】.!?…*_~™®©]/.test(last)) {
      return wordEnding(rest);
    }
  }
  return null;
}

/** `end` 바로 앞 단어의 끝소리. 판별할 수 없으면 null */
export function findEnding(text: string, end = text.length): Ending | null {
  return plainEnding(toPlainText(text.slice(Math.max(0, end - MAX_LOOKBEHIND), end)));
}

/** 화면에서 읽은 글자의 끝소리. 태그나 이스케이프 표기로 보이는 글자도 그대로 읽는다. */
export function findDisplayedEnding(text: string): Ending | null {
  return plainEnding(normalize(text));
}

export function addWord(word: string, reading: string): void {
  const key = toPlainText(word).trim().toLowerCase();
  const ending = hangulEnding(reading.trim());
  if (!key || !ending) {
    throw new TypeError(`josa-fix: 단어와 한글 발음이 필요합니다: ${word} → ${reading}`);
  }
  customWords.set(key, ending);
}
