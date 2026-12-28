# 비교

[README](../README.ko.md) · [English](./comparison.md)

아래 도구들은 겹치지만 서로 다른 문제를 해결합니다. 결정하기 전에 각 프로젝트의 최신 문서와 npm 페이지를 확인하세요.

> 아래 버전, 런타임 의존성 수, 번들 크기는 **2026년 12월 기준 스냅샷이며, 최신 정보는 npm에서 확인하세요**.

## 한눈에 비교

| 항목 | `@blueheartsworkshop/react-promise-modal` | `@ebay/nice-modal-react` | `react-confirm` / `react-modal-promise` | `@radix-ui/react-dialog` / `@headlessui/react` | `sweetalert2` | `react-modal` | `window.*` / 직접 구현 `useState` + `<dialog>` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **API 스타일** | 명령형 `await` Promise | 명령형 `show()` / `hide()` Promise + ID 레지스트리 | 명령형 Promise 래퍼 (`createConfirmation` / `create`) | 선언적 JSX (상태 기반) | 명령형 `Swal.fire()` Promise | 선언적 JSX (`isOpen` prop) | 동기 차단 (`window.*`) 또는 수동 상태 관리 |
| **다이얼로그 기반** | 네이티브 `<dialog>` top layer | 직접 가져온 다이얼로그 컴포넌트 | 직접 가져온 다이얼로그 컴포넌트 | 포털 + ARIA headless primitive | 프레임워크 비의존 DOM 오버레이 | 포털 (`setAppElement`) | 브라우저 UI 또는 수동 `<dialog>` |
| **기본 `confirm` / `alert` / `prompt`** | 제공 (렌더러 교체 가능) | 없음 (UI 직접 제공) | 헬퍼 래퍼만 제공 (UI 직접 제공) | 없음 | 제공 (풍부한 내장 테마/아이콘/입력) | 없음 | 브라우저 기본만 (`window.*`) |
| **타입 지정 `open<T>` / `rejectOnDismiss`** | 제공 (`dismissValue`, `rejectOnDismiss`, `ModalDismissError`) | 수동 resolve/reject | 수동 | 해당 없음 | 부분 지원 (결과 객체) | 해당 없음 | 수동 |
| **스택 모달 및 포커스** | 제공 (네이티브 top-layer 스택 및 브라우저 포커스 복원) | 제공한 다이얼로그에 위임 | 수동 | 중첩 포털로 지원 | 기본 단일 팝업 | 수동 | 수동 |
| **모달별 `ErrorBoundary` 및 `<Suspense>`** | 제공 | 없음 | 없음 | 없음 | 없음 (React 트리 외부) | 없음 | 수동 |
| **미저장 변경 경고** | 제공 (`useUnsavedChangesPrompt`) | 없음 | 없음 | 없음 | 없음 | 없음 | 수동 (`beforeunload`) |
| **퇴장 애니메이션** | 없음 (완료 즉시 언마운트) | 지원 (애니메이션 중 마운트 유지) | 제공한 다이얼로그에 따름 | 지원 | 지원 | CSS/CSSTransition 연동 | 수동 |
| **런타임 의존성** | 0 (`~5.9 KB` ESM gzip, `styles.css` `~0.8 KB` gzip) | 0 | 0 | 14 (Radix) / 5 (Headless UI) | 0 (`~1.26 MB` unpacked) | 4 | 0 |
| **React 18+ / `'use client'`** | React >=18, `'use client'` 배너 | React >16.8 | React >=18 / >=16.8 | 지원 | 프레임워크 비의존 (JSX는 어댑터 필요) | React >=0.14 | 지원 |

## 프로젝트별 상세 비교

### `@ebay/nice-modal-react` (`v1.2.13`)

nice-modal은 기존 UI 라이브러리의 모달 컴포넌트 생명주기를 관리합니다. ID로 모달을 등록하고 인자와 함께 `show()`와 `hide()`를 호출하며 반환된 Promise를 await할 수 있습니다.

- **`@ebay/nice-modal-react`가 적합한 경우**: 이미 다이얼로그 컴포넌트(MUI, Ant Design, shadcn/ui 등)가 있거나, ID 기반 레지스트리가 필요하거나, 퇴장 애니메이션 동안 모달을 마운트 상태로 유지해야 할 때.
- **`@blueheartsworkshop/react-promise-modal`이 적합한 경우**: 네이티브 `<dialog>` top-layer 동작, 기본 `confirm`/`alert`/`prompt`, 모달별 에러/Suspense 경계를 별도의 다이얼로그 래퍼 컴포넌트 없이 쓰고 싶을 때.

