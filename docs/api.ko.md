# API 레퍼런스

[README](../README.ko.md) · [English](./api.md)

`@blueheartsworkshop/react-promise-modal`에서 값과 타입을 가져옵니다. 선택적 CSS는 `@blueheartsworkshop/react-promise-modal/styles.css`에서 가져옵니다.

## 컴포넌트, 스토어, 훅

| 내보내기 | 동작 |
| --- | --- |
| `ModalRoot(props: ModalRootProps)` | 스택 항목마다 네이티브 다이얼로그를 렌더링합니다. 스토어마다 루트를 하나 마운트합니다. |
| `ModalProvider(props: ModalProviderProps)` | 하위 컴포넌트에 스토어를 전달합니다. 필수 prop은 `store: ModalStore`, 선택 prop은 `children?: ReactNode`입니다. |
| `ModalStoreContext: Context<ModalStore>` | 프로바이더, 루트, 훅이 사용하는 컨텍스트입니다. 기본값은 `defaultModalStore`입니다. |
| `createModalStore(): ModalStore` | 비어 있는 새 스택과 독립적인 구독을 생성합니다. |
| `defaultModalStore: ModalStore` | 프로바이더가 없을 때 사용하는 모듈 단위 공유 스토어입니다. |
| `modal` | `defaultModalStore`의 `open`, `confirm`, `alert`, `prompt`, `close`, `closeTop`, `closeAll`을 제공하는 명령형 객체입니다. |
| `useModal(storeOverride?: ModalStore)` | 지정한 스토어 또는 컨텍스트 스토어의 일곱 메서드와 `stack: readonly ModalEntry[]`, `isOpen: boolean`, `count: number`를 반환합니다. |

### `ModalRootProps`

모든 prop은 선택 사항입니다.

| 필드 | 타입 | 기본값과 동작 |
| --- | --- | --- |
| `store` | `ModalStore` | 컨텍스트 스토어. |
| `className` | `string` | 생략. 각 네이티브 다이얼로그에 적용합니다. |
| `renderConfirm` | `(props: BuiltInConfirmRenderProps) => ReactNode` | 기본 확인 콘텐츠. 컴포넌트 타입이 아닌 일반 렌더 콜백이므로 훅을 쓰려면 `(props) => <MyConfirm {...props} />`처럼 컴포넌트를 반환하세요. |
| `renderAlert` | `(props: BuiltInAlertRenderProps) => ReactNode` | 기본 알림 콘텐츠. 컴포넌트 타입이 아닌 일반 렌더 콜백이므로 훅을 쓰려면 `(props) => <MyAlert {...props} />`처럼 컴포넌트를 반환하세요. |
| `renderPrompt` | `(props: BuiltInPromptRenderProps) => ReactNode` | 기본 입력 폼. 컴포넌트 타입이 아닌 일반 렌더 콜백이므로 훅을 쓰려면 `(props) => <MyPrompt {...props} />`처럼 컴포넌트를 반환하세요. |
| `suspenseFallback` | `ReactNode` | `null`. 모달 콘텐츠가 `<Suspense>` 안에서 suspend될 때 표시할 폴백입니다. |

## `ModalStore`

| 시그니처 | 동작 |
| --- | --- |
| `subscribe(listener: () => void): () => void` | 스냅샷 리스너를 등록하고 해제 함수를 반환합니다. |
| `getSnapshot(): readonly ModalEntry[]` | 현재 스택을 오래된 항목부터 반환합니다. 변경 전까지 배열 참조는 동일합니다. |
| `getServerSnapshot(): readonly ModalEntry[]` | SSR과 초기 hydration에 사용하는 동일한 빈 스택입니다. |
| `open<T>(render: (props: ModalRenderProps<T>) => ReactNode, options?: ModalOpenOptions<T>): ModalPromise<T \| undefined>` | 커스텀 콘텐츠를 추가합니다. 옵션 기본값은 빈 객체입니다. `rejectOnDismiss: true`를 지정하면 `ModalPromise<T>`를, `dismissValue: D`를 지정하면 `ModalPromise<T \| D>`를, 그렇지 않으면 `ModalPromise<T \| undefined>`를 반환합니다. |
| `confirm(options?: ConfirmOptions \| string): ModalPromise<boolean>` | 확인 시 `true`, 취소나 닫기 시 `false`로 이행합니다. |
| `alert(options?: AlertOptions \| string): ModalPromise<void>` | 확인하거나 닫으면 `undefined`로 이행합니다. |
| `prompt(options?: PromptOptions \| string): ModalPromise<string \| null>` | 제출한 문자열로 이행합니다. 취소하거나 닫으면 `null`입니다. |
| `close(id: ModalId): void` | 사유 `"close"`로 한 항목을 닫습니다. |
| `closeTop(): void` | 사유 `"close"`로 가장 최근 항목을 닫습니다. |
| `closeAll(): void` | 사유 `"closeAll"`로 현재 스택을 최근 항목부터 닫습니다. 모든 닫기 처리 후 콜백 오류를 `AggregateError`로 알립니다. |
| `resolve<T>(id: ModalId, value: T): void` | 지정한 대기 중 Promise를 이행합니다. 호출자가 값의 타입을 맞춰야 합니다. |
| `reject(id: ModalId, reason?: unknown): void` | 지정한 대기 중 Promise를 거부합니다. |
| `dismiss(id: ModalId, reason?: ModalDismissReason): void` | 항목의 닫기 정책을 적용합니다. 기본 사유는 `"close"`입니다. |

