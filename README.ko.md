# react-promise-modal

React 18 이상에서 사용할 수 있는 Promise 기반 헤드리스 모달입니다. 브라우저의 네이티브 `<dialog>`를 사용하며 React 피어 패키지 외에 런타임 의존성이 없습니다.

[English documentation](./README.md)

```sh
pnpm add react-promise-modal
```

스토어마다 `ModalRoot`를 하나씩 마운트합니다. 기본 스타일을 사용하려면 선택적 CSS를 가져옵니다.

```tsx
import { modal, ModalRoot } from 'react-promise-modal'
import 'react-promise-modal/styles.css'

export function App() {
  async function askToDelete() {
    const confirmed = await modal.confirm({
      title: '초안을 삭제할까요?',
      description: '저장된 초안이 삭제됩니다.',
      confirmLabel: '삭제',
      cancelLabel: '취소',
      destructive: true,
    })
    if (confirmed) await modal.alert('초안이 삭제되었습니다.')
  }

  return (
    <>
      <button onClick={askToDelete}>초안 삭제</button>
      <ModalRoot />
    </>
  )
}
```

## 모달 열기와 닫기

| 메서드 | 반환 또는 동작 |
| --- | --- |
| `open<T>(render, options?)` | 사용자 정의 모달의 결과를 담는 Promise |
| `confirm(optionsOrDescription?)` | 확인 시 `true`, 취소 또는 닫힘 시 `false` |
| `alert(optionsOrDescription?)` | 확인하거나 닫힐 때 `undefined` |
| `prompt(optionsOrDescription?)` | 제출한 문자열, 취소 또는 닫힘 시 `null` |
| `close(id)` / `closeTop()` / `closeAll()` | 지정한 모달, 최상단 모달 또는 현재 스택 전체 닫기 |

`modal`은 기본 스토어를 사용합니다. `useModal()`은 가장 가까운 provider의 모달 메서드와 `stack`, `isOpen`, `count`를 반환합니다. 독립된 스택을 쓰려면 `createModalStore()`로 생성한 스토어를 `ModalProvider`, `ModalRoot` 또는 `useModal`에 전달하세요.

사용자 정의 모달에서는 `resolve(value)`나 `close(value)`로 값을 반환하고, `reject(reason)`으로 Promise를 거부할 수 있습니다. `dismiss(reason?)`과 `promise.close(reason?)`은 모달을 닫고 `dismissValue`로 이행합니다. 기본값은 `undefined`입니다. `rejectOnDismiss: true`를 설정하면 대신 `reason`, `modalId`가 포함된 `ModalDismissError`로 거부됩니다. 하나의 스토어에서 동시에 열린 모달의 ID는 고유해야 합니다.

## 접근성과 렌더러

`closedBy`의 기본값은 Escape 등 플랫폼의 닫기 요청을 허용하는 `closerequest`입니다. `any`는 배경을 눌러 닫는 동작을 추가하며, `none`에서는 모달 내부 컨트롤로 닫을 수 있습니다. 모달의 포커스와 모달 동작은 네이티브 `showModal()`이 처리합니다.

`ModalRoot`의 `renderConfirm`, `renderAlert`, `renderPrompt`로 기본 UI를 교체할 수 있습니다. 각 렌더러는 호출 옵션과 모달 컨트롤을 받습니다. 접근 가능한 이름을 지정하려면 제목에 `titleId`를 연결하거나 `ariaLabel`을 제공하세요. 기본 UI는 `data-rpm-*` 속성으로 스타일을 지정할 수 있습니다.

## 저장하지 않은 변경 사항

`useUnsavedChangesPrompt(isDirty)`는 `isBlocked`, `confirmLeave()`, `guard(action)`을 반환합니다. 페이지 이동 같은 동작을 `guard`로 감싸면 사용자가 떠나기를 선택할 때 실행됩니다. 저장되지 않은 상태에서는 브라우저의 `beforeunload` 이벤트도 처리합니다. `enableBeforeUnload: false`로 브라우저 경고를 끄거나 `confirmOptions`로 앱 내 확인창을 설정할 수 있습니다.

## 개발

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm demo:dev
pnpm demo:build
```
