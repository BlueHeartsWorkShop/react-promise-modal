# 문제 해결

[README](../README.ko.md) · [English](./troubleshooting.md)

## 아무것도 열리지 않고 Promise가 계속 대기함

스토어를 구독하는 `ModalRoot`가 없습니다. 스토어마다 루트를 하나 마운트하세요.

```tsx
<ModalRoot />
```

`createModalStore()`를 사용한다면 루트가 `ModalProvider` 또는 `store` prop으로 같은 스토어를 받는지 확인하세요. 전역 `modal` 객체는 `defaultModalStore`만 사용합니다.

## 닫힌 다이얼로그가 보임

모든 `dialog`에 `display`를 지정한 CSS가 브라우저의 닫힌 다이얼로그 `display: none`을 덮어씁니다. 열린 상태로 한정하세요.

```css
/* 피하기 */
dialog { display: flex; }

/* 권장 */
dialog[open] { display: flex; }
```

## 다이얼로그가 중앙에 오지 않음

Tailwind Preflight 같은 CSS reset이 네이티브 `margin: auto`를 제거했습니다.

```css
dialog[data-rpm-dialog] {
  margin: auto;
}
```

## 배경을 클릭해도 닫히지 않음

`closedBy` 기본값은 `"closerequest"`입니다. 배경 클릭으로 닫으려면 `"any"`를 지정하세요.

```ts
await modal.confirm({ title: '계속할까요?', closedBy: 'any' })
```

일부 Safari 버전처럼 `closedby`를 네이티브로 지원하지 않는 브라우저는 [포인터 폴백](./behavior.ko.md#closedby를-지원하지-않는-브라우저의-폴백)을 사용합니다. 누르기와 떼기가 모두 다이얼로그 바깥이어야 하며 최상단 다이얼로그만 반응합니다.

## jsdom에서 `showModal is not implemented` 또는 `not a function`

[테스트 예제](./examples.ko.md#6-vitest-테스트)의 mock을 테스트 setup 파일에 추가하세요.

## SSR과 hydration

`ModalRoot`는 서버와 hydration 중에 아무것도 렌더링하지 않습니다. 모달은 렌더 중이 아니라 이벤트 핸들러나 effect에서 여세요. 서버의 모듈 단위 스토어는 요청 간에 공유될 수 있습니다.

빌드된 번들 상단에 `'use client'` 지시어가 포함되어 있으므로 Next.js App Router의 Server Component에서 `<ModalRoot />`를 직접 렌더링할 수 있습니다.

다만 함수 prop(`renderConfirm`, `renderAlert`, `renderPrompt`)이나 커스텀 `store`를 전달하려면 여전히 직접 만든 Client Component 래퍼가 필요하며, `modal.*` 호출은 클라이언트 코드에서 실행해야 합니다.

```tsx
'use client'

import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'

export function Modals() {
  return (
    <ModalRoot
      renderAlert={({ options, resolve }) => (
        <button type="button" data-rpm-autofocus="" onClick={() => resolve()}>
          {options.confirmLabel ?? '확인'}
        </button>
      )}
    />
  )
}
```

## TypeScript가 `closedby` 속성을 거부함

일부 React 타입 버전에는 선언이 없습니다. 라이브러리 다이얼로그에는 `closedBy` 옵션을 사용하세요. 직접 작성한 `<dialog>`에는 spread로 전달합니다.

```tsx
<dialog {...({ closedby: 'any' } as Record<string, unknown>)} />
```

## `A modal with id "..." is already open.`

아직 활성 상태인 `id`를 전달하면 `open`이 동기적으로 예외를 던집니다. 첫 항목을 await하거나 닫은 뒤 열거나, `id`를 생략하세요.

## 렌더 콜백에서 훅이 오류를 냄

`open`의 렌더 콜백과 `ModalRoot`의 `renderConfirm`, `renderAlert`, `renderPrompt`는 인라인 화살표 함수가 부모 리렌더 때 리마운트되지 않도록 React 컴포넌트 타입이 아닌 일반 렌더 함수로 호출됩니다. `renderPrompt={MyPrompt}`처럼 전달한 함수 안에서 훅을 직접 호출하지 말고, [폼 예제](./examples.ko.md#1-타입이-지정된-폼-모달)처럼 컴포넌트를 반환해 그 안에서 훅을 호출하세요(`renderPrompt={(props) => <MyPrompt {...props} />}`).

## toast나 dropdown이 다이얼로그 뒤에 표시됨

top layer 바깥에 렌더링되었습니다. 다이얼로그 콘텐츠 안에 렌더링하세요.
