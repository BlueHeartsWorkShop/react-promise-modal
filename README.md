# react-promise-modal

Promise-based, headless modals for React 18 and later. The package uses native `<dialog>` and has no runtime dependencies beyond its React peers.

[한국어 문서](./README.ko.md)

```sh
pnpm add react-promise-modal
```

Mount one `ModalRoot` per store. Import the optional stylesheet for the built-in presentation.

```tsx
import { modal, ModalRoot } from 'react-promise-modal'
import 'react-promise-modal/styles.css'

export function App() {
  async function askToDelete() {
    const confirmed = await modal.confirm({
      title: 'Delete draft?',
      description: 'Your local draft will be removed.',
      confirmLabel: 'Delete',
      destructive: true,
    })
    if (confirmed) await modal.alert('Draft deleted.')
  }

  return (
    <>
      <button onClick={askToDelete}>Delete draft</button>
      <ModalRoot />
    </>
  )
}
```

## Controllers

Use `modal` for the default store. Use `useModal()` for the nearest provider's controller plus `stack`, `isOpen`, and `count`. For isolated stacks, create a store with `createModalStore()` and give it to `<ModalProvider store={store}>` or `<ModalRoot store={store} />`. Pass a store to `useModal(store)` to override context.

| Method | Result |
| --- | --- |
| `open<T>(render, options?)` | A typed modal promise |
| `confirm(optionsOrDescription?)` | `true` on confirmation, `false` on cancellation or dismissal |
| `alert(optionsOrDescription?)` | `undefined` on acknowledgment or dismissal |
| `prompt(optionsOrDescription?)` | The submitted string, or `null` on cancellation or dismissal |
| `close(id)` / `closeTop()` / `closeAll()` | Dismiss the specified dialog, top dialog, or current stack |

Custom content receives `resolve`, `reject`, `close(value?)`, `dismiss(reason?)`, `titleId`, `descriptionId`, `isTop`, `index`, and `id`. Place `titleId` on a visible heading or set `ariaLabel` or `ariaLabelledBy` in the open options.

```tsx
const choice = modal.open<'review' | 'skip'>(({ titleId, resolve }) => (
  <div>
    <h1 id={titleId}>Review this change?</h1>
    <button onClick={() => resolve('review')}>Review</button>
    <button onClick={() => resolve('skip')}>Skip</button>
  </div>
), { dismissValue: 'skip', closedBy: 'any' })

console.log(choice.id, await choice)
```

Use `resolve(value)` or `close(value)` to fulfill the promise. Use `reject(reason)` to reject it directly. Dismissal by the browser, controller, `promise.close(reason?)`, or `dismiss(reason?)` resolves with `dismissValue` (defaults to `undefined`). Set `rejectOnDismiss: true` to receive a `ModalDismissError` with a `reason` and `modalId`. Active modal IDs must be unique within a store.

## Native behavior and renderers

`closedBy` defaults to `closerequest` (Escape and other platform close requests). Use `any` to add backdrop dismissal or `none` to require an explicit action. Native focus and modality come from `showModal()`.

Use `renderConfirm`, `renderAlert`, and `renderPrompt` on `ModalRoot` to replace the built-in components. Each renderer receives the original `options` and the typed render controls. Attach `titleId` and `descriptionId` to the corresponding content when using the default accessible labels. You can style the built-ins through the `data-rpm-*` attributes.

## Unsaved changes

`useUnsavedChangesPrompt(isDirty)` returns `isBlocked`, `confirmLeave()`, and `guard(action)`. Call `guard` around client-side navigation to run the action only after confirmation. The hook also registers a browser `beforeunload` handler while dirty. Pass `{ enableBeforeUnload: false }` to disable that handler or `{ confirmOptions: { ... } }` to customize the in-app dialog.

## Development

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm demo:dev
pnpm demo:build
```