없는 ID나 빈 스택을 대상으로 하는 종료 동작은 아무 효과가 없습니다. 각 항목은 최대 한 번 완료됩니다.

### `ModalPromise<T>`

`Promise<T>`에 읽기 전용 `id: ModalId`와 `close(reason?: ModalDismissReason): void`가 추가됩니다. 이 `close`는 React 바깥에서도 해당 항목을 닫습니다. 항목이 이미 완료되었다면 아무 효과가 없습니다.

### `ModalOpenOptions<T>`

모든 필드는 선택 사항입니다.

| 필드 | 타입 | 기본값과 동작 |
| --- | --- | --- |
| `id` | `ModalId` | `rpm-<number>` 형식으로 생성합니다. 열려 있는 ID를 중복 지정하면 즉시 예외가 발생합니다. |
| `closedBy` | `ClosedBy` | `"closerequest"`. |
| `dismissValue` | `T` | 런타임에서 `undefined`. `T`에 포함하거나 기본 반환값을 지정하세요. |
| `rejectOnDismiss` | `boolean` | `false`. `true`이면 닫을 때 `ModalDismissError`로 거부합니다. |
| `ariaLabel` | `string` | 생략. `aria-labelledby`보다 우선합니다. |
| `ariaLabelledBy` | `string` | `dialogProps["aria-labelledby"]`, 생성된 `titleId` 순으로 대체합니다. |
| `ariaDescribedBy` | `string` | `dialogProps["aria-describedby"]`, 설명이 있는 기본 렌더러의 설명 ID 순으로 대체합니다. |
| `className` | `string` | 생략. 루트 및 `dialogProps` 클래스와 합칩니다. |
| `dialogProps` | `Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" \| "children" \| "onClose" \| "onCancel">` | 생략. 네이티브 다이얼로그의 속성입니다. 라이브러리가 close와 cancel 핸들러를 관리합니다. `alert`와 파괴적 `confirm`은 기본으로 `role="alertdialog"`를 사용하며 `dialogProps.role`로 재정의할 수 있습니다. |
| `onDismiss` | `(reason: ModalDismissReason) => void` | 생략. 닫기로 Promise가 완료된 뒤 호출합니다. |

커스텀 모달 설명은 `ariaDescribedBy`와 같은 ID를 가진 요소를 연결하거나 `dialogProps["aria-describedby"]`로 지정합니다. 이름은 `ariaLabel`을 지정하거나 제공된 `titleId`를 헤딩에 붙입니다.

### `ModalRenderProps<T>`

| 필드 | 타입 | 동작 |
| --- | --- | --- |
| `id` | `ModalId` | 현재 항목 ID. |
| `resolve` | `(value: T) => void` | Promise를 이행하고 항목을 제거합니다. |
| `reject` | `(reason?: unknown) => void` | Promise를 거부하고 항목을 제거합니다. |
| `close` | `(value?: T) => void` | 인자 없이 `close()`를 호출하면 `dismiss('close')`로 라우팅되어 `dismissValue`와 `rejectOnDismiss`를 따릅니다. `close(value)`로 호출하면 `value`로 이행합니다. |
| `dismiss` | `(reason?: ModalDismissReason) => void` | 닫기 정책을 적용합니다. 기본 사유는 `"close"`입니다. |
| `isTop` | `boolean` | 이 스토어의 마지막 항목이면 `true`. |
| `index` | `number` | 가장 오래된 항목부터 세는 0 기반 위치. |
| `titleId` | `string` | 접근 가능한 제목에 붙일 생성 ID. |
| `descriptionId` | `string` | 설명에 붙일 생성 ID. 커스텀 모달에서는 명시적으로 연결해야 합니다. |

