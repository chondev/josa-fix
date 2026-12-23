# AGENTS.md

`josa-fix` 저장소에서 작업하는 AI 에이전트 및 기여자를 위한 공통 지침입니다. 사용법은 `README.md`, 변경 이력은 `CHANGELOG.md`를 참고합니다.

## Project Structure

- `src/index.ts`: 공개 API 진입점. 여기서 export한 것이 전역 `JosaFix`와 npm 패키지에 그대로 노출됩니다.
- `src/josa.ts`: 조사 목록과 표기 규칙
- `src/run.ts`: 태그로 나뉜 조각을 이어 붙여 조사를 정하는 공통 처리. `fix`와 `apply`가 함께 씁니다.
- `src/html.ts`: HTML 문자열을 읽어 `run.ts`에 넘김 (`fix`, `attach`)
- `src/ending.ts`: 앞 단어를 찾아 끝소리를 판별 (괄호, 따옴표, 숫자, 한글)
- `src/english.ts`: 영어 단어의 끝소리 규칙과 예외 단어
- `src/dom.ts`: 화면 문구 변환. 제외 요소와 문단 경계 규칙
- `src/i18next.ts`: i18next 후처리 플러그인. 요청한 언어가 아니라 문구가 실제로 나온 언어로 판단합니다.
- `scripts/build.js`: `dist/` 생성 (esbuild, 타입은 `tsc`). `dist/`는 커밋하지 않습니다.
- `demo/`: 데모 페이지. `npm run build` 후 `demo/index.html`을 열면 되고, `main`에 푸시하면 `.github/workflows/pages.yml`이 GitHub Pages에 올립니다.
- `test/*.test.js`: `node:test` 기반 테스트. 빌드된 `dist/`를 대상으로 실행합니다. `test/types/`는 배포되는 타입을 검사합니다.

## Design & Coding Invariants

- 2-space 들여쓰기, kebab-case 파일명. 런타임 의존성은 추가하지 않습니다.
- 최신 Chrome, Edge, Firefox, Safari를 지원합니다. IE11은 제외합니다.
- 전역에는 `JosaFix`만 추가합니다. `window.Josa`는 기존 Josa.js가 쓰므로 건드리지 않습니다.
- 한국어 조사에만 집중합니다. 영어 문법, 형태소 분석, 맞춤법 검사는 다루지 않습니다.
- 앞 단어를 판별할 수 없으면 추측하지 않고 원래 표기를 그대로 둡니다.
- 화면 문구는 텍스트 노드만 바꾸고 `innerHTML`을 다시 쓰지 않습니다.

## Verification

- `npm test`로 타입 검사, 빌드, 테스트를 모두 실행합니다.
- `src/dom.ts`를 바꾸면 `npm run test:browser`도 실행합니다. Chromium, Firefox, WebKit이 필요합니다(`npx playwright install`). 빌드한 뒤 `node --test test/browser/chromium.test.js`처럼 하나만 실행할 수 있습니다.
- 기능 추가나 잘못된 변환 수정에는 해당 문장을 테스트로 함께 추가합니다.
- 커밋 메시지는 짧은 명령형 Conventional Commits(`feat:`, `fix:`, `docs:`, `chore:`)를 사용합니다.
- 공개 저장소이므로 기관명, 내부 주소, 자격 증명을 코드·테스트·문서에 넣지 않습니다.

## Release

- `package.json`, `package-lock.json`, `CHANGELOG.md`의 버전과 README·데모의 CDN 주소를 함께 갱신하고 `main`의 CI 통과를 확인합니다.
- annotated tag(`vX.Y.Z`)를 푸시하면 `.github/workflows/publish.yml`이 테스트 후 npm에 **자동 공개**합니다. 공개한 버전은 같은 번호로 다시 올릴 수 없습니다.
