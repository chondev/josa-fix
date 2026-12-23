# josa-fix

문장 속 `은(는)`, `을/를` 같은 표기를 앞 단어에 맞는 한국어 조사로 바꿔 주는 JavaScript 라이브러리입니다. 번들러 없이 `<script>` 한 줄로 쓰는 웹페이지를 우선 지원합니다.

> **개발 중입니다.** 아직 조사 변환 기능이 없고 npm에도 공개하지 않았습니다.

## 목표

- 기존 문구를 고치지 않고 `은(는)`, `는(은)`, `은/는`, `(으)로` 표기를 모두 인식
- 한글, 숫자, 영어 단어와 약어, 괄호와 따옴표 뒤의 조사 처리
- 태그로 나뉜 화면 문구 변환
- i18next 등 i18n 라이브러리와 함께 사용

지원 브라우저는 최신 Chrome, Edge, Firefox, Safari입니다. IE11과 Edge IE 모드는 지원하지 않습니다.

## 개발

Node.js 22 이상이 필요합니다.

```sh
npm ci
npm test       # 타입 검사, 빌드, 테스트
npm run build  # dist/ 생성
```

| 파일 | 용도 |
| --- | --- |
| `dist/josa-fix.min.js`, `dist/josa-fix.js` | `<script>`용, 전역 이름 `JosaFix` |
| `dist/index.js` | ESM |
| `dist/index.cjs` | CommonJS |
| `dist/index.d.ts`, `dist/index.d.cts` | TypeScript 타입 |

## 라이선스

[MIT](LICENSE)
