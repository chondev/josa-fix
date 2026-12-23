const $ = (selector) => document.querySelector(selector);

const JOSA = [
  '으로부터', '로부터', '으로서', '로서', '으로써', '로써', '이에요', '예요', '으로', '이나', '이랑', '이란',
  '이라', '이었', '이어', '은', '는', '이', '가', '을', '를', '과', '와', '로', '아', '야', '나', '랑', '란', '라', '였', '여',
];

function attaches(word, notation, expected) {
  try {
    return JosaFix.attach(word, notation) === expected;
  } catch {
    return false; // 조사 표기가 아니다
  }
}

/** 바뀐 어절에서 조사가 있는 위치를 찾는다. */
function findJosa(source, fixed) {
  for (const josa of JOSA) {
    for (let at = fixed.lastIndexOf(josa); at >= 0; at = at ? fixed.lastIndexOf(josa, at - 1) : -1) {
      const word = fixed.slice(0, at);
      if (source.startsWith(word) && attaches(word, source.slice(at), fixed)) return [at, at + josa.length];
    }
  }
  return [0, 0];
}

function addCells(paper, text, isJosa) {
  for (const chars of text.match(/[a-z\d]{1,2}|[^]/gu) ?? []) {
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

  // 공백은 바뀌지 않으므로 어절끼리 비교할 수 있다.
  const before = source.split(/(\s+)/);
  fixed.split(/(\s+)/).forEach((word, i) => {
    const [start, end] = word === before[i] ? [0, 0] : findJosa(before[i], word);
    addCells(paper, word.slice(0, start), false);
    addCells(paper, word.slice(start, end), true);
    addCells(paper, word.slice(end), false);
  });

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

const original = $('#screen').innerHTML;
let applied = false;
$('#apply').addEventListener('click', () => {
  applied = !applied;
  if (applied) JosaFix.apply($('#screen'));
  else $('#screen').innerHTML = original;
  $('#apply').textContent = applied ? '원래 표기로 되돌리기' : '화면 문구 바꾸기';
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
