# Troubleshooting

[README](../README.md) · [한국어](./troubleshooting.ko.md)

## Nothing opens and the promise stays pending

No `ModalRoot` is subscribed to the store. Mount one root per store.

```tsx
<ModalRoot />
```

With `createModalStore()`, check that the root receives the same store through `ModalProvider` or the `store` prop. The global `modal` object uses `defaultModalStore` only.

## A closed dialog is visible

CSS that sets `display` on every `dialog` overrides the browser's `display: none` for closed dialogs. Limit it to the open state.

```css
/* Avoid */
dialog { display: flex; }

/* Use */
dialog[open] { display: flex; }
```

## The dialog is not centered

A CSS reset such as Tailwind Preflight removed the native `margin: auto`.

```css
dialog[data-rpm-dialog] {
  margin: auto;
}
```

## Backdrop click does not close

The default `closedBy` is `"closerequest"`. Set `"any"` for backdrop dismissal.

```ts
await modal.confirm({ title: 'Continue?', closedBy: 'any' })
```

Browsers without native `closedby`, such as some Safari releases, use a [pointer fallback](./behavior.md#fallback-for-browsers-without-closedby). Both press and release must be outside the dialog, and only the top dialog responds.

## `showModal is not implemented` or `not a function` in jsdom

Add the mock from the [testing example](./examples.md#6-testing-with-vitest) to your test setup file.

## SSR and hydration

`ModalRoot` renders nothing on the server and during hydration. Open modals from event handlers or effects, not during render. A module-level store on the server can be shared between requests.

The built bundle includes a `'use client'` directive at the top, so `<ModalRoot />` can be rendered directly from a Next.js App Router Server Component.

Passing function props (`renderConfirm`, `renderAlert`, `renderPrompt`) or a custom `store` still requires your own Client Component wrapper, and `modal.*` calls must run in client code.

```tsx
'use client'

import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'

export function Modals() {
  return (
    <ModalRoot
      renderAlert={({ options, resolve }) => (
        <button type="button" data-rpm-autofocus="" onClick={() => resolve()}>
          {options.confirmLabel ?? 'OK'}
        </button>
      )}
    />
  )
}
```

## TypeScript rejects the `closedby` attribute

Some React type versions do not declare it. For library dialogs, use the `closedBy` option. For your own `<dialog>`, spread it.

```tsx
<dialog {...({ closedby: 'any' } as Record<string, unknown>)} />
```

## `A modal with id "..." is already open.`

`open` throws synchronously when you pass an `id` that is still active. Await or close the first entry, or omit `id`.

## Hooks fail inside the render callback

`open`'s render callback as well as `renderConfirm`, `renderAlert`, and `renderPrompt` on `ModalRoot` are called as plain render functions (not React component types) so inline arrow functions never remount on parent re-renders. Do not call hooks directly inside a function passed as `renderPrompt={MyPrompt}`. Return a component and call hooks inside it (`renderPrompt={(props) => <MyPrompt {...props} />}`), as in the [form example](./examples.md#1-typed-form-modal).

## A toast or dropdown appears behind the dialog

It is rendered outside the top layer. Render it inside the dialog content.
