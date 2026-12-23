import assert from 'node:assert/strict';
import test from 'node:test';
import { addWords, attach, fix } from 'josa-fix';

// 조사: [받침 있음(책), 받침 없음(사과), ㄹ 받침(서울)], 표기, 뒤에 이어지는 말
const JOSA = [
  [['은', '는', '은'], ['은(는)', '는(은)', '은/는', '는/은', '(은)는'], ''],
  [['이', '가', '이'], ['이(가)', '가(이)', '이/가', '(이)가'], ''],
  [['을', '를', '을'], ['을(를)', '를(을)', '을/를', '를/을', '(을)를'], ''],
  [['과', '와', '과'], ['과(와)', '와(과)', '과/와', '와/과', '(과)와'], ''],
  [['으로', '로', '로'], ['으로(로)', '로(으로)', '으로/로', '로/으로', '(으)로'], ''],
  [['아', '야', '아'], ['아(야)', '야(아)', '아/야', '(아)야'], ''],
  [['이나', '나', '이나'], ['이나(나)', '나(이나)', '이나/나', '(이)나'], ''],
  [['이랑', '랑', '이랑'], ['이랑(랑)', '랑(이랑)', '이랑/랑', '(이)랑'], ''],
  [['이란', '란', '이란'], ['이란(란)', '란(이란)', '이란/란', '(이)란'], ''],
  [['이라', '라', '이라'], ['이라(라)', '라(이라)', '이라/라', '(이)라'], '고'],
  [['이에요', '예요', '이에요'], ['이에요(예요)', '예요(이에요)', '이에요/예요', '예요/이에요', '(이)에요'], ''],
  [['이었', '였', '이었'], ['이었(였)', '였(이었)', '이었/였', '였/이었', '(이)었'], '습니다'],
  [['이어', '여', '이어'], ['이어(여)', '여(이어)', '이어/여', '(이)어'], '서'],
  [['으로서', '로서', '로서'], ['으로서(로서)', '로서(으로서)', '으로서/로서', '로서/으로서', '(으)로서'], ''],
  [['으로써', '로써', '로써'], ['으로써(로써)', '로써(으로써)', '으로써/로써', '로써/으로써', '(으)로써'], ''],
  [['으로부터', '로부터', '로부터'], ['으로부터(로부터)', '로부터(으로부터)', '으로부터/로부터', '로부터/으로부터', '(으)로부터'], ''],
];

for (const [forms, notations, suffix] of JOSA) {
  test(`조사 ${notations[0]}`, () => {
    for (const notation of notations) {
      ['책', '사과', '서울'].forEach((word, i) => {
        const expected = word + forms[i] + suffix;
        assert.equal(fix(`${word}${notation}${suffix}`), expected, notation);
        assert.equal(fix(`${word}${notation}${suffix} 끝`), `${expected} 끝`, notation);
        assert.equal(attach(word, notation + suffix), expected, notation);
      });
    }
  });
}

function sentences(name, cases) {
  test(name, () => {
    for (const [input, expected] of cases) assert.equal(fix(input), expected, input);
  });
}

function unchanged(name, inputs) {
  sentences(name, inputs.map((input) => [input, input]));
}

sentences('문장', [
  ['홍길동은(는) 사과을/를 샀습니다', '홍길동은 사과를 샀습니다'],
  ['작가(이)라고 합니다', '작가라고 합니다'],
  ['작가(이)가 썼다', '작가가 썼다'],
  ['평야(아)야', '평야야'],
  ['사과과/와의 비교', '사과와의 비교'],
  ['부산으로/로부터의 편지', '부산으로부터의 편지'],
  ['첫 줄은(는)\n둘째 줄이(가)', '첫 줄은\n둘째 줄이'],
]);

sentences('숫자', [
  ['0은(는)', '0은'], ['1은(는)', '1은'], ['2은(는)', '2는'], ['3은(는)', '3은'], ['4은(는)', '4는'],
  ['5은(는)', '5는'], ['6은(는)', '6은'], ['7은(는)', '7은'], ['8은(는)', '8은'], ['9은(는)', '9는'],
  ['1(으)로', '1로'], ['3(으)로', '3으로'], ['7(으)로', '7로'], ['8(으)로', '8로'], ['0(으)로', '0으로'],
  ['10,000을(를)', '10,000을'],
  ['1,000,000,000,000을(를)', '1,000,000,000,000를'],
  ['3.14을(를)', '3.14를'],
  ['50%을(를)', '50%를'], ['10kg을(를)', '10kg을'], ['10 km을(를)', '10 km를'], ['16GB(으)로', '16GB로'],
]);

