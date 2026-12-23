import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const demo = new URL('../../demo/index.html', import.meta.url).href;
const script = fileURLToPath(new URL('../../dist/josa-fix.min.js', import.meta.url));

// [이름, 변환 전, 변환 후]
const CASES = [
  ['한 문장', '<p>홍길동은(는) 사과을/를 샀습니다</p>', '<p>홍길동은 사과를 샀습니다</p>'],
  ['태그로 나뉜 문구', '<p><b>사과</b>은(는) <a href="#"><i>책</i></a><span>을/를</span></p>', '<p><b>사과</b>는 <a href="#"><i>책</i></a><span>을</span></p>'],
  ['따옴표와 괄호가 나뉜 문구', '<p>"<b>학교</b>"은(는) 버튼(<i>button</i>)을(를)</p>', '<p>"<b>학교</b>"는 버튼(<i>button</i>)을</p>'],
  ['주석 뒤', '<p>사과<!-- 책 -->은(는)</p>', '<p>사과<!-- 책 -->는</p>'],
  ['보이지 않는 script 뒤', '<p>사과<script>"책"</script>은(는)</p>', '<p>사과<script>"책"</script>는</p>'],
  ['code는 그대로 두고 뒤의 조사만', '<p><code>button은(는)</code> <code>button</code>을(를)</p>', '<p><code>button은(는)</code> <code>button</code>을</p>'],
  ['value가 있는 option', '<select><option value="1">사과을(를)</option></select>', '<select><option value="1">사과를</option></select>'],
  ['제외 영역 뒤의 문구', '<p data-josa-ignore="">책은(는)</p><p>책은(는)</p>', '<p data-josa-ignore="">책은(는)</p><p>책은</p>'],
  ['선택자로 제외', '<p class="skip">책은(는)</p><p>책은(는)</p>', '<p class="skip">책은(는)</p><p>책은</p>'],
  ['contenteditable="false"', '<p contenteditable="false">책은(는)</p>', '<p contenteditable="false">책은</p>'],
  ['표', '<table><tbody><tr><td>사과</td><td>책은(는)</td></tr></tbody></table>', '<table><tbody><tr><td>사과</td><td>책은</td></tr></tbody></table>'],
  ['숨은 요소는 앞 단어가 아니고, 안쪽 문구는 바꾼다', '<p>사과<span hidden="">책은(는)</span>은(는)</p>', '<p>사과<span hidden="">책은</span>는</p>'],
  ['CSS로 숨긴 글자', '<p>사과<span style="display: none">책은(는)</span>은(는)</p>', '<p>사과<span style="display: none">책은</span>는</p>'],
  ['화면 밖에 둔 글자', '<p>사과<span style="position: absolute">책</span>은(는)</p>', '<p>사과<span style="position: absolute">책</span>는</p>'],
  ['CSS로 이어 쓴 요소', '<div style="display: inline">사과</div>은(는)', '<div style="display: inline">사과</div>는'],
  ['flex 안의 단어', '<p style="display: flex"><b>사과</b>은(는)</p>', '<p style="display: flex"><b>사과</b>는</p>'],
  ['화면에 보이는 태그 글자', '<p>&lt;b&gt;은(는) &amp;quot;은(는)</p>', '<p>&lt;b&gt;는 &amp;quot;은(는)</p>'],
];

const UNCHANGED = [
  ['script', '<script type="text/plain">책은(는)</script>'],
  ['style', '<style>.a::after { content: "책은(는)"; }</style>'],
  ['template', '<template><p>책은(는)</p></template>'],
  ['pre', '<pre>책은(는) <b>책은(는)</b></pre>'],
  ['textarea', '<textarea>책은(는)</textarea>'],
  ['input', '<input value="책은(는)" placeholder="책은(는)">'],
  ['value가 없는 option', '<select><option>책은(는)</option></select>'],
  ['contenteditable', '<div contenteditable="true"><p>책은(는)</p></div>'],
  ['편집 영역 안의 위젯', '<div contenteditable="true"><p contenteditable="false">책은(는)</p></div>'],
  ['role="textbox"', '<div role="textbox">책은(는)</div>'],
  ['코드 편집기', '<div class="monaco-editor"><span>책은(는)</span></div><div class="ace_editor">책은(는)</div>'],
  ['단어로 쓴 것인지 알 수 없는 버튼 뒤', '<p>사과<button>수정</button>은(는)</p>'],
  ['중첩된 제외 영역', '<div data-josa-ignore=""><p><b>책</b>은(는)</p></div>'],
  ['다른 문단의 단어', '<ul><li>사과</li><li>은(는)</li></ul>'],
  ['CSS로 줄이 나뉜 단어', '<p><span style="display: block">사과</span>은(는)</p>'],
  ['다음 요소로 이어지는 단어', '<p>사과/와<span>인</span> 길이/<b>가로</b> 이/가<code>격</code></p>'],
  ['읽기 전용 CodeMirror 6', '<div class="cm-editor"><div>책은(는)</div></div>'],
  ['줄바꿈 뒤', '<p>사과<br>은(는)</p>'],
  ['이미지 뒤', '<p>사과<img alt="책">은(는)</p>'],
  ['입력란 뒤', '<p>사과<input>은(는)</p>'],
  ['띄어 쓴 표기', '<p>조사 <b>은/는</b></p>'],
];

