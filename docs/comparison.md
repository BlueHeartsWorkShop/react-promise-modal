# Comparison

[README](../README.md) · [한국어](./comparison.ko.md)

These tools solve overlapping but different problems. Check each project's current documentation and npm page before deciding.

> Package versions, runtime dependency counts, and bundle sizes below are a **snapshot as of Dec 2026; check npm for latest**.

## At-a-glance comparison

| Feature | `@blueheartsworkshop/react-promise-modal` | `@ebay/nice-modal-react` | `react-confirm` / `react-modal-promise` | `@radix-ui/react-dialog` / `@headlessui/react` | `sweetalert2` | `react-modal` | `window.*` / manual `useState` + `<dialog>` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **API style** | Imperative `await` Promise | Imperative `show()` / `hide()` Promise + ID registry | Imperative Promise wrapper (`createConfirmation` / `create`) | Declarative JSX (state-driven) | Imperative `Swal.fire()` Promise | Declarative JSX (`isOpen` prop) | Sync blocking (`window.*`) or manual state |
| **Dialog primitive** | Native `<dialog>` top layer | BYO dialog component | BYO dialog component | Portal + ARIA headless primitive | Framework-agnostic DOM overlay | Portal (`setAppElement`) | Browser UI or manual `<dialog>` |
| **Built-in `confirm` / `alert` / `prompt`** | Yes (replaceable renderers) | No (BYO UI) | Helper wrapper only (BYO UI) | No | Yes (rich built-in themes/icons/inputs) | No | Browser-native only (`window.*`) |
| **Typed `open<T>` / `rejectOnDismiss`** | Yes (`dismissValue`, `rejectOnDismiss`, `ModalDismissError`) | Manual resolve/reject | Manual | N/A | Partial (result object) | N/A | Manual |
| **Stacked modals & focus** | Yes (native top-layer stack & browser focus restoration) | Delegated to BYO dialog | Manual | Supported via nested portals | Single active popup by default | Manual | Manual |
| **Per-modal `ErrorBoundary` & `<Suspense>`** | Yes | No | No | No | No (outside React tree) | No | Manual |
| **Unsaved changes guard** | Yes (`useUnsavedChangesPrompt`) | No | No | No | No | No | Manual (`beforeunload`) |
| **Exit animations** | No (unmounts immediately on settle) | Yes (keep mounted while animating) | Depends on BYO dialog | Yes | Yes | Via CSS/CSSTransition | Manual |
| **Runtime dependencies** | 0 (`~5.9 KB` ESM gzip, `styles.css` `~0.8 KB` gzip) | 0 | 0 | 14 (Radix) / 5 (Headless UI) | 0 (`~1.26 MB` unpacked) | 4 | 0 |
| **React 18+ / `'use client'`** | React >=18, `'use client'` banner | React >16.8 | React >=18 / >=16.8 | Yes | Framework-agnostic (needs adapter for JSX) | React >=0.14 | Yes |

## Project-by-project comparison

### `@ebay/nice-modal-react` (`v1.2.13`)

nice-modal manages the lifecycle of modal components from your existing UI library. You register modals by ID, call `show()` and `hide()` with arguments, and await the returned Promise.

- **Choose `@ebay/nice-modal-react`** when you already have dialog components (MUI, Ant Design, shadcn/ui, etc.), want an ID-based modal registry, or need to keep a modal mounted while it plays an exit animation.
- **Choose `@blueheartsworkshop/react-promise-modal`** when you want native `<dialog>` top-layer behavior, built-in `confirm`/`alert`/`prompt`, per-modal error/suspense boundaries, and zero extra dialog wrapper components.

### `react-confirm` (`v0.5.0`) and `react-modal-promise` (`v1.0.2`)

Both are lightweight, zero-dependency helpers that turn user-supplied React dialog components into Promise-returning functions (e.g., `createConfirmation` or `create`).

- **Choose `react-confirm` or `react-modal-promise`** when you prefer a minimal wrapper around your own modal component and want to fully own the dialog primitive, focus management, stack, and error handling.
- **Choose `@blueheartsworkshop/react-promise-modal`** when you want those foundations built in—native `<dialog>` stacking, focus restoration, Escape/backdrop `closedBy` handling, built-in `confirm`/`alert`/`prompt`, and typed dismissal policies—without assembling them per project.

### `@radix-ui/react-dialog` (`v1.3.8`) and `@headlessui/react` (`v2.2.10`)

These provide declarative, headless JSX dialog primitives with portals, focus traps, ARIA wiring, and exit transition support.

- **Choose Radix Dialog or Headless UI** when dialogs are driven by component state, when you need their composition model or exit transitions, or when your design system is already built on them.
- **Choose `@blueheartsworkshop/react-promise-modal`** when your calling code needs to `await` a user decision directly in an event handler, or when you want zero runtime dependencies instead of Radix (14 deps) or Headless UI (5 deps).

> **Nesting warning:** Do not nest portal-based modal dialogs inside this library's dialogs, or the other way around, without testing. Portals often render into `document.body`, which sits below the native top layer and is inert while a modal `<dialog>` is open.

