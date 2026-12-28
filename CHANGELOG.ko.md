# 변경 이력

[English](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/CHANGELOG.md)

`@blueheartsworkshop/react-promise-modal`의 주요 변경 사항을 기록합니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르며, 이 프로젝트는 [유의적 버전](https://semver.org/lang/ko/spec/v2.0.0.html)을 준수합니다.

## [Unreleased]

## [0.1.4] - 2026-12-28

### Added

- 패키지 엔트리포인트(`src/index.ts`)에서 `ModalRenderFn` 타입을 re-export했습니다.

### Fixed

- `ModalStore['open']` 오버로드 #2에서 `dismissValue?: T`와 `dismissValue: D`가 교차되어 `D`가 `T`에 할당 불가능할 때 `never`로 축소되던 타입 결함을 수정했습니다(`Omit<ModalOpenOptions<T>, 'dismissValue'>` 적용).
- `ModalRoot` 반환값을 React Fragment로 래핑해 방출되는 반환 타입을 `JSX.Element[]`에서 `JSX.Element`로 정규화했습니다.
- `useUnsavedChangesPrompt` 정리 `useEffect` 의존성에 `store`를 추가해 런타임에 `ModalProvider`의 `store`가 교체될 때 이전 스토어에 열린 프롬프트를 닫고 ref를 초기화하도록 수정했습니다.
- `ModalDialog`의 `focusAutofocus`가 `[inert]` 또는 `[hidden]` 상위 요소 내부의 후보를 건너뛰도록 가드를 추가했습니다.
- `ModalDialog`의 `dialog.showModal()` 호출을 `try/catch`로 감싸 예외 발생 시 스택 고착·미해결 Promise 없이 즉시 reject되도록 수정했습니다.

## [0.1.3] - 2026-12-28

### Changed

- npmjs.com 호환을 위해 `CHANGELOG.md`와 `CHANGELOG.ko.md`의 상대 언어 전환 링크를 GitHub 절대 URL로 변환했습니다.
- README 서식을 정비하고 데모 사이트에 `og:image` 및 favicon 메타데이터를 추가했습니다.
- `README.md`와 `README.ko.md`에 영·한 엔지니어링 노트 백링크를 추가했습니다.

## [0.1.2] - 2026-12-28

### Changed

- 영·한 생태계 비교 문서(`docs/comparison.md`, `docs/comparison.ko.md`)를 7개 대안 비교 매트릭스, 실측 npm 의존성·번들 스냅샷, 프로젝트별 선택 기준, `window.*`·`sweetalert2`·`@ebay/nice-modal-react` API 마이그레이션 대응표로 확장.
- `README.md`와 `README.ko.md`의 비교표를 `@ebay/nice-modal-react`, Radix/Headless UI, SweetAlert2, 직접 구현 `useState` + `<dialog>`까지 확장하고 npmjs.com 호환 절대 GitHub URL로 상세 비교 문서 연결.
- `docs/api.md`와 `docs/api.ko.md`에 `data-rpm-autofocus` 속성 및 정확한 `open<T>` 반환 타입 오버로드 설명 보완.

## [0.1.1] - 2026-12-28

### Added

- Next.js App Router Server Component에서 `<ModalRoot />`를 바로 사용할 수 있도록 ESM·CJS 번들 최상단에 `'use client'` 배너 추가.
- 네이티브 `<dialog>` 커스텀 렌더러용 `data-rpm-autofocus` 속성 지원(`<Suspense>` 비동기 콘텐츠 로드 후 포커스 및 `<fieldset disabled>`·포커스 불가 요소 폴스루 포함).
- 모달별 에러 바운더리 및 `<Suspense>` 래퍼(`ModalRoot`의 선택적 `suspenseFallback` prop 포함) 추가 — 렌더 예외 시 스토어 항목을 남기지 않고 Promise를 깔끔하게 reject.
- 내장 `confirm`, `alert`, `prompt` 옵션에 `dialogProps` 지원 추가.
- `prepublishOnly` 스크립트 및 `verify` / `publish` 잡이 분리된 OIDC 릴리스 워크플로 강화(태그-버전 일치 및 `origin/main` 조상 커밋 검증).

### Changed

- `dismissValue`와 `rejectOnDismiss: true`가 모두 없을 때 `modal.open<T>`의 반환 타입을 `ModalPromise<T | undefined>`로 정확화.
- `alert`와 파괴적(`destructive: true`) `confirm` 다이얼로그의 기본 `role`을 `"alertdialog"`로 지정(`dialogProps.role`로 덮어쓰기 가능).
- `PromptOptions.inputType`을 텍스트 계열 유니온(`'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number'`)으로 제한.
- `renderConfirm`, `renderAlert`, `renderPrompt`를 일반 렌더 콜백으로 호출해 부모 리렌더 시 인라인 화살표 함수가 열린 모달을 재마운트하지 않도록 개선.
- `--rpm-border` 색상 대비를 WCAG 1.4.11 3:1 기준 이상(`#8b95a5` 라이트 / `#64748b` 다크)으로 강화.
- 커스텀 렌더러에서 인자 없이 `close()` 호출 시 `dismiss('close')`로 라우팅해 `dismissValue` 및 `rejectOnDismiss`를 일관되게 준수.

### Fixed

- 네이티브 `closedBy` 및 폴백 브라우저 전반에서 `'backdrop'` / `'escape'` / `'close'` 닫기 사유 판별 정확도 개선(포인터 타깃 가드, 실시간 `isTop` 확인, `preventDefault()` 처리 포함).
- `closeAll()`, StrictMode effect 재실행, `<Suspense>` / `<Activity>` 숨김, 다단 중첩 모달 비순차 종료 시 포커스 복원 수정.
- `closedBy: 'none'`에서 IME 조합 중(`!isComposing`) 간섭 없이 Escape 키 방지.
- `DefaultPrompt` 검증 실패 시 입력 필드로 포커스 복귀.
- `useUnsavedChangesPrompt` 동시 호출 중복 방지, 언마운트 정리, 콜백 안정화, `when`이 `false`로 전환 시 열린 프롬프트 자동 정리.
- `ModalDismissError` 프로토타입 체인 보정, `store.ts` 리스너 스냅샷 순회 및 `dialogOptions` 필터링.
- 데모 `ariaDescribedBy` 연결 및 영·한 문서 전체 정합성 동기화.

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

[Unreleased]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.4...HEAD
[0.1.4]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/BlueHeartsWorkShop/react-promise-modal/releases/tag/v0.1.0
