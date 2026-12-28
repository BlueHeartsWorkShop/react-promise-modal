# 동작 방식

[README](../README.ko.md) · [English](./behavior.md)

## 외부 스토어

각 스토어는 모달 스택을 React 바깥에 보관합니다. `ModalRoot`와 `useModal`은 `useSyncExternalStore`로 구독하므로 컴포넌트, 이벤트 핸들러, 일반 모듈 어디에서든 모달을 열 수 있습니다.

- `getSnapshot()`은 오래된 항목이 앞에 오는 동결(frozen) 배열을 반환합니다. 스택이 바뀔 때만 참조가 바뀝니다.
- `getServerSnapshot()`은 항상 같은 빈 동결 배열을 반환합니다. 따라서 서버 렌더링과 최초 hydration에서는 다이얼로그가 렌더링되지 않습니다.
- 각 항목은 최대 한 번만 완료됩니다. 스택에 없는 ID에 대한 호출은 아무 일도 하지 않습니다.

`defaultModalStore`는 모듈 단위 싱글턴입니다. 그 상태가 서버 프로세스에 남으므로 서버 렌더링 중에는 모달을 열지 마세요.

## Top layer와 포커스

`ModalRoot`는 항목마다 `<dialog>` 하나를 렌더링하고 `showModal()`로 엽니다. 브라우저는 여는 순서대로 top layer에 쌓으므로 `z-index` 없이 가장 최근 다이얼로그가 위에 옵니다. 모달 다이얼로그가 열려 있는 동안 문서의 나머지 부분은 inert 상태입니다.

포커스 가두기와 포커스 복귀는 브라우저의 네이티브 동작입니다. 항목이 완료되면 React가 요소를 제거하기 전에 라이브러리가 `close()`를 호출하여 브라우저가 이전 포커스를 복원할 수 있게 합니다. 이전 요소가 사라졌다면 결과를 await한 뒤 직접 포커스를 옮기세요.

## `closedBy`

| 값 | Escape 등 닫기 요청 | 배경 클릭 |
| --- | --- | --- |
| `"any"` | 닫힘 | 닫힘 |
| `"closerequest"` (기본값) | 닫힘 | 무시 |
| `"none"` | 취소됨 | 무시 |

`"none"`이면 라이브러리가 다이얼로그의 `cancel` 이벤트에서 `preventDefault()`를 호출합니다. 일부 브라우저는 중간에 사용자 상호작용 없이 닫기 요청이 반복되면 강제로 닫습니다. 이 경우에도 Promise는 완료되므로 dismiss 결과를 처리하세요.

### `closedby`를 지원하지 않는 브라우저의 폴백

일부 Safari 버전처럼 `HTMLDialogElement.prototype`에 `closedBy` 속성이 없으면 라이브러리가 배경 클릭 닫기를 흉내 냅니다. 다음 조건을 모두 만족할 때만 동작합니다.

- `closedBy`가 `"any"`이고 해당 스토어의 최상단 다이얼로그입니다.
- 주 버튼을 사용합니다.
- `pointerdown`과 `pointerup`이 **모두** 다이얼로그의 bounding rect 바깥에서 발생합니다.

텍스트 선택처럼 다이얼로그 안에서 시작해 배경에서 끝나는 드래그는 닫지 않습니다. `dialogProps.onPointerDown`이나 `onPointerUp`에서 `preventDefault()`를 호출해도 배경 클릭 닫기를 막는 것은 `closedby`를 네이티브로 지원하지 않는 폴백 브라우저에서만 동작합니다. 네이티브 `closedby`를 지원하는 브라우저에서 배경 클릭 닫기를 막으려면 `closedBy: "closerequest"`를 지정하세요.

### Dismiss 사유

