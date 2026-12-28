# 커스터마이징

[README](../README.ko.md) · [English](./customizing.md)

## 헤드리스 렌더러

`ModalRoot`의 `renderConfirm`, `renderAlert`, `renderPrompt`로 기본 다이얼로그의 콘텐츠를 교체합니다. `<dialog>` 요소, 스택, dismiss 처리는 계속 라이브러리가 담당합니다.

```tsx
import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'

export function AppModalRoot() {
  return (
    <ModalRoot
      renderAlert={({ options, titleId, descriptionId, resolve }) => (
        <div className="panel">
          <h2 id={titleId}>{options.title ?? '알림'}</h2>
          {options.description != null && <div id={descriptionId}>{options.description}</div>}
          <button type="button" data-rpm-autofocus="" onClick={() => resolve()}>
            {options.confirmLabel ?? '확인'}
          </button>
        </div>
      )}
    />
  )
}
```

`renderConfirm`은 `boolean`, `renderAlert`은 `void`, `renderPrompt`는 `string | null`로 resolve합니다. 이 콜백들은 (`open`의 렌더 콜백과 마찬가지로) 일반 렌더 함수로 호출되므로 인라인 화살표 함수가 부모 리렌더 때 리마운트되지 않습니다. 훅과 로컬 상태는 `renderPrompt={MyPrompt}`처럼 함수에 직접 넣지 말고, 반환하는 컴포넌트 안에 두세요(`renderPrompt={(props) => <MyPrompt {...props} />}`).

커스텀 렌더러는 다음을 직접 책임집니다.

- 제목에 `titleId`를 지정하거나, 열 때 `ariaLabel`을 전달합니다.
- `options.description`이 있으면 설명에 `descriptionId`를 지정합니다.
- `data-rpm-autofocus=""`(또는 ref로 네이티브 `autofocus` 속성 설정)로 초기 포커스 대상을 정합니다. `options.destructive`가 true이면 안전한 동작을 선택하세요. React가 `showModal()`로 다이얼로그가 열리기 전 마운트 시점에 `.focus()`를 호출하기 때문에 React의 `autoFocus` prop만으로는 네이티브 `<dialog>` 안에서 안정적으로 동작하지 않습니다.
- 입력 창에서는 입력 상태를 관리하고 `options.validate`를 직접 호출합니다.

세 렌더러 전체 예제는 [예제](./examples.ko.md)를 참고하세요.

## 데이터 속성

`data-rpm-dialog`, `data-rpm-top`, `data-rpm-kind`는 모든 다이얼로그에 있습니다. `data-rpm-title`, `data-rpm-button` 같은 콘텐츠 속성은 기본 렌더러에만 있습니다. 전체 목록은 [API 레퍼런스](./api.ko.md#스타일링-속성)를 참고하세요.

```css
dialog[data-rpm-dialog][data-rpm-top='false'] {
  opacity: 0.6;
}

[data-rpm-dialog] [data-rpm-variant='danger'] {
  font-weight: 700;
}
```

## CSS 커스텀 속성

CSS를 import한 뒤에 `--rpm-*` 변수를 덮어쓰거나, 더 구체적인 선택자를 사용합니다.

```css
dialog.app-dialog[data-rpm-dialog] {
  --rpm-primary: light-dark(#6d28d9, #c4b5fd);
  --rpm-on-accent: light-dark(#fff, #1e1033);
}
```

```tsx
<ModalRoot className="app-dialog" />
```

## Tailwind CSS

CSS 파일은 선택 사항입니다. 사용하지 않는다면 `ModalRoot`의 클래스나 `className` 옵션으로 다이얼로그를 꾸밉니다.

```tsx
<ModalRoot className="m-auto rounded-xl p-6 backdrop:bg-black/50 data-[rpm-kind=alert]:max-w-sm" />
```

- 다이얼로그에 `flex`, `grid` 같은 display 유틸리티를 조건 없이 지정하지 마세요. `open:flex`를 사용합니다.
- Tailwind Preflight는 margin을 초기화해 네이티브 중앙 정렬이 사라집니다. `m-auto`를 추가하세요.
- Tailwind CSS v4에서는 레이어 없는 CSS가 유틸리티보다 우선합니다. CSS 파일과 유틸리티를 함께 쓰려면 레이어에 넣어 import하고, 아래처럼 중앙 정렬을 복원하세요.

```css
@import 'tailwindcss';
@import '@blueheartsworkshop/react-promise-modal/styles.css' layer(components);

dialog[data-rpm-dialog] {
  margin: auto;
}
```

## 다크 모드

CSS 파일은 다이얼로그에 `color-scheme: light dark`를 설정합니다. `light-dark()`를 지원하면 적용된 color scheme을 따르고, 구형 브라우저는 `prefers-color-scheme: dark` 미디어 쿼리로 폴백합니다.

시스템 설정 대신 앱의 테마 토글을 따르려면 더 구체적인 선택자로 `color-scheme`을 지정합니다.

```css
html[data-theme='light'] dialog[data-rpm-dialog] {
  color-scheme: light;
}

html[data-theme='dark'] dialog[data-rpm-dialog] {
  color-scheme: dark;
}
```

이 방식은 `light-dark()`에 의존합니다. 구형 브라우저에서도 수동 토글을 지원하려면 위 규칙에 `--rpm-*` 변수도 지정하세요.

## 독립 스토어

위젯, 마이크로 프런트엔드, 테스트에는 별도 스토어를 사용합니다. 그 스토어의 메서드는 해당 스택에만 영향을 줍니다.

```tsx
import { createModalStore, ModalProvider, ModalRoot, useModal } from '@blueheartsworkshop/react-promise-modal'

const editorModals = createModalStore()

function DeleteButton() {
  const { confirm } = useModal()
  return <button onClick={() => void confirm('이 레이어를 삭제할까요?')}>삭제</button>
}

export function Editor() {
  return (
    <ModalProvider store={editorModals}>
      <DeleteButton />
      <ModalRoot />
    </ModalProvider>
  )
}
```

전역 `modal` 객체는 항상 `defaultModalStore`를 대상으로 합니다. React 바깥에서는 `editorModals.confirm()`을 호출하세요. 스토어마다 `ModalRoot`를 마운트해야 합니다.
