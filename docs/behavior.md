# Behavior

[README](../README.md) · [한국어](./behavior.ko.md)

## External store

Each store keeps its modal stack outside React. `ModalRoot` and `useModal` subscribe with `useSyncExternalStore`, so you can open a modal from a component, an event handler, or a plain module.

- `getSnapshot()` returns a frozen array, oldest entry first. The reference changes only when the stack changes.
- `getServerSnapshot()` always returns the same frozen empty array. Server rendering and the initial hydration pass therefore render no dialogs.
- Each entry settles at most once. Calls for an ID that is no longer in the stack do nothing.

`defaultModalStore` is a module-level singleton. Do not open modals during server rendering, because that state would live in the server process.

## Top layer and focus

`ModalRoot` renders one `<dialog>` per entry and opens it with `showModal()`. The browser places each dialog in the top layer in opening order, so the newest one is on top without any `z-index`. The rest of the document is inert while a modal dialog is open.

Focus containment and focus return are native browser behavior. When an entry settles, the library calls `close()` before React removes the element, which lets the browser restore the previously focused element. If that element no longer exists, move focus yourself after awaiting the result.

## `closedBy`

| Value | Escape and other close requests | Backdrop click |
| --- | --- | --- |
| `"any"` | Dismisses | Dismisses |
| `"closerequest"` (default) | Dismisses | Ignored |
| `"none"` | Canceled | Ignored |

With `"none"`, the library calls `preventDefault()` on the dialog's `cancel` event. Some browsers still force a dialog closed after repeated close requests without user interaction in between. Such a close still settles the promise, so handle the dismissed result.

### Fallback for browsers without `closedby`

When `HTMLDialogElement.prototype` has no `closedBy` property, as in some Safari releases, the library emulates backdrop dismissal. It applies only when all of the following are true.

- `closedBy` is `"any"` and the dialog is the top entry of its store.
- The primary button is used.
- Both `pointerdown` and `pointerup` are outside the dialog's bounding rectangle.

A drag that starts inside the dialog, such as a text selection, and ends on the backdrop does not dismiss. Calling `preventDefault()` in your `dialogProps.onPointerDown` or `onPointerUp` only prevents backdrop dismissal in fallback browsers without native `closedby` support. In browsers with native `closedby` support, set `closedBy: "closerequest"` to prevent backdrop dismissal.

### Dismissal reasons

| Trigger | `ModalDismissReason` |
| --- | --- |
| Escape or another close request | `"escape"` |
| Backdrop click with `closedBy: "any"` (native or fallback) | `"backdrop"` |
| Native close without a `cancel` event, such as `<form method="dialog">` or `dialog.close()` | `"close"` |
| `modal.close()`, `modal.closeTop()`, `dismiss()` without a reason | `"close"` |
| `modal.closeAll()` | `"closeAll"` |
| `ModalRoot` or `useUnsavedChangesPrompt` hook unmounts | `"unmount"` |

Browsers with native `closedby` support treat a backdrop click as a close request. `ModalDialog` tracks pointers that start outside the dialog, so a backdrop dismissal is still reported as `"backdrop"`, Escape as `"escape"`, and `<form method="dialog">` or `dialog.close()` as `"close"`.

## Scroll containment

The optional stylesheet sets the following. Without it, add equivalent CSS yourself.

```css
dialog[data-rpm-dialog]:modal {
  overscroll-behavior: contain;
}

dialog[data-rpm-dialog]::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
}
```

This limits scroll chaining to the page behind the dialog. Support for `overscroll-behavior` on elements that do not overflow varies between browsers, so this is not a guaranteed page scroll lock.

## Destructive confirmations

With `destructive: true`, the built-in confirm focuses Cancel, so pressing Enter right away does not run the destructive action. Otherwise it focuses the confirm button. The alert focuses its only button and the prompt focuses its input. Both `alert` and destructive `confirm` default to `role="alertdialog"` (overridable via `dialogProps.role`).

For custom renderers, React’s `autoFocus` prop alone does not work reliably inside a native `<dialog>` because React calls `.focus()` on mount before `showModal()` opens the dialog. Instead, add `data-rpm-autofocus=""` (which `ModalDialog` focuses right after `showModal()`) or set the native `autofocus` attribute via a ref.

## Error boundaries and Suspense

A render error thrown inside a modal is caught by a per-dialog error boundary. The modal closes and its promise rejects cleanly with that error instead of crashing the rest of the React tree.

Each dialog also wraps its content in a `<Suspense>` boundary. Set `suspenseFallback` on `ModalRoot` (default `null`) to show a fallback while modal content suspends via `React.lazy` or `use()`.

## StrictMode and unmounting

In development, React StrictMode runs effects, cleans them up, and runs them again. The dialog is closed and reopened, and the pending promise is left untouched.

When a `ModalRoot` really unmounts, its pending entries are dismissed with reason `"unmount"` in a microtask. Each entry follows its own dismissal policy: it fulfills with the dismissal value, or rejects when `rejectOnDismiss` is true. Mount the root high in the tree so route changes do not unmount it. In `useUnsavedChangesPrompt`, changing `when` from `true` to `false` also dismisses an active in-flight prompt.