const ENGLISH = {
  consonant:
    'button item ping design column phone name time app shop book Facebook click block music web job tab ' +
    'internet format reset commit layout checkout type prototype template group login JSON npm VPN Chrome ' +
    'laptop backup TikTok BUTTON open ZIP GIT MAC K-POP KakaoTalk ChannelTalk handbag airbag iPod AirPod Hadoop ' +
    'MPEG SOAP KOSDAQ NASDAQ',
  rieul: 'HTML URL url SQL MySQL file apple Google email title table label mobile QR VR ASMR XML',
  vowel:
    'API CSS css HTTP iOS UI IP server user NAVER data video code page site update cookie link task text test ' +
    'script list event input-date card cloud feed tag log blog bug GitHub YouTube Java TypeScript iPad check ' +
    'service menu key view Windows box image cafe café root week mp4 AI FAQ faq RAG VIP MVP PDF talk Smalltalk sheet',
};
for (const [ending, words] of Object.entries(ENGLISH)) {
  test(`영어 끝소리: ${ending}`, () => {
    for (const word of words.split(' ')) {
      assert.equal(fix(`${word}을(를)`), word + (ending === 'vowel' ? '를' : '을'));
      assert.equal(fix(`${word}(으)로`), word + (ending === 'consonant' ? '으로' : '로'));
    }
  });
}

sentences('괄호와 따옴표 뒤', [
  ['버튼(button)을/를', '버튼(button)을'],
  ['사과(apple)은(는)', '사과(apple)는'],
  ['홍길동(25)이(가)', '홍길동(25)이'],
  ['(사과)은(는)', '(사과)는'],
  ['버튼 (button)을(를)', '버튼 (button)을'],
  ['"학교"은(는)', '"학교"는'],
  ["'책'은(는) '학교'은(는)", "'책'은 '학교'는"],
  ['‘학교’은/는 “책”은/는', '‘학교’는 “책”은'],
  ['「학교」은(는) [책]은(는)', '「학교」는 [책]은'],
  ["it's '사과'을(를)", "it's '사과'를"],
  ["Users' '책'은(는)", "Users' '책'은"],
  ['``사과``은(는)', '``사과``는'],
  ['사과[apple]은(는) 책[2]은(는)', '사과[apple]는 책[2]은'],
  ['**사과**은(는)', '**사과**는'],
]);

sentences('HTML', [
  ['<b>사과</b>은(는)', '<b>사과</b>는'],
  ['<a href="/x?a=1" class="책">사과</a><span>을/를</span>', '<a href="/x?a=1" class="책">사과</a><span>를</span>'],
  ['<1>사과</1>은(는)', '<1>사과</1>는'],
  ['&quot;사과&quot;은(는)', '&quot;사과&quot;는'],
  ['&#39;책&#39;은(는) &#x27;학교&#x27;은(는)', '&#39;책&#39;은 &#x27;학교&#x27;는'],
  ['&lt;사과&gt;은(는)', '&lt;사과&gt;는'],
  ['사과<!-- 책은(는) -->은(는)', '사과<!-- 책은(는) -->는'],
  ['<a href="/q=사과은(는)" title="책은(는)">배</a>은(는)', '<a href="/q=사과은(는)" title="책은(는)">배</a>는'],
  ['<code>책은(는)</code>은(는) <CODE>배</CODE>을(를)', '<code>책은(는)</code>은 <CODE>배</CODE>를'],
  ['<pre>책은(는) <b>배은(는)</b></pre><p>책은(는)</p>', '<pre>책은(는) <b>배은(는)</b></pre><p>책은</p>'],
  ['<span title="비교 > 사과은(는)">책은(는)</span>', '<span title="비교 > 사과은(는)">책은</span>'],
  [`<span title='a < b 사과은(는)'>책은(는)</span>`, `<span title='a < b 사과은(는)'>책은</span>`],
  ['<code>a <code>b</code> 책은(는)</code>은(는)', '<code>a <code>b</code> 책은(는)</code>은'],
  ['<script>a = "</scripture>책은(는)"; b = "<p class=\'"</script>사과은(는)', '<script>a = "</scripture>책은(는)"; b = "<p class=\'"</script>사과는'],
  ['사과<script>"책"</script>은(는)', '사과<script>"책"</script>는'],
  ['사과/와<span>인</span> 책은(는)', '사과/와<span>인</span> 책은'],
  ['<b>사과</b>을/를<b>선택</b> <b>책</b>은/는<i>품절</i>', '<b>사과</b>를<b>선택</b> <b>책</b>은<i>품절</i>'],
  ['사과이/가<b> 맛</b>', '사과가<b> 맛</b>'],
  ['여기서 <code>는 태그 이름은(는)', '여기서 <code>는 태그 이름은'],
  ['A --> 책은(는)', 'A --> 책은'],
]);

