# @blueheartsworkshop/react-promise-modal

[![npm version](https://img.shields.io/npm/v/@blueheartsworkshop/react-promise-modal?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/react-promise-modal)
[![npm downloads](https://img.shields.io/npm/dm/@blueheartsworkshop/react-promise-modal?label=downloads)](https://www.npmjs.com/package/@blueheartsworkshop/react-promise-modal)
[![CI](https://img.shields.io/github/actions/workflow/status/BlueHeartsWorkShop/react-promise-modal/ci.yml?branch=main&label=CI)](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/.github/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/LICENSE)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Zero Runtime Deps](https://img.shields.io/badge/runtime%20dependencies-0-0d9488)
![React >=18](https://img.shields.io/badge/React-%3E%3D18-087ea4)

**[Live Demo](https://blueheartsworkshop.github.io/react-promise-modal/)** · [API 레퍼런스](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/api.ko.md) · [동작 원리](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/behavior.ko.md) · [커스터마이징](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/customizing.ko.md) · [예제](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/examples.ko.md) · [비교](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/comparison.ko.md) · [문제 해결](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/troubleshooting.ko.md) · [English](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/README.md)

React 이벤트 핸들러에서 다이얼로그 결과를 바로 `await`할 수 있습니다. 기본 확인, 알림, 입력 다이얼로그를 사용하거나 네이티브 `<dialog>` 기반의 타입 지정 모달 스택에 직접 만든 콘텐츠를 넣을 수 있습니다.

- **Promise 결과.** 확인, 입력, 커스텀 다이얼로그의 결과를 타입과 함께 받습니다.
- **네이티브 top layer.** `showModal()`로 다이얼로그를 쌓고 브라우저에 포커스를 맡깁니다. Escape와 배경 클릭으로 닫는 동작을 설정할 수 있습니다.
- **Headless 렌더링.** 기본 콘텐츠를 교체하거나 선택적 CSS를 가져와 CSS 변수로 스타일을 바꿀 수 있습니다.
- **저장하지 않은 변경 사항.** 앱 내 확인 다이얼로그와 브라우저의 페이지 이탈 경고를 함께 사용할 수 있습니다.
- **React 18 이상.** ESM과 CommonJS용 TypeScript 선언을 제공하며 React와 React DOM을 피어 의존성으로 사용합니다.

## React Promise Modal을 선택하는 이유

| 기능 | @blueheartsworkshop/react-promise-modal | @ebay/nice-modal-react | Radix / Headless UI | SweetAlert2 | 직접 구현한 `useState` + `<dialog>` |
| --- | --- | --- | --- | --- | --- |
| 호출 방식 | 명령형 `await` Promise (`open<T>`) | 명령형 `show()` Promise + ID 레지스트리 | 선언적 JSX 상태 | 명령형 `Swal.fire()` Promise | 앱에서 상태 관리 |
| 다이얼로그 기반 | 네이티브 `<dialog>` top layer + 스택 | UI 라이브러리의 다이얼로그 사용 | 포털 + ARIA primitive | DOM 오버레이 (React 트리 외부) | 네이티브 `<dialog>` (수동 스택) |
| 기본 헬퍼 | `confirm`, `alert`, `prompt`, `useUnsavedChangesPrompt` | 없음 (UI 직접 제공) | 없음 | 풍부한 프리셋 (아이콘, 타이머, 입력) | 직접 구현 |
| 런타임 의존성 및 크기 | 0개 (`~5.9 KB` ESM gzip, 선택적 CSS `~0.8 KB`) | 0개 | 14개 (Radix) / 5개 (Headless UI) | 0개 (`~1.26 MB` unpacked) | 0개 |
| 퇴장 애니메이션 / 스타일 | 퇴장 애니메이션 없음; headless + 선택적 CSS | 애니메이션 중 마운트 유지; 스타일 직접 제공 | 퇴장 전환 지원; headless | 내장 애니메이션 및 테마 | 직접 구현 |

`react-confirm`, `react-modal-promise`, `react-modal`, 마이그레이션 매핑 및 상세한 장단점은 전체 [비교 가이드](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/comparison.ko.md)를 참고하세요.

## 진입점

| 가져오기 경로 | 용도 |
| --- | --- |
| `@blueheartsworkshop/react-promise-modal` | 스토어, 훅, 컴포넌트, TypeScript 타입 |
| `@blueheartsworkshop/react-promise-modal/styles.css` | 다이얼로그와 기본 콘텐츠의 선택적 스타일 |

## 빠른 시작

React DOM을 사용하는 React 18 이상 앱에서 패키지 관리자 하나를 선택해 설치합니다. 기본 스토어에는 `ModalRoot`를 하나 마운트합니다.

```sh
npm install @blueheartsworkshop/react-promise-modal
pnpm add @blueheartsworkshop/react-promise-modal
```

```tsx
import { modal, ModalRoot } from '@blueheartsworkshop/react-promise-modal'
import '@blueheartsworkshop/react-promise-modal/styles.css'

export function App() {
  async function askForName() {
    if (!(await modal.confirm('Rename the draft?'))) return
    const name = await modal.prompt({
      title: 'Draft name',
      validate: (value) => value.trim() ? null : 'Enter a name.',
    })
    if (name !== null) await modal.alert(`New draft name: ${name}`)
  }

  return (
    <>
      <button onClick={askForName}>Rename draft</button>
      <ModalRoot />
    </>
  )
}
```

## 명령형 Promise API

`confirm`은 불리언을 반환하고 `alert`는 `undefined`로 이행됩니다. `prompt`는 제출한 문자열을 반환하며 취소하거나 닫으면 `null`을 반환합니다. 문자열 인자는 설명으로 사용됩니다.

초안 검토 위에 확인 다이얼로그가 열립니다. 취소하면 검토로 돌아가고, 확인하면 타입이 지정된 상위 모달의 Promise가 이행됩니다.

```tsx
import { modal } from '@blueheartsworkshop/react-promise-modal'

export function reviewDraft() {
  return modal.open<'publish' | 'cancel'>(({ titleId, resolve }) => (
    <section>
      <h2 id={titleId}>Review draft</h2>
      <button onClick={() => resolve('cancel')}>Cancel</button>
      <button onClick={async () => {
        if (await modal.confirm('Publish now?')) resolve('publish')
      }}>Publish</button>
    </section>
  ), { dismissValue: 'cancel' })
}
```

## Headless 커스터마이징

확인 화면을 바꾸려면 빠른 시작의 루트를 아래 루트로 교체합니다. `renderAlert`와 `renderPrompt`로 알림과 입력 화면도 교체할 수 있습니다.

```tsx
import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'

export function AppModalRoot() {
  return (
    <ModalRoot renderConfirm={({ options, titleId, descriptionId, resolve }) => (
      <section className="confirm-panel">
        <h2 id={titleId}>{options.title ?? 'Confirm'}</h2>
        <div id={descriptionId}>{options.description}</div>
        <button type="button" onClick={() => resolve(false)}>
          {options.cancelLabel ?? 'Cancel'}
        </button>
        <button type="button" onClick={() => resolve(true)}>
          {options.confirmLabel ?? 'Confirm'}
        </button>
      </section>
    )} />
  )
}
```

## 저장하지 않은 변경 사항

앱에서 실행하는 이동을 `guard`로 감쌉니다. 편집 중에는 훅이 새로고침과 탭 닫기를 감지할 `beforeunload` 리스너도 등록합니다.

```tsx
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function BackButton({ dirty, goBack }: {
  dirty: boolean
  goBack: () => void
}) {
  const { guard } = useUnsavedChangesPrompt(dirty)
  return <button onClick={() => void guard(goBack)}>Back to drafts</button>
}
```

## 브라우저 지원과 접근성

네이티브 `HTMLDialogElement.showModal()`을 지원하는 브라우저에서 사용할 수 있습니다. `showModal()`은 지원하지만 `closedBy` 속성이 없는 Safari에서도 `closedBy: "any"`이면 포인터로 배경을 눌러 닫을 수 있습니다. [브라우저 호환성](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal#browser_compatibility)

브라우저가 모달 동작과 포커스를 관리합니다. 기본 파괴적 확인 다이얼로그는 취소 버튼에 포커스를 둡니다. 커스텀 콘텐츠에 `titleId` 또는 `ariaLabel`로 이름을 지정하고 키보드와 스크린 리더로 동작을 확인하세요.

## 문서

| 가이드 | 내용 |
| --- | --- |
| [API 레퍼런스](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/api.ko.md) | 시그니처, 기본값, 스타일링 속성 |
| [동작 원리](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/behavior.ko.md) | 스택, 닫기, 포커스, SSR |
| [커스터마이징](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/customizing.ko.md) | 렌더러, 테마, 독립 스토어 |
| [예제](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/examples.ko.md) | 사용 흐름과 테스트 예제 |
| [비교](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/comparison.ko.md) | 다른 다이얼로그 구현 방식과의 비교 |
| [문제 해결](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/troubleshooting.ko.md) | 설정과 브라우저의 일반적인 문제 |
| [변경 이력](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/CHANGELOG.ko.md) | 버전별 변경 기록 |

## 개발

CI와 동일하게 Node.js 22와 pnpm 12를 사용합니다. Pages 빌드 결과는 `dist-demo/`에 생성됩니다. `demo/dist/`에 빌드하려면 `pnpm demo:build`를 실행합니다.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm demo:dev
pnpm build:demo
```

[기여 안내](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/CONTRIBUTING.md) · [보안 정책](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/SECURITY.md)


## 엔지니어링 노트

설계 배경과 핵심 아키텍처 트레이드오프는 기술 블로그에서 자세히 다룹니다:

- [Promise 기반 모달 스택과 네이티브 Top-Layer 다이얼로그 생명주기](https://blueheartsworkshop.github.io/notes/react-promise-modal-dialog.html)

## 라이선스

MIT. [LICENSE](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/LICENSE)