### `sweetalert2` (`v11.26.40`, + `sweetalert2-react-content`)

SweetAlert2 is a popular framework-agnostic DOM popup library with an imperative `Swal.fire()` Promise API and rich built-in icons, themes, timers, and input widgets.

- **Choose SweetAlert2** when you want drop-in styled popups with icons, timers, progress bars, or rich presets out of the box—or when you share dialog code across non-React pages.
- **Choose `@blueheartsworkshop/react-promise-modal`** when you want dialogs rendered inside the React tree (inheriting React Context and Error Boundaries), native `<dialog>` modality, a smaller footprint (instead of `~1.26 MB` unpacked), and unopinionated headless styling without overriding SweetAlert2's CSS. Using React JSX inside SweetAlert2 requires the `sweetalert2-react-content` adapter and still lives outside your React component tree.

### `react-modal` (`v3.16.3`)

`react-modal` is a long-standing declarative portal modal component controlled with an `isOpen` prop and `setAppElement()` for ARIA hiding.

- **Choose `react-modal`** when maintaining an existing codebase built on it or supporting legacy React versions (`>=0.14`).
- **Choose `@blueheartsworkshop/react-promise-modal`** for new React 18+ projects where you want native `<dialog>` (no `setAppElement` boilerplate), an imperative Promise API, built-in `confirm`/`alert`/`prompt`, and zero runtime dependencies (vs. 4 deps).

### Native `window.confirm`, `alert`, `prompt` and manual `useState` + `<dialog>`

| | Browser dialogs (`window.*`) | Manual `useState` + `<dialog>` | `@blueheartsworkshop/react-promise-modal` |
| --- | --- | --- | --- |
| Setup | None | No install; write state & ref plumbing | Install and mount `ModalRoot` |
| Call style | Synchronous, blocks the main thread | State-driven unless you build Promise plumbing | `await` a typed Promise |
| Styling and labels | Controlled by the browser | Controlled by you | Controlled by you (optional CSS) |
| Stack, focus, `closedBy` | Single browser dialog | Build and maintain yourself | Built in |
| Custom content & validation | No | Yes | Yes |

- **Choose browser dialogs** for quick internal tools and prototypes. Because they block, the next line runs only after the user answers.
- **Choose manual `useState` + `<dialog>`** when you only need one simple declarative modal in the entire app and want zero extra dependencies.
- **Choose `@blueheartsworkshop/react-promise-modal`** once you start rewriting the same Promise wrapper, stack state, focus restoration, backdrop click fallback, and `beforeunload` guard across features. Neither this library nor custom dialogs replace the browser's own unload prompt, which `useUnsavedChangesPrompt` triggers through `beforeunload`.

## Quick API mapping (migration guide)

Common patterns when moving from `window.*`, `sweetalert2`, or `@ebay/nice-modal-react`:

| Operation | `window.*` | `sweetalert2` | `@ebay/nice-modal-react` | `@blueheartsworkshop/react-promise-modal` |
| --- | --- | --- | --- | --- |
| Confirm dialog | `if (window.confirm('Delete?'))` | `const { isConfirmed } = await Swal.fire({ text: 'Delete?', showCancelButton: true })` | `const ok = await NiceModal.show(ConfirmModal, { message: 'Delete?' })` | `if (await modal.confirm('Delete?'))` |
| Alert dialog | `window.alert('Saved')` | `await Swal.fire('Saved')` | `await NiceModal.show(AlertModal, { message: 'Saved' })` | `await modal.alert('Saved')` |
| Text prompt | `const name = window.prompt('Name?')` | `const { value } = await Swal.fire({ input: 'text', title: 'Name?' })` | `const name = await NiceModal.show(PromptModal, { title: 'Name?' })` | `const name = await modal.prompt({ title: 'Name?' })` |
| Custom typed modal | N/A | N/A (DOM / adapter) | `const res = await NiceModal.show(MyModal, props)` | `const res = await modal.open<Result>(({ resolve }) => <MyContent onDone={resolve} />)` |
| Handle dismissal | `false` / `null` | `result.isDismissed` / `result.dismiss` | `modal.reject()` / `modal.remove()` | `{ dismissValue: 'cancel' }` or `{ rejectOnDismiss: true }` (`ModalDismissError`) |
| Close specific / top / all | N/A | `Swal.close()` | `NiceModal.hide(id)` / `NiceModal.remove(id)` | `p.close()`, `modal.close(id)`, `modal.closeTop()`, `modal.closeAll()` |

## Limits of this library

- No built-in exit animation. An entry is unmounted as soon as its Promise settles.
- Modal dialogs only. It does not manage non-modal popovers, drawers, or toasts.
- Requires React 18+ and a browser with native `HTMLDialogElement.showModal()`.
- Third-party overlays appended to `document.body`, such as some select menus and toasts, render behind an open native top-layer `<dialog>`. Render them inside the dialog instead.
- Modal state lives strictly in memory. It is not restored after a reload and is not tied to the URL.
