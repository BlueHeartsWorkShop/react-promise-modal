# Comparison

[README](../README.md) · [한국어](./comparison.ko.md)

These tools solve overlapping but different problems. Check each project's current documentation before deciding.

## `@ebay/nice-modal-react`

nice-modal manages the lifecycle of modal components from your UI library. You can register modals by ID, call `show` and `hide` with arguments, and await the result.

- Choose nice-modal when you already have a dialog component, want an ID registry, or need to keep a modal mounted while it animates out.
- Choose this library when you want native `<dialog>` behavior, built-in confirm, alert, and prompt, and no separate dialog component.

## Radix Dialog and Headless UI

These provide declarative dialog primitives that you compose in JSX, with their own focus management, portals, and accessibility work.

- Choose them when dialogs are driven by component state, when you need their composition model or exit transitions, or when your design system is already built on them.
- Choose this library when the calling code needs to `await` an answer.

Do not nest their modal dialogs inside this library's dialogs, or the other way around, without testing. Portals often render into `document.body`, which is below the native top layer and inert while a modal `<dialog>` is open.

## `window.confirm`, `alert`, and `prompt`

| | Browser dialogs | This library |
| --- | --- | --- |
| Setup | None | Install and mount `ModalRoot` |
| Call style | Synchronous, blocks the main thread | `await` a Promise |
| Styling and labels | Controlled by the browser | Controlled by you |
| Custom content and validation | No | Yes |

Browser dialogs are a reasonable choice for internal tools and prototypes. Because they block, the next line runs only after the user answers. With this library you must await the result, or the code continues immediately. Neither replaces the browser's own prompt on page unload, which `useUnsavedChangesPrompt` triggers through `beforeunload`.

## Limits of this library

- No built-in exit animation. An entry is removed as soon as it settles.
- Modal dialogs only. It does not manage non-modal popovers or toasts.
- Requires React 18+ and a browser with `showModal()`.
- Third-party overlays appended to `document.body`, such as some select menus and toasts, appear behind an open modal. Render them inside the dialog.
- Modal state is in memory. It is not restored after a reload and is not tied to the URL.