| 발생 조건 | `ModalDismissReason` |
| --- | --- |
| Escape 등 닫기 요청 | `"escape"` |
| `closedBy: "any"`의 배경 클릭 (네이티브·폴백) | `"backdrop"` |
| `<form method="dialog">`, `dialog.close()`처럼 `cancel` 이벤트 없는 네이티브 닫기 | `"close"` |
| `modal.close()`, `modal.closeTop()`, 사유 없는 `dismiss()` | `"close"` |
| `modal.closeAll()` | `"closeAll"` |
| `ModalRoot` 또는 `useUnsavedChangesPrompt` 훅 언마운트 | `"unmount"` |

`closedby`를 네이티브로 지원하는 브라우저는 배경 클릭을 닫기 요청으로 처리합니다. `ModalDialog`가 다이얼로그 바깥에서 시작한 포인터를 추적하므로 배경 클릭은 `"backdrop"`, Escape는 `"escape"`, `<form method="dialog">`나 `dialog.close()`는 `"close"`로 보고됩니다.

## 스크롤 억제

선택적 CSS는 다음을 설정합니다. CSS를 사용하지 않으면 같은 규칙을 직접 추가하세요.

```css
dialog[data-rpm-dialog]:modal {
  overscroll-behavior: contain;
}

dialog[data-rpm-dialog]::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
}
```

다이얼로그 뒤 페이지로 스크롤이 전파되는 것을 제한합니다. 넘치지 않는 요소의 `overscroll-behavior` 지원은 브라우저마다 다르므로 페이지 스크롤 잠금을 보장하지는 않습니다.

## 파괴적 작업 확인

`destructive: true`이면 기본 확인 창은 취소 버튼에 포커스를 두므로 곧바로 Enter를 눌러도 파괴적 작업이 실행되지 않습니다. 그 외에는 확인 버튼에 포커스를 둡니다. 알림 창은 유일한 버튼에, 입력 창은 입력 필드에 포커스를 둡니다. `alert`와 파괴적 `confirm`은 기본으로 `role="alertdialog"`를 사용합니다(`dialogProps.role`로 재정의 가능).

커스텀 렌더러에서는 React의 `autoFocus` prop만으로는 네이티브 `<dialog>` 안에서 안정적으로 동작하지 않습니다. React가 `showModal()`로 다이얼로그가 열리기 전 마운트 시점에 `.focus()`를 호출하기 때문입니다. 대신 `data-rpm-autofocus=""`(`ModalDialog`가 `showModal()` 직후 포커스함)를 추가하거나 ref로 네이티브 `autofocus` 속성을 설정하세요.

## 에러 바운더리와 Suspense

모달 내부에서 발생한 렌더 오류는 다이얼로그별 에러 바운더리가 잡습니다. 나머지 React 트리를 중단시키는 대신 해당 모달이 닫히며 Promise가 해당 오류로 깔끔하게 거부됩니다.

각 다이얼로그는 콘텐츠를 `<Suspense>` 경계로도 감쌉니다. 모달 콘텐츠가 `React.lazy`나 `use()`로 suspend될 때 보여줄 폴백을 `ModalRoot`의 `suspenseFallback` prop(기본값 `null`)으로 지정할 수 있습니다.

## StrictMode와 언마운트

개발 환경의 React StrictMode는 effect를 실행하고 정리한 뒤 다시 실행합니다. 다이얼로그는 닫혔다가 다시 열리며 대기 중인 Promise는 그대로 유지됩니다.

`ModalRoot`가 실제로 언마운트되면 대기 중인 항목은 마이크로태스크에서 `"unmount"` 사유로 dismiss됩니다. 각 항목은 자신의 dismiss 정책을 따릅니다. 즉 dismiss 값으로 이행하거나, `rejectOnDismiss`가 true이면 거부합니다. 라우트 변경으로 언마운트되지 않도록 루트를 트리 상위에 마운트하세요. `useUnsavedChangesPrompt`에서 `when`이 `true`에서 `false`로 바뀔 때도 진행 중인 활성 프롬프트가 자동으로 닫힙니다.