렌더 콜백은 React 렌더링 중 실행됩니다. 훅이나 로컬 상태가 필요하면 콜백에서 React 컴포넌트를 반환하세요. 모달 내부에서 발생한 렌더 오류는 다이얼로그별 에러 바운더리가 잡아 해당 모달의 Promise를 깔끔하게 거부합니다.

## 기본 모달 옵션과 렌더러 props

`ConfirmOptions`, `AlertOptions`, `PromptOptions`는 다음 선택 필드를 공통으로 제공합니다.

| 필드 | 타입 | 기본값과 동작 |
| --- | --- | --- |
| `title` | `ReactNode` | 아래 표의 종류별 기본 제목. |
| `description` | `ReactNode` | 생략. 문자열 인자로 이 필드를 지정할 수 있습니다. |
| `confirmLabel` | `string` | 아래 표의 종류별 기본 버튼 이름. |
| `closedBy` | `ClosedBy` | `"closerequest"`. |
| `className` | `string` | 생략. 루트 클래스에 추가합니다. |
| `dialogProps` | `Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" \| "children" \| "onClose" \| "onCancel">` | 생략. 네이티브 다이얼로그의 속성입니다(`role`, `className`, 이벤트 핸들러 등 재정의 가능). 라이브러리가 close와 cancel 핸들러를 관리합니다. |
| `ariaLabel` | `string` | 생략. 제목을 접근 가능한 이름으로 사용합니다. |

| 옵션 | 기본 제목 | 확인 버튼 | 추가 옵션 |
| --- | --- | --- | --- |
| `ConfirmOptions` | `"Confirm"` | `"Confirm"` | `cancelLabel?: string`의 기본값은 `"Cancel"`입니다. `destructive?: boolean`의 기본값은 `false`이며, `true`이면 취소에 포커스를 두고 확인 버튼에 danger 변형을 적용합니다. |
| `AlertOptions` | `"Alert"` | `"OK"` | 없음. |
| `PromptOptions` | `"Prompt"` | `"OK"` | `cancelLabel?: string`의 기본값은 `"Cancel"`입니다. 입력 옵션은 아래와 같습니다. |

| 필드 | 타입 | 기본값과 동작 |
| --- | --- | --- |
| `defaultValue` | `string` | 초기 렌더링 시 `""`. |
| `placeholder` | `string` | 생략. |
| `inputLabel` | `string` | `"Value"`. |
| `inputType` | `'text' \| 'email' \| 'password' \| 'search' \| 'tel' \| 'url' \| 'number'` | `"text"`. |
| `validate` | `(value: string) => string \| null \| undefined` | 생략. 비어 있지 않은 메시지를 반환하면 다이얼로그가 열린 상태로 입력 필드에 포커스를 되돌리고 오류를 알립니다. 빈 문자열, `null`, `undefined`는 제출을 허용합니다. |

| 타입 | 구성 |
| --- | --- |
| `BuiltInConfirmRenderProps` | `ModalRenderProps<boolean>` + `options: ConfirmOptions`. |
| `BuiltInAlertRenderProps` | `ModalRenderProps<void>` + `options: AlertOptions`. |
| `BuiltInPromptRenderProps` | `ModalRenderProps<string \| null>` + `options: PromptOptions`. |

## 스택 항목과 닫기 타입

다음 타입은 스토어의 ID, 스냅샷, 닫기 정책을 정의합니다. `ModalContent<T>`는 소스의 타입 모듈에서 내보내며 `ModalEntry<T>`가 사용합니다. 패키지 루트는 사용자에게 `ModalEntry<T>`를 제공합니다.

| 타입 또는 생성자 | 구성과 동작 |
| --- | --- |
| `ModalId` | 한 스토어에서 열린 항목 사이에 고유한 `string`. |
| `ClosedBy` | `"any" \| "closerequest" \| "none"`. 각각 닫기 요청 및 배경 클릭, 닫기 요청만, 명시적인 동작만 허용합니다. |
| `ModalDismissReason` | `"backdrop" \| "escape" \| "close" \| "closeAll" \| "unmount"`. |
| `ModalDismissError(reason: ModalDismissReason, modalId: ModalId)` | `Error`를 확장합니다. 이름은 `"ModalDismissError"`이며 읽기 전용 `reason`과 `modalId`를 제공합니다. |
| `ModalKind` | `"custom" \| "confirm" \| "alert" \| "prompt"`. |
| `ModalContent<T>` | `kind`로 구분하는 유니온. 커스텀 항목은 `render: (props: ModalRenderProps<T>) => ReactNode`를, 나머지는 종류에 맞는 `options`를 가집니다. |
| `ModalEntry<T = unknown>` | `ModalContent<T>`에 읽기 전용 `id: ModalId`, `key: number`(렌더 식별자), `dialogOptions: ModalOpenOptions<T>`를 추가한 타입. |

