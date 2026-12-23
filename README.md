# josa-fix

문장 속 `은(는)`, `을/를` 같은 표기를 앞 단어에 맞는 한국어 조사로 바꿔 주는 JavaScript 라이브러리입니다. 번들러 없이 `<script>` 한 줄로 쓰는 웹페이지를 우선 지원합니다.

[데모 페이지](https://chondev.github.io/josa-fix/)에서 문장을 직접 넣어 볼 수 있습니다.

## 설치

웹페이지에는 `<script>`로 넣습니다. 전역 이름은 `JosaFix`입니다.

```html
<script src="https://cdn.jsdelivr.net/npm/josa-fix@0.1.0/dist/josa-fix.min.js"></script>
```

unpkg 주소는 `https://unpkg.com/josa-fix@0.1.0/dist/josa-fix.min.js`입니다. 외부 주소를 쓸 수 없는 환경에서는 이 파일을 내려받아 서버에 두고 씁니다.

npm으로도 설치할 수 있습니다.

```sh
npm install josa-fix
```

```js
import { fix, apply, attach, addWords } from 'josa-fix'; // ESM
const { fix } = require('josa-fix');                     // CommonJS
```

## 사용법

```html
<script src="josa-fix.min.js"></script>
<script>
  // 문장 속 조사 표기 변환
  JosaFix.fix('홍길동은(는) 사과을/를 샀습니다'); // 홍길동은 사과를 샀습니다

  // 화면 속 문구 변환
  JosaFix.apply(document.querySelector('#message'));

  // 단어에 조사 붙이기
  JosaFix.attach('button', '을/를'); // button을

  // 잘못 판별되는 단어의 발음 등록
  JosaFix.addWords({ LaTeX: '레이텍' });
</script>
```

### 화면 문구 변환

`apply`는 지정한 영역의 텍스트만 바꿉니다. `innerHTML`을 다시 쓰지 않으므로 요소와 이벤트가 그대로 유지됩니다. `<b>홍길동</b>은(는)`처럼 태그로 나뉜 문구도 앞 단어를 찾아 처리합니다. CSS로 숨긴 글자는 앞 단어로 읽지 않고, 줄이 나뉘어 보이면 이어 읽지 않습니다.

서버에서 완성된 페이지는 `</body>` 바로 앞에서 실행합니다. 늦게 실행할수록 변환 전 표기가 잠깐 보일 수 있습니다.

```html
  <script src="josa-fix.min.js"></script>
  <script>JosaFix.apply(document.body);</script>
</body>
```

나중에 추가한 문구는 자동으로 바뀌지 않으므로, **문서에 붙인 뒤** 그 요소에 `apply`를 다시 호출합니다. 이미 바뀐 문구에 다시 호출해도 괜찮습니다.

한 번 바뀐 문구에는 원래 표기가 남지 않습니다. 단어만 갈아 끼우면 조사가 다시 바뀌지 않으므로, 값이 계속 바뀌는 곳은 문장 전체를 `fix`로 만들어 넣습니다.

```js
message.textContent = JosaFix.fix(`${item}은(는) 품절입니다`);
```

다음은 바꾸지 않습니다.

- `script`, `style`, `code`, `pre`, `textarea`, 입력값, 편집 영역(`contenteditable`), `value`가 없는 `option`
- `role="textbox"` 요소와 Monaco, Ace, CodeMirror 코드 편집기
- `data-josa-ignore` 속성을 붙인 요소: `<p data-josa-ignore>은(는)</p>`
- 선택자로 지정한 요소: `JosaFix.apply(document.body, { ignore: '.preview, .grammar' })`
- `title`, `alt`, `placeholder`, `aria-label` 같은 속성값. 필요하면 `fix`로 직접 바꿉니다.

### i18n

한국어 번역 파일에 `은(는)`을 그대로 적고, 값이 채워진 뒤에 변환합니다.

```json
{ "deleted": "{{name}}을(를) 삭제했습니다" }
```

**i18next**는 후처리 플러그인으로 자동 적용합니다. 문구가 실제로 나온 언어가 한국어일 때만 바꿉니다.

```js
i18next.use(JosaFix.i18next).init({ postProcess: ['josa-fix'], /* ... */ });

i18next.t('deleted', { name: '사과' }); // 사과를 삭제했습니다
```

ESM에서는 `i18next`와 이름이 겹치므로 `import { i18next as josaFix } from 'josa-fix'`처럼 가져옵니다.

**다른 라이브러리**는 결과 문자열에 `fix`를 적용합니다. FormatJS(`intl-messageformat`), vue-i18n(`@intlify/core-base`), Fluent, Polyglot으로 확인했습니다.

```js
function tk(key, values) {
  const message = t(key, values);
  return locale.startsWith('ko') ? fix(message) : message;
}
```

### 지원하는 조사

은/는, 이/가, 을/를, 과/와, 으로/로, 으로서/로서, 으로써/로써, 으로부터/로부터, 아/야, 이나/나, 이랑/랑, 이란/란, 이라/라, 이에요/예요, 이었/였, 이어/여

`은(는)`, `는(은)`, `은/는`, `(은)는`, `(으)로` 표기를 모두 인식합니다. `는/은`처럼 순서를 바꾼 빗금 표기는 은/는, 을/를, 과/와, 으로/로 계열과 이에요/예요, 이었/였에서만 인식합니다. `테헤란/이란` 같은 말과 구별하기 위해서입니다.

### 앞 단어 판별

- 한글, 숫자(`3은`, `10kg을`, `50%는`), 영어 단어와 약어(`button을`, `HTML을`, `API는`)를 읽는 소리에 맞춥니다.
- 괄호가 바로 붙어 있으면 괄호 앞의 말에 맞춥니다: `사과(apple)는`, `사과[1]는`
- 따옴표와 HTML 태그, `&quot;` 같은 이스케이프 문자는 건너뜁니다: `"학교"는`, `<b>사과</b>는`
- 판별할 수 없으면 원래 표기를 그대로 둡니다: `{{name}}은(는)`, `😀은(는)`
- 띄어 쓴 표기(`조사 은/는`)와 다른 말이 이어지는 빗금 표기(`길이/가로`)는 바꾸지 않습니다.

HTML 문자열을 `fix`에 넘기면 태그의 속성값과 주석, `code`, `pre`, `script`, `style`, `textarea` 안은 바꾸지 않습니다.

다음은 문장만 보고 구별할 수 없습니다. 잘못 바뀌는 곳은 제외 영역으로 지정하고, `이(가)`처럼 괄호 표기를 쓰면 더 정확합니다.

- `이`로 끝나는 말 뒤의 항목 기호: `어린이(가)`는 `어린` + `이(가)`로 읽어 바꿉니다.
- 빗금 표기 바로 뒤에 다른 말이 붙은 `사과이/가<b>맛</b>`은 `길이/가로` 같은 말과 구별할 수 없어 바꾸지 않습니다. `은/는`, `을/를`은 바꿉니다.
- `이`로 끝나는 말과 `가`를 나란히 쓴 `차이/가`는 조사로 읽어 바꿉니다.

영어 발음은 철자로 추측하므로 틀릴 수 있습니다. 틀린 단어는 `addWords`로 지정합니다.

지원 브라우저는 최신 Chrome, Edge, Firefox, Safari입니다. IE11과 Edge IE 모드는 지원하지 않습니다.

## 개발

Node.js 22 이상이 필요합니다.

```sh
npm ci
npm test       # 타입 검사, 빌드, 테스트
npm run build  # dist/ 생성
npx playwright install chromium firefox webkit
npm run test:browser  # 실제 브라우저 테스트
```

| 파일 | 용도 |
| --- | --- |
| `dist/josa-fix.min.js`, `dist/josa-fix.js` | `<script>`용, 전역 이름 `JosaFix` |
| `dist/index.js` | ESM |
| `dist/index.cjs` | CommonJS |
| `dist/index.d.ts`, `dist/index.d.cts` | TypeScript 타입 |

## 라이선스

[MIT](LICENSE)
