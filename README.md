# @blueheartsworkshop/react-promise-modal

[![npm version](https://img.shields.io/npm/v/@blueheartsworkshop/react-promise-modal?label=npm)](https://www.npmjs.com/package/@blueheartsworkshop/react-promise-modal)
[![npm downloads](https://img.shields.io/npm/dm/@blueheartsworkshop/react-promise-modal?label=downloads)](https://www.npmjs.com/package/@blueheartsworkshop/react-promise-modal)
[![CI](https://img.shields.io/github/actions/workflow/status/BlueHeartsWorkShop/react-promise-modal/ci.yml?branch=main&label=CI)](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/.github/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/LICENSE)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Zero Runtime Deps](https://img.shields.io/badge/runtime%20dependencies-0-0d9488)
![React >=18](https://img.shields.io/badge/React-%3E%3D18-087ea4)

**[Live Demo](https://blueheartsworkshop.github.io/react-promise-modal/)** · [API Reference](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/api.md) · [Behavior](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/behavior.md) · [Customizing](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/customizing.md) · [Examples](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/examples.md) · [Comparison](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/comparison.md) · [Troubleshooting](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/troubleshooting.md) · [한국어](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/README.ko.md)

Await a dialog result directly in your React event handler. Use ready-made confirmations, alerts, and prompts or pass your own content to a typed modal stack built on native `<dialog>`.

- **Promise results.** Use `await` for confirmation, input, and typed custom results.
- **Native top layer.** Stack dialogs with `showModal()`, browser-managed focus, and configurable Escape and backdrop dismissal.
- **Headless rendering.** Replace built-in content or import the optional stylesheet and customize its CSS variables.
- **Unsaved changes.** Combine an in-app confirmation with the browser’s unload prompt.
- **React 18 and later.** TypeScript declarations for ESM and CommonJS, with React and React DOM as peer dependencies.

## Why React Promise Modal?

| Feature | @blueheartsworkshop/react-promise-modal | @ebay/nice-modal-react | Radix / Headless UI | SweetAlert2 | Manual `useState` + `<dialog>` |
| --- | --- | --- | --- | --- | --- |
| Calling model | Imperative `await` Promise (`open<T>`) | Imperative `show()` Promise + ID registry | Declarative JSX state | Imperative `Swal.fire()` Promise | App-owned state |
| Dialog primitive | Native `<dialog>` top layer + stack | BYO dialog component | Portal + ARIA primitive | DOM overlay (outside React tree) | Native `<dialog>` (manual stack) |
| Built-in helpers | `confirm`, `alert`, `prompt`, `useUnsavedChangesPrompt` | None (BYO UI) | None | Rich presets (icons, timers, inputs) | Build yourself |
| Runtime deps & size | 0 deps (`~5.9 KB` ESM gzip, optional `~0.8 KB` CSS) | 0 deps | 14 (Radix) / 5 (Headless UI) | 0 deps (`~1.26 MB` unpacked) | 0 deps |
| Exit animations / styling | No exit animation; headless + optional CSS | Keep mounted for exit; BYO styles | Exit transitions; headless | Built-in animations & themes | Manual |

See the full [Comparison Guide](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/comparison.md) for `react-confirm`, `react-modal-promise`, `react-modal`, migration mappings, and trade-offs.

## Entry points

| Import | Use |
| --- | --- |
| `@blueheartsworkshop/react-promise-modal` | Store, hooks, components, and TypeScript types |
| `@blueheartsworkshop/react-promise-modal/styles.css` | Optional styles for the dialog and built-in content |

## Quick start

In an existing React 18+ app with React DOM, install with either package manager. Mount one `ModalRoot` for the default store.

```sh
npm install @blueheartsworkshop/react-promise-modal
pnpm add @blueheartsworkshop/react-promise-modal
```

```tsx
import { modal, ModalRoot } from '@blueheartsworkshop/react-promise-modal'
import '@blueheartsworkshop/react-promise-modal/styles.css'

export function App() {
  async function askForName() {
    if (!(await modal.confirm('Rename the draft?'))) return
    const name = await modal.prompt({
      title: 'Draft name',
      validate: (value) => value.trim() ? null : 'Enter a name.',
    })
    if (name !== null) await modal.alert(`New draft name: ${name}`)
  }

  return (
    <>
      <button onClick={askForName}>Rename draft</button>
      <ModalRoot />
    </>
  )
}
```

## Imperative Promise API

`confirm` returns a boolean, `alert` resolves to `undefined`, and `prompt` returns the submitted string or `null` on cancellation or dismissal. A string argument sets the description.

The child confirmation opens above the draft review. Canceling it returns to the review, while confirming resolves the typed parent promise.

```tsx
import { modal } from '@blueheartsworkshop/react-promise-modal'

export function reviewDraft() {
  return modal.open<'publish' | 'cancel'>(({ titleId, resolve }) => (
    <section>
      <h2 id={titleId}>Review draft</h2>
      <button onClick={() => resolve('cancel')}>Cancel</button>
      <button onClick={async () => {
        if (await modal.confirm('Publish now?')) resolve('publish')
      }}>Publish</button>
    </section>
  ), { dismissValue: 'cancel' })
}
```

## Headless customization

Replace the root from Quick start with this root to customize confirmations. Use `renderAlert` and `renderPrompt` to replace the other built-ins.

```tsx
import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'

export function AppModalRoot() {
  return (
    <ModalRoot renderConfirm={({ options, titleId, descriptionId, resolve }) => (
      <section className="confirm-panel">
        <h2 id={titleId}>{options.title ?? 'Confirm'}</h2>
        <div id={descriptionId}>{options.description}</div>
        <button type="button" onClick={() => resolve(false)}>
          {options.cancelLabel ?? 'Cancel'}
        </button>
        <button type="button" onClick={() => resolve(true)}>
          {options.confirmLabel ?? 'Confirm'}
        </button>
      </section>
    )} />
  )
}
```

## Unsaved changes

Wrap an app-owned navigation action in `guard`. While the form is dirty, the hook also registers a `beforeunload` listener for reloads and tab closure.

```tsx
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function BackButton({ dirty, goBack }: {
  dirty: boolean
  goBack: () => void
}) {
  const { guard } = useUnsavedChangesPrompt(dirty)
  return <button onClick={() => void guard(goBack)}>Back to drafts</button>
}
```

## Browser support and accessibility

Use a browser with native `HTMLDialogElement.showModal()`. Older Safari releases with `showModal()` get pointer-based backdrop dismissal for `closedBy: "any"` when `closedBy` is missing. [Browser compatibility](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal#browser_compatibility)

The browser manages modality and focus. Built-in destructive confirmations focus Cancel. Label custom content with `titleId` or `ariaLabel`, and test the keyboard and screen-reader flow for your own renderers.

## Documentation

| Guide | Covers |
| --- | --- |
| [API Reference](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/api.md) | Signatures, defaults, and styling hooks |
| [Behavior](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/behavior.md) | Stack, dismissal, focus, and SSR |
| [Customizing](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/customizing.md) | Renderers, themes, and isolated stores |
| [Examples](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/examples.md) | Complete workflows and testing |
| [Comparison](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/comparison.md) | Trade-offs with other dialog approaches |
| [Troubleshooting](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/docs/troubleshooting.md) | Common setup and browser issues |
| [Changelog](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/CHANGELOG.md) | Release history |

## Development

Use Node.js 22 and pnpm 12 to match CI. The Pages build writes to `dist-demo/`. Use `pnpm demo:build` to build into `demo/dist/`.

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm demo:dev
pnpm build:demo
```

[Contributing](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/SECURITY.md)


## Engineering Note

Read the full architecture deep dive and design trade-offs on the engineering blog:

- [Promise-Based Modal Stack & Native Top-Layer Dialog Lifecycle](https://blueheartsworkshop.github.io/notes/react-promise-modal-dialog.html)

## License

MIT. [LICENSE](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/LICENSE)
