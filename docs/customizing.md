# Customizing

[README](../README.md) · [한국어](./customizing.ko.md)

## Headless renderers

Replace the content of the built-in dialogs with `renderConfirm`, `renderAlert`, and `renderPrompt` on `ModalRoot`. The library still owns the `<dialog>` element, the stack, and dismissal.

```tsx
import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'

export function AppModalRoot() {
  return (
    <ModalRoot
      renderAlert={({ options, titleId, descriptionId, resolve }) => (
        <div className="panel">
          <h2 id={titleId}>{options.title ?? 'Notice'}</h2>
          {options.description != null && <div id={descriptionId}>{options.description}</div>}
          <button type="button" data-rpm-autofocus="" onClick={() => resolve()}>
            {options.confirmLabel ?? 'OK'}
          </button>
        </div>
      )}
    />
  )
}
```

`renderConfirm` resolves a `boolean`, `renderAlert` resolves `void`, and `renderPrompt` resolves `string | null`. These callbacks are invoked as plain render functions (just like `open`'s render callback) so inline arrow functions never remount on parent re-renders. Stateful hooks must live inside a returned component (`renderPrompt={(props) => <MyPrompt {...props} />}`), not directly inside a function passed as `renderPrompt={MyPrompt}`.

A custom renderer is responsible for the following.

- Put `titleId` on the title, or pass `ariaLabel` when opening.
- Put `descriptionId` on the description when `options.description` is set.
- Choose the initial focus target with `data-rpm-autofocus=""` (or a ref setting the native `autofocus` attribute), including the safe action when `options.destructive` is true. React’s `autoFocus` prop alone does not work reliably inside native `<dialog>` because React calls `.focus()` on mount before `showModal()` opens the dialog.
- In a prompt, keep the input state and call `options.validate` yourself.

See [Examples](./examples.md) for all three renderers.

## Data attributes

`data-rpm-dialog`, `data-rpm-top`, and `data-rpm-kind` are on every dialog. Content attributes such as `data-rpm-title` or `data-rpm-button` come from the built-in renderers only. The full list is in the [API reference](./api.md#styling-hooks).

```css
dialog[data-rpm-dialog][data-rpm-top='false'] {
  opacity: 0.6;
}

[data-rpm-dialog] [data-rpm-variant='danger'] {
  font-weight: 700;
}
```

## CSS custom properties

Override the `--rpm-*` variables after importing the stylesheet, or use a more specific selector.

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

The stylesheet is optional. Without it, style the dialog with classes on `ModalRoot` or in the `className` option.

```tsx
<ModalRoot className="m-auto rounded-xl p-6 backdrop:bg-black/50 data-[rpm-kind=alert]:max-w-sm" />
```

- Never put an unconditional display utility such as `flex` or `grid` on the dialog. Use `open:flex`.
- Tailwind Preflight resets margins, which removes native centering. Add `m-auto`.
- In Tailwind CSS v4, unlayered CSS beats utilities. If you use the stylesheet together with utilities, import it into a layer, and restore centering as shown.

```css
@import 'tailwindcss';
@import '@blueheartsworkshop/react-promise-modal/styles.css' layer(components);

dialog[data-rpm-dialog] {
  margin: auto;
}
```

## Dark mode

The stylesheet sets `color-scheme: light dark` on the dialog. Where `light-dark()` is supported, colors follow the used color scheme. Older browsers fall back to a `prefers-color-scheme: dark` media query.

To follow an app theme toggle instead of the system setting, set `color-scheme` with a more specific selector.

```css
html[data-theme='light'] dialog[data-rpm-dialog] {
  color-scheme: light;
}

html[data-theme='dark'] dialog[data-rpm-dialog] {
  color-scheme: dark;
}
```

This relies on `light-dark()`. To support older browsers with a manual toggle, set the `--rpm-*` variables in these rules too.

## Isolated stores

Use a separate store for a widget, a micro frontend, or a test. Methods on that store affect only its stack.

```tsx
import { createModalStore, ModalProvider, ModalRoot, useModal } from '@blueheartsworkshop/react-promise-modal'

const editorModals = createModalStore()

function DeleteButton() {
  const { confirm } = useModal()
  return <button onClick={() => void confirm('Delete this layer?')}>Delete</button>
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

The global `modal` object always targets `defaultModalStore`. Outside React, call `editorModals.confirm()`. Each store needs its own mounted `ModalRoot`.