### `react-confirm` (`v0.5.0`) 및 `react-modal-promise` (`v1.0.2`)

두 라이브러리 모두 사용자가 제공한 React 다이얼로그 컴포넌트를 Promise 반환 함수(`createConfirmation`, `create` 등)로 감싸는 가벼운 무의존성 헬퍼입니다.

- **`react-confirm` 또는 `react-modal-promise`가 적합한 경우**: 자체 모달 컴포넌트 위에 최소한의 래퍼만 두고 다이얼로그 primitive, 포커스 관리, 스택, 에러 처리를 직접 제어하고 싶을 때.
- **`@blueheartsworkshop/react-promise-modal`이 적합한 경우**: 네이티브 `<dialog>` 스택, 포커스 복원, Escape/배경 클릭 `closedBy` 처리, 기본 `confirm`/`alert`/`prompt`, 타입 지정 닫힘 정책을 프로젝트마다 다시 짜지 않고 바로 쓰고 싶을 때.

### `@radix-ui/react-dialog` (`v1.3.8`) 및 `@headlessui/react` (`v2.2.10`)

포털, 포커스 트랩, ARIA 처리, 퇴장 전환을 제공하는 선언적 headless JSX 다이얼로그 primitive입니다.

- **Radix Dialog 또는 Headless UI가 적합한 경우**: 컴포넌트 상태로 다이얼로그를 제어하거나, 해당 조합 방식·퇴장 전환이 필요하거나, 디자인 시스템이 이미 이를 기반으로 구축되어 있을 때.
- **`@blueheartsworkshop/react-promise-modal`이 적합한 경우**: 이벤트 핸들러에서 사용자 응답을 바로 `await`해야 하거나, Radix(14개 의존성)·Headless UI(5개 의존성) 대신 런타임 의존성 0개인 구성을 원할 때.

> **중첩 주의:** 테스트 없이 포털 기반 모달 다이얼로그를 이 라이브러리의 다이얼로그 안에 중첩하거나 반대로 중첩하지 마세요. 포털은 보통 `document.body`에 렌더링되는데, 네이티브 모달 `<dialog>`가 열려 있는 동안 그 영역은 top layer 아래에 있고 inert 상태입니다.

### `sweetalert2` (`v11.26.40`, + `sweetalert2-react-content`)

SweetAlert2는 명령형 `Swal.fire()` Promise API와 풍부한 내장 아이콘, 테마, 타이머, 입력 위젯을 제공하는 프레임워크 비의존 DOM 팝업 라이브러리입니다.

- **SweetAlert2가 적합한 경우**: 별도 스타일링 없이 아이콘·타이머·진행 막대 등이 포함된 팝업을 바로 쓰고 싶거나, React가 아닌 페이지와 다이얼로그 코드를 공유해야 할 때.
- **`@blueheartsworkshop/react-promise-modal`이 적합한 경우**: React 트리 안에서 렌더링(React Context 및 Error Boundary 상속)되어야 하고, 네이티브 `<dialog>` 모달리티, 더 작은 번들(`~1.26 MB` unpacked 대비), SweetAlert2 CSS를 덮어쓸 필요 없는 headless 스타일링이 필요할 때. SweetAlert2에서 React JSX를 쓰려면 `sweetalert2-react-content` 어댑터가 필요하며 여전히 React 컴포넌트 트리 바깥에서 렌더링됩니다.

### `react-modal` (`v3.16.3`)

`react-modal`은 `isOpen` prop과 `setAppElement()` ARIA 숨김으로 제어하는 전통적인 선언적 포털 모달 컴포넌트입니다.

- **`react-modal`이 적합한 경우**: 이미 `react-modal` 기반으로 구축된 기존 프로젝트를 유지보수하거나 구버전 React(`>=0.14`)를 지원해야 할 때.
- **`@blueheartsworkshop/react-promise-modal`이 적합한 경우**: 새 React 18+ 프로젝트에서 `setAppElement` 보일러플레이트 없는 네이티브 `<dialog>`, 명령형 Promise API, 기본 `confirm`/`alert`/`prompt`, 무의존성(vs. 4개 의존성)을 원할 때.

### 네이티브 `window.confirm`, `alert`, `prompt` 및 직접 구현 `useState` + `<dialog>`

