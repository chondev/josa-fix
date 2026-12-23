const $ = (selector) => document.querySelector(selector);

/** tail이 조사 표기로 시작하면 표기의 길이와 두 가지 조사를 돌려준다. */
function readNotation(tail) {
  const choose = (text) => ['각', '가'].map((word) => JosaFix.fix(word + text).slice(1));
  const [closed, open] = choose(tail);
  if (closed === open) return null; // 앞 단어에 따라 달라지지 않으면 조사 표기가 아니다

  // 표기까지만 잘라 보면서 가장 짧은 길이를 찾는다.
  for (let length = 3; length <= tail.length; length++) {
    const choices = choose(tail.slice(0, length));
    if (choices[0] !== choices[1]) return { length, choices };
  }
  return null;
}

/** 원문과 결과를 나란히 읽어 [글자, 바뀐 조사인지] 조각으로 나눈다. */
function split(source, fixed) {
  const parts = [];
  let plain = '';
  let at = 0;
  for (let i = 0; i < source.length; ) {
    const notation = readNotation(source.slice(i));
    const kept = notation && fixed.startsWith(source.slice(i, i + notation.length), at);
    const josa = notation && !kept && notation.choices.find((item) => fixed.startsWith(item, at));
    if (josa) {
      parts.push([plain, false], [josa, true]);
      plain = '';
      i += notation.length;
      at += josa.length;
    } else {
      plain += source[i++];
      at++;
    }
  }
  return [...parts, [plain, false]];
}

const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

function addCells(paper, text, isJosa) {
  const cells = text.split(/([a-z\d]{1,2})/).flatMap((part, i) =>
    i % 2 ? [part] : [...segmenter.segment(part)].map(({ segment }) => segment),
  );
  for (const chars of cells) {
    const cell = document.createElement('span');
    cell.className = isJosa ? 'paper__cell paper__cell--josa' : 'paper__cell';
    cell.textContent = chars.trim();
    paper.append(cell);
  }
}

function render() {
  const source = $('#source').value;
  const fixed = JosaFix.fix(source);
  const paper = $('#paper');
  paper.replaceChildren();

  for (const [text, isJosa] of split(source, fixed)) addCells(paper, text, isJosa);

  $('#result').textContent = fixed;
  $('#copied').textContent = '';
}

$('#source').addEventListener('input', render);
$('#examples').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  $('#source').value = button.textContent;
  render();
});

$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('#result').textContent);
    $('#copied').textContent = '복사했습니다';
  } catch {
    $('#copied').textContent = '복사가 막혀 있습니다. 브라우저의 클립보드 권한을 확인해 주세요.';
  }
});

/** 되돌릴 수 있도록 바뀐 텍스트 노드의 원래 글자를 기억한다. */
let originals = [];
$('#apply').addEventListener('click', () => {
  if (originals.length) {
    for (const [node, text] of originals) node.data = text;
    originals = [];
  } else {
    const walker = document.createTreeWalker($('#screen'), NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push([walker.currentNode, walker.currentNode.data]);
    JosaFix.apply($('#screen'));
    originals = texts.filter(([node, text]) => node.data !== text);
  }
  $('#apply').textContent = originals.length ? '원래 표기로 되돌리기' : '화면 문구 바꾸기';
});

$('#like').addEventListener('click', () => {
  $('#count').textContent = Number($('#count').textContent) + 1;
});

const notations = [...document.querySelectorAll('[data-josa]')].map((th) => th.dataset.josa);
for (const row of $('#sounds').rows) {
  const word = row.cells[0].textContent;
  for (const notation of notations) {
    const josa = document.createElement('b');
    josa.textContent = JosaFix.attach(word, notation).slice(word.length);
    row.insertCell().append(word, josa);
  }
}

render();
