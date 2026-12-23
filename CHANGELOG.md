# Changelog

이 프로젝트의 주요 변경 사항은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/) 형식을 따르며, 버전은 [Semantic Versioning](https://semver.org/lang/ko/) 기준으로 관리합니다.

## [0.1.1] - 2026-12-23

기능 변경은 없습니다.

### Changed
- 버전 태그를 푸시하면 테스트 후 npm에 자동으로 공개

## [0.1.0] - 2026-12-23

첫 공개 버전입니다.

### Added
- 프로젝트 기본 구조와 `<script>`, ESM, CommonJS, TypeScript 타입 빌드
- `fix`: 문장 속 조사 표기 16종을 앞 단어에 맞게 변환
- `attach`: 단어에 알맞은 조사 붙이기
- `addWords`: 영어 단어 등의 발음 직접 지정
- `apply`: 지정한 영역의 화면 문구 변환. 태그로 나뉜 문구를 처리하고 요소와 이벤트는 유지
- `i18next`: 한국어 문구에만 적용되는 i18next 후처리 플러그인