## `useUnsavedChangesPrompt`

```ts
function useUnsavedChangesPrompt(when: boolean, options?: UnsavedChangesPromptOptions): {
  isBlocked: boolean
  confirmLeave: () => Promise<boolean>
  guard: <T>(action: () => T | Promise<T>) => Promise<T | undefined>
}
```

컨텍스트 스토어를 사용합니다. `isBlocked`는 `when`과 같습니다. 변경 사항이 없으면 `confirmLeave()`는 즉시 `true`로 이행되고, 변경 사항이 있으면 확인을 기다립니다. 같은 훅 인스턴스에서 이미 확인 창이 열려 있을 때 `confirmLeave()`나 `guard()`를 다시 호출하면 중복 모달을 쌓지 않고 진행 중인 프롬프트 결과를 공유합니다. 프롬프트가 열린 상태에서 `when`이 `true`에서 `false`로 바뀌면 활성 프롬프트가 자동으로 닫힙니다. 훅이 언마운트되면 활성 프롬프트를 `"unmount"` 사유로 닫고 `false`로 이행합니다(`guard`는 동작을 실행하지 않습니다). `guard`는 허용된 경우에만 동작을 실행하고 거절하면 `undefined`로 이행됩니다. 동작의 오류는 호출자에게 전달됩니다.

### `UnsavedChangesPromptOptions`

| 필드 | 타입 | 기본값과 동작 |
| --- | --- | --- |
| `enableBeforeUnload` | `boolean` | `true`. `when`이 참일 때만 브라우저 이탈 리스너를 등록합니다. |
| `confirmOptions` | `ConfirmOptions` | 기본 제목 `"Unsaved changes"`, 설명 `"You have unsaved changes. Are you sure you want to leave?"`, 버튼 `"Leave"`와 `"Stay"`, `destructive: true`를 재정의합니다. |

## 스타일링 속성

앞의 세 속성은 모든 다이얼로그에 붙습니다. 나머지 속성은 기본 렌더러가 해당 요소에 추가합니다.

| 속성 | 요소 또는 값 |
| --- | --- |
| `data-rpm-dialog` | 네이티브 다이얼로그 요소. |
| `data-rpm-top` | 스토어 안에서의 최상단 여부. `"true"` 또는 `"false"`. |
| `data-rpm-kind` | `"custom"`, `"confirm"`, `"alert"`, `"prompt"` 중 하나. |
| `data-rpm-content` | 기본 콘텐츠 래퍼 또는 입력 폼. |
| `data-rpm-header` | 제목과 선택적 설명 래퍼. |
| `data-rpm-title` | 생성된 제목 ID를 갖는 헤딩. |
| `data-rpm-description` | 생성된 설명 ID를 갖는 선택적 설명. |
| `data-rpm-body` | 입력 다이얼로그의 입력 및 유효성 검사 래퍼. |
| `data-rpm-input` | 입력 다이얼로그의 입력 요소. |
| `data-rpm-error` | `role="alert"`가 있는 유효성 검사 메시지. |
| `data-rpm-actions` | 동작 버튼 그룹. |
| `data-rpm-button` | 동작 버튼. |
| `data-rpm-variant` | 버튼 변형 `"primary"`, `"secondary"`, `"danger"` 중 하나. |
| `data-rpm-autofocus` | `showModal()` 직후 포커스를 받을 커스텀 렌더러 요소(비활성·포커스 불가 후보는 건너뜀). |

선택적 스타일시트는 `dialog[data-rpm-dialog]`에 다음 변수를 정의합니다.

| 속성 | 라이트 | 다크 | 용도 |
| --- | --- | --- | --- |
| `--rpm-surface` | `#fff` | `#1d2430` | 다이얼로그와 컨트롤 배경 |
| `--rpm-text` | `#18202b` | `#f1f4f8` | 본문 글자 |
| `--rpm-border` | `#8b95a5` | `#64748b` | 다이얼로그와 컨트롤 테두리 |
| `--rpm-muted` | `#526071` | `#b3bfd0` | 설명 글자 |
| `--rpm-primary` | `#2555ad` | `#99bbff` | 주요 동작 배경과 테두리 |
| `--rpm-danger` | `#a32433` | `#ff9ba4` | 파괴적 동작과 입력 오류 |
| `--rpm-on-accent` | `#fff` | `#161c26` | 주요 및 파괴적 동작 버튼 글자 |
