import type { Ending } from './josa.js';

// 철자 규칙으로 맞히지 못하는 단어. 외래어 표기 관행을 따른다.
// 앞에 다른 말이 붙어도 끝소리가 같은 말(prototype, checkout)은 SUFFIX에 둔다.
const CLOSED_SUFFIX = /(?:type|book|group|tweet|foot|template|bag|[a-z]talk)$/;
const OPEN_SUFFIX = /(?:hub|check|theme|scout|watt|recipe)$/;
const CLOSED_WORDS = words(
  'app web top map tab lab big good private chocolate technique circuit biscuit ' +
    'sleep sweep line ' +
    'zip git mac pop jpeg mpeg opec toeic soap hadoop ipod airpod homepod',
);
const OPEN_WORDS = words(
  'bit hit kit edit exit jet sub rib knob ip vip iot me acme anime ballet buffet bouquet debut faq iraq smalltalk',
);

function words(list: string): Set<string> {
  return new Set(list.split(' '));
}

/** 알파벳 이름의 끝소리: 엘, 알 / 엠, 엔 / 나머지 */
function letterEnding(letter: string): Ending {
  if (/[lr]/i.test(letter)) return 'rieul';
  return /[mn]/i.test(letter) ? 'consonant' : 'vowel';
}

function isSpelledOut(word: string): boolean {
  if (!/[aeiouy]/i.test(word)) return true; // HTML, css
  if (word !== word.toUpperCase()) return false;
  // API, URL은 글자로, NAVER, BUTTON은 단어로 읽는다. ASMR처럼 자음+R로 끝나면 글자로 읽는다.
  return word.length <= 3 || /[^AEIOUY]R$/.test(word);
}

function wordEnding(word: string): Ending {
  // qu의 u는 모음으로 세지 않고, 겹친 자음은 하나로 본다.
  const w = word.replace(/qu(?=[aeiou])/g, 'q').replace(/([^aeiou])\1$/, '$1');

  if (/(?:l|[^aeiou]le|[aeiou]le)$/.test(w)) return 'rieul';
  if (/(?:[mn]|[mn]e|ng|mb)$/.test(w)) return 'consonant';
  // 짧은 모음 뒤의 p, t, k, c, b, q는 받침이 된다: shop, chat, click, music, job, NASDAQ
  if (/(?:^|[^aeiou])[aeiouy](?:[ptkcbq]|ck)$/.test(w)) return 'consonant';
  if (/(?:out|ook)$/.test(w)) return 'consonant';
  return 'vowel';
}

/** 한국어 문장에 섞인 영어 단어를 한국어로 읽었을 때의 끝소리 */
export function englishEnding(word: string): Ending {
  const lower = word.toLowerCase();
  if (CLOSED_WORDS.has(lower)) return 'consonant';
  if (OPEN_WORDS.has(lower)) return 'vowel';
  if (CLOSED_SUFFIX.test(lower)) return 'consonant';
  if (OPEN_SUFFIX.test(lower)) return 'vowel';

  // MySQL, iOS처럼 섞어 쓴 말은 마지막 부분만 본다.
  const part = /[A-Z]{2,}$|[A-Z]?[a-z]+$/.exec(word)?.[0] ?? word;
  if (part !== word) return englishEnding(part);

  return isSpelledOut(word) ? letterEnding(word.slice(-1)) : wordEnding(lower);
}