/** 브라우저별 파일에서 불러 쓴다. 파일이 나뉘어 있어 node --test가 브라우저를 동시에 실행한다. */
export function testApply(browserType) {
  const name = browserType.name();
  describe(name, () => {
    let browser;
    let page;

    before(async () => {
      browser = await browserType.launch();
      page = await browser.newPage();
      await page.setContent('<!doctype html><main></main>');
      await page.addScriptTag({ path: script });
    });
    after(() => browser?.close());

    const run = (html) =>
      page.evaluate((html) => {
        const main = document.querySelector('main');
        main.innerHTML = html;
        JosaFix.apply(main, { ignore: '.skip' });
        const once = main.innerHTML;
        JosaFix.apply(main, { ignore: '.skip' });
        return [once, main.innerHTML];
      }, html);

    for (const [title, html, expected] of [...CASES, ...UNCHANGED.map(([title, html]) => [title, html, html])]) {
      test(title, async () => {
        const [once, twice] = await run(html);
        assert.equal(once, expected);
        assert.equal(twice, expected, '두 번 실행해도 같다');
      });
    }

    test('요소와 이벤트, 입력값, 포커스를 유지한다', async () => {
      const result = await page.evaluate(() => {
        const main = document.querySelector('main');
        main.innerHTML = '<p><button>사과을(를) 삭제</button> <b>책</b>은(는) <input> <textarea></textarea></p>';
        const [button, bold, input, textarea] = main.querySelectorAll('button, b, input, textarea');
        let clicks = 0;
        button.addEventListener('click', () => clicks++);
        input.value = '책은(는)';
        textarea.value = '책은(는)';
        input.focus();
        JosaFix.apply(main);
        button.click();
        return {
          clicks,
          text: button.textContent,
          same: main.querySelector('button') === button && main.querySelector('b') === bold,
          values: [input.value, textarea.value],
          focused: document.activeElement === input,
        };
      });
      assert.deepEqual(result, {
        clicks: 1, text: '사과를 삭제', same: true, values: ['책은(는)', '책은(는)'], focused: true,
      });
    });

    test('사용자가 넣은 태그 글자가 요소로 바뀌지 않는다', async () => {
      const result = await page.evaluate(() => {
        const main = document.querySelector('main');
        main.replaceChildren('<img src=x onerror=alert(1)>책은(는)');
        JosaFix.apply(main);
        return [main.children.length, main.textContent];
      });
      assert.deepEqual(result, [0, '<img src=x onerror=alert(1)>책은']);
    });

    test('바뀔 문구가 없는 텍스트는 건드리지 않는다', async () => {
      const changes = await page.evaluate(() => {
        const main = document.querySelector('main');
        main.innerHTML = '<p>안녕하세요 <b>책</b>은(는)</p>';
        const observer = new MutationObserver(() => {});
        observer.observe(main, { subtree: true, childList: true, characterData: true, attributes: true });
        JosaFix.apply(main);
        return observer.takeRecords().map((record) => [record.type, record.target.data]);
      });
      assert.deepEqual(changes, [['characterData', '은']]);
    });

    test('문단 일부만 지정해도 앞 단어를 찾고, 지정한 곳만 바꾼다', async () => {
      const html = await page.evaluate(() => {
        const main = document.querySelector('main');
        main.innerHTML = '<p>책은(는) <b>사과</b><span>을(를)</span> 책은(는)</p>';
        JosaFix.apply(main.querySelector('span'));
        return main.innerHTML;
      });
      assert.equal(html, '<p>책은(는) <b>사과</b><span>를</span> 책은(는)</p>');
    });

    test('나뉜 텍스트 노드, 문서에 없는 요소, 제외 영역 안쪽, null', async () => {
      const result = await page.evaluate(() => {
        const p = document.createElement('p');
        p.append('사과', '은(는)');
        JosaFix.apply(p);
        const fragment = document.createDocumentFragment();
        fragment.append('책은(는)');
        JosaFix.apply(fragment);
        const pre = document.createElement('pre');
        pre.innerHTML = '<b>책은(는)</b>';
        JosaFix.apply(pre.firstChild);
        JosaFix.apply(null);
        JosaFix.apply(document.querySelector('main'), { ignore: '  ' });
        return [p.textContent, fragment.textContent, pre.textContent];
      });
      assert.deepEqual(result, ['사과는', '책은', '책은(는)']);
    });

    test('<script>만 넣은 EUC-KR 페이지에서 동작한다', async () => {
      const eucKr = await browser.newPage();
      const errors = [];
      eucKr.on('pageerror', (error) => errors.push(error));
      const text = [...'사과은(는) 학교(으)로'].map((c) => `&#${c.codePointAt(0)};`).join('');
      await eucKr.route('http://josa.test/**', (route) =>
        route.request().url().endsWith('.js')
          ? route.fulfill({ path: script, contentType: 'text/javascript' })
          : route.fulfill({
              contentType: 'text/html; charset=euc-kr',
              body: `<!doctype html><title>t</title><p>${text}</p><script src="/josa-fix.min.js"></script><script>JosaFix.apply(document.body);</script>`,
            }),
      );
      await eucKr.goto('http://josa.test/');
      assert.equal(await eucKr.evaluate(() => document.characterSet), 'EUC-KR');
      assert.equal(await eucKr.textContent('p'), '사과는 학교로');
      assert.deepEqual(errors, []);
      await eucKr.close();
    });

    test('데모 페이지가 파일로 열어도 동작한다', async () => {
      const page = await browser.newPage({ viewport: { width: 320, height: 640 } });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error));
      await page.goto(demo);
      const josa = () => page.locator('.paper__cell--josa').allTextContents();
      assert.equal(await page.textContent('#result'), '홍길동은 사과를 샀습니다');
      assert.deepEqual(await josa(), ['은', '를']);

      await page.click('#examples button >> nth=0');
      assert.equal(await page.textContent('#result'), '서울로 가서 3번으로 환승');
      assert.deepEqual(await josa(), ['로', '으', '로']);
      await page.fill('#source', '작가(이)라고 길이/가로');
      assert.equal(await page.textContent('#result'), '작가라고 길이/가로');
      assert.deepEqual(await josa(), ['라']);

      await page.fill('#source', '홍길동은(는),사과을(를)');
      assert.deepEqual(await josa(), ['은', '를']);
      await page.fill('#source', '학교(으)로서점 작가(이)라고 이(가)');
      assert.deepEqual(await josa(), ['로', '라']);
      await page.fill('#source', '👨‍👩‍👧‍👦🇰🇷은(는)');
      assert.deepEqual(await page.locator('.paper__cell').allTextContents(), ['👨‍👩‍👧‍👦', '🇰🇷', '은', '(', '는', ')']);

      await page.fill('#screen input', '메모은(는)');
      const before = await page.innerHTML('#screen');
      await page.click('#apply');
      assert.match(await page.textContent('#screen'), /김하늘이 여행 사진\.zip을 공유/);
      assert.match(await page.textContent('#screen'), /책은\(는\)/);
      await page.click('text=연필을 찜하기');
      assert.equal(await page.textContent('#count'), '1');
      assert.equal(await page.inputValue('#screen input'), '메모은(는)');
      await page.click('#apply');
      assert.equal(await page.innerHTML('#screen'), before.replace('>0<', '>1<'));

      assert.deepEqual(await page.locator('#sounds tr >> nth=1').locator('td').allTextContents(), ['서울', '서울은', '서울을', '서울로']);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, '좁은 화면에서 가로로 넘치지 않는다');
      assert.deepEqual(errors, []);
      await page.close();
    });

    test('큰 문서도 빠르게 처리한다', async () => {
      const elapsed = await page.evaluate(() => {
        const main = document.querySelector('main');
        main.innerHTML = '<p><b>사과</b>은(는) <i>책</i>을(를) 샀습니다</p>'.repeat(5000);
        const start = performance.now();
        JosaFix.apply(main);
        return performance.now() - start;
      });
      console.log(`${name}: 요소 15,000개, 조사 10,000개 변환 ${Math.round(elapsed)}ms`);
      assert.ok(elapsed < 3000);
    });
  });
}