| | 브라우저 다이얼로그 (`window.*`) | 직접 구현 `useState` + `<dialog>` | `@blueheartsworkshop/react-promise-modal` |
| --- | --- | --- | --- |
| 설정 | 없음 | 설치 불필요; 상태 및 ref 코드 직접 작성 | 설치 후 `ModalRoot` 마운트 |
| 호출 방식 | 동기식, 메인 스레드 차단 | Promise 래퍼를 만들지 않으면 상태 기반 | 타입 지정 Promise를 `await` |
| 스타일과 문구 | 브라우저가 결정 | 직접 결정 | 직접 결정 (선택적 CSS 제공) |
| 스택, 포커스, `closedBy` | 단일 브라우저 다이얼로그 | 직접 구현 및 유지보수 | 내장 |
| 커스텀 콘텐츠와 검증 | 불가 | 가능 | 가능 |

- **브라우저 다이얼로그가 적합한 경우**: 간단한 내부 도구나 프로토타입. 메인 스레드를 차단하므로 사용자가 응답한 뒤에야 다음 줄이 실행됩니다.
- **직접 구현 `useState` + `<dialog>`가 적합한 경우**: 앱 전체에 단순한 선언적 모달 하나만 필요하고 추가 의존성을 전혀 두고 싶지 않을 때.
- **`@blueheartsworkshop/react-promise-modal`이 적합한 경우**: 여러 기능에서 같은 Promise 래퍼, 스택 상태, 포커스 복원, 배경 클릭 폴백, `beforeunload` 가드를 반복 작성하게 될 때. 페이지 이탈 시에는 어느 쪽도 브라우저 자체 확인 창을 대체하지 못하며, `useUnsavedChangesPrompt`는 `beforeunload`로 그 창을 띄웁니다.

## 빠른 API 매핑 (마이그레이션 가이드)

`window.*`, `sweetalert2`, `@ebay/nice-modal-react`에서 자주 쓰는 패턴을 옮길 때의 대응표입니다:

| 작업 | `window.*` | `sweetalert2` | `@ebay/nice-modal-react` | `@blueheartsworkshop/react-promise-modal` |
| --- | --- | --- | --- | --- |
| 확인 다이얼로그 | `if (window.confirm('Delete?'))` | `const { isConfirmed } = await Swal.fire({ text: 'Delete?', showCancelButton: true })` | `const ok = await NiceModal.show(ConfirmModal, { message: 'Delete?' })` | `if (await modal.confirm('Delete?'))` |
| 알림 다이얼로그 | `window.alert('Saved')` | `await Swal.fire('Saved')` | `await NiceModal.show(AlertModal, { message: 'Saved' })` | `await modal.alert('Saved')` |
| 텍스트 입력 | `const name = window.prompt('Name?')` | `const { value } = await Swal.fire({ input: 'text', title: 'Name?' })` | `const name = await NiceModal.show(PromptModal, { title: 'Name?' })` | `const name = await modal.prompt({ title: 'Name?' })` |
| 커스텀 타입 모달 | 해당 없음 | 해당 없음 (DOM / 어댑터) | `const res = await NiceModal.show(MyModal, props)` | `const res = await modal.open<Result>(({ resolve }) => <MyContent onDone={resolve} />)` |
| 닫힘 처리 | `false` / `null` | `result.isDismissed` / `result.dismiss` | `modal.reject()` / `modal.remove()` | `{ dismissValue: 'cancel' }` 또는 `{ rejectOnDismiss: true }` (`ModalDismissError`) |
| 특정 / 최상단 / 전체 닫기 | 해당 없음 | `Swal.close()` | `NiceModal.hide(id)` / `NiceModal.remove(id)` | `p.close()`, `modal.close(id)`, `modal.closeTop()`, `modal.closeAll()` |

## 이 라이브러리의 한계

- 내장 퇴장 애니메이션이 없습니다. Promise가 완료되는 즉시 항목이 언마운트됩니다.
- 모달 다이얼로그만 다룹니다. 비모달 popover, drawer, toast는 관리하지 않습니다.
- React 18+와 네이티브 `HTMLDialogElement.showModal()`을 지원하는 브라우저가 필요합니다.
- 일부 select 메뉴나 toast처럼 `document.body`에 추가되는 서드파티 오버레이는 열린 네이티브 top-layer `<dialog>` 뒤에 표시됩니다. 다이얼로그 안에 렌더링하세요.
- 모달 상태는 메모리에만 존재합니다. 새로고침 후 복원되지 않으며 URL과 연결되지 않습니다.