sentences('특수한 문자', [
  ['\u2068사과\u2069은(는)', '\u2068사과\u2069는'],
  ['사과'.normalize('NFD') + '은(는)', '사과'.normalize('NFD') + '는'],
  ['서울'.normalize('NFD') + '(으)로', '서울'.normalize('NFD') + '로'],
  ['ㄱ은(는) ㅏ은(는)', 'ㄱ은 ㅏ는'],
  ['ＡＰＩ은(는)', 'ＡＰＩ는'],
  ['C#은(는) C++은(는)', 'C#은 C++는'],
]);

unchanged('앞 단어를 판별할 수 없으면 그대로 둔다', [
  '은(는)', '조사 은/는 차이', "조사 '은/는'의 차이", '`은/는`', '은(는), 이(가)', '은/는/이/가',
  '사과 은(는)', '사과😀은(는)', '漢字은(는)', 'ㅋㅋ은(는)', '@은(는)',
  '{{name}}은(는)', '${name}은(는)', '{0}은(는)', '%s은(는)', '%1$s을(를)',
  '1. (사과)은(는)', `조사'은/는'`, '"책", "은/는"', `<span data-x='${'x'.repeat(1100)}' title="책"></span>은(는)`,
  '<li>사과</li><li>은/는</li>',
]);

unchanged('조사 표기가 아니면 건드리지 않는다', [
  '길이/가로', '사과/와인', '나이/가족', '차이나/나라', '높이/가격', '평가/이의', '이어/여행',
  '테헤란/이란', '골란/이란', '사랑/이랑', '분야/아', '시야/아', '작가/이', '바나나(나)', '콜라(라)',
  '안녕하세요', '', 'and/or', '(이) 사람',
]);

test('attach', () => {
  assert.equal(attach('button', '을/를'), 'button을');
  assert.equal(attach(3, '(으)로'), '3으로');
  assert.equal(attach('사과', '(이)라고'), '사과라고');
  assert.equal(attach('학생', '이라/라지만'), '학생이라지만');
  assert.equal(attach('사과', '이(가)있어요'), '사과가있어요');
  assert.equal(attach('사과', '가(이)있어요'), '사과가있어요');
  assert.equal(attach('', '을/를'), '을/를');
  assert.equal(attach('😀', '을/를'), '😀을/를');
  assert.throws(() => attach('사과', '에서'), TypeError);
  assert.throws(() => attach('사과', ''), TypeError);
});

test('문자열이 아닌 값', () => {
  assert.equal(fix(null), '');
  assert.equal(fix(undefined), '');
  assert.equal(fix(123), '123');
});

test('addWords로 발음을 지정한다', () => {
  assert.equal(fix('LaTeX을(를)'), 'LaTeX를');
  addWords({ 감귤: '감귤나무' });
  assert.equal(fix('감귤은(는) 풋감귤은(는)'), '감귤는 풋감귤은');
  addWords({ LaTeX: '레이텍', 'Yahoo!': '야훌', '😀': '웃음' });
  assert.equal(fix('LaTeX을(를) "latex"을(를)'), 'LaTeX을 "latex"을');
  assert.equal(fix('MyLaTeX을(를)'), 'MyLaTeX를');
  assert.equal(fix('Yahoo!(으)로'), 'Yahoo!로');
  assert.equal(fix('😀은(는)'), '😀은');
  assert.throws(() => addWords({ Vue: 'vue' }), TypeError);
});

test('긴 문서도 길이에 비례하는 시간에 처리한다', () => {
  const evil = ['사과은(는) ', '<a<', '"', '(', ')', '&', '>', '&#1', `<a "`, `<a '"`, '<script>', '&amp;', '<b>책</b>', '<!--', '<code>', '</code>', '[', ']', '`', "' "];
  for (const part of evil) {
    const text = part.repeat(20000) + '은(는)'.repeat(200);
    const start = performance.now();
    fix(text);
    assert.ok(performance.now() - start < 3000, part);
  }
});
