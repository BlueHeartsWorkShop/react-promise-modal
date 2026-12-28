# 변경 이력

[English](./CHANGELOG.md)

`@blueheartsworkshop/react-promise-modal`의 주요 변경 사항을 기록합니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르며, 이 프로젝트는 [유의적 버전](https://semver.org/lang/ko/spec/v2.0.0.html)을 준수합니다.

## [Unreleased]

## [0.1.0] - 2026-12-28

### Added

- 네이티브 `<dialog>` 스택 위의 Promise 기반 `modal.open`, `confirm`, `alert`, `prompt`.
- confirm·alert·prompt 렌더러를 교체할 수 있는 `ModalRoot`.
- 독립 스토어를 위한 `createModalStore`, `ModalProvider`, `useModal`과 SSR에 안전한 스냅샷.
- `closedBy` 모드와 네이티브 미지원 브라우저용 배경 클릭 닫기 폴백.
- `rejectOnDismiss`와 `ModalDismissError`.
- 앱 내 확인과 `beforeunload` 보호를 제공하는 `useUnsavedChangesPrompt`.
- `--rpm-*` 커스텀 속성과 다크 모드를 지원하는 선택적 CSS.
- TypeScript 선언을 포함한 ESM·CommonJS 빌드.

[Unreleased]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/BlueHeartsWorkShop/react-promise-modal/releases/tag/v0.1.0
