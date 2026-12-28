# API reference

[README](../README.md) · [한국어](./api.ko.md)

Import values and types from `@blueheartsworkshop/react-promise-modal`. The optional stylesheet is available at `@blueheartsworkshop/react-promise-modal/styles.css`.

## Components, stores, and hooks

| Export | Contract |
| --- | --- |
| `ModalRoot(props: ModalRootProps)` | Renders one native dialog per stack entry. Mount one root per store. |
| `ModalProvider(props: ModalProviderProps)` | Supplies a store to descendants. Props are required `store: ModalStore` and optional `children?: ReactNode`. |
| `ModalStoreContext: Context<ModalStore>` | Context used by the provider, root, and hooks. Defaults to `defaultModalStore`. |
| `createModalStore(): ModalStore` | Creates a fresh empty stack and independent subscriptions. |
| `defaultModalStore: ModalStore` | Shared module-level store used outside a provider. |
| `modal` | Imperative facade with `open`, `confirm`, `alert`, `prompt`, `close`, `closeTop`, and `closeAll`, bound to `defaultModalStore`. |
| `useModal(storeOverride?: ModalStore)` | Returns the same seven methods for the override or context store plus `stack: readonly ModalEntry[]`, `isOpen: boolean`, and `count: number`. |

### `ModalRootProps`

All props are optional.

| Field | Type | Default and behavior |
| --- | --- | --- |
| `store` | `ModalStore` | Context store. |
| `className` | `string` | Omitted. Applied to each native dialog. |
| `renderConfirm` | `(props: BuiltInConfirmRenderProps) => ReactNode` | Built-in confirm content. Plain render callback (not a component type); if using hooks, return a component: `(props) => <MyConfirm {...props} />`. |
| `renderAlert` | `(props: BuiltInAlertRenderProps) => ReactNode` | Built-in alert content. Plain render callback (not a component type); if using hooks, return a component: `(props) => <MyAlert {...props} />`. |
| `renderPrompt` | `(props: BuiltInPromptRenderProps) => ReactNode` | Built-in prompt form. Plain render callback (not a component type); if using hooks, return a component: `(props) => <MyPrompt {...props} />`. |
| `suspenseFallback` | `ReactNode` | `null`. Fallback rendered inside `<Suspense>` when modal content suspends. |

## `ModalStore`

| Signature | Behavior |
| --- | --- |
| `subscribe(listener: () => void): () => void` | Registers a snapshot listener and returns an unsubscribe function. |
| `getSnapshot(): readonly ModalEntry[]` | Current stack, oldest first. The array reference is stable between mutations. |
| `getServerSnapshot(): readonly ModalEntry[]` | Stable empty stack for SSR and initial hydration. |
| `open<T>(render: (props: ModalRenderProps<T>) => ReactNode, options?: ModalOpenOptions<T>): ModalPromise<T \| undefined>` | Enqueues custom content. Options default to an empty object. Returns `ModalPromise<T>` when `rejectOnDismiss: true` is supplied, `ModalPromise<T \| D>` when `dismissValue: D` is supplied, and `ModalPromise<T \| undefined>` otherwise. |
| `confirm(options?: ConfirmOptions \| string): ModalPromise<boolean>` | Fulfills with `true` on confirmation, `false` on cancel or dismissal. |
| `alert(options?: AlertOptions \| string): ModalPromise<void>` | Fulfills with `undefined` on acknowledgment or dismissal. |
| `prompt(options?: PromptOptions \| string): ModalPromise<string \| null>` | Fulfills with the submitted string, or `null` on cancel or dismissal. |
| `close(id: ModalId): void` | Dismisses one entry with reason `"close"`. |
| `closeTop(): void` | Dismisses the newest entry with reason `"close"`. |
| `closeAll(): void` | Dismisses the current stack newest first with reason `"closeAll"`. Callback failures are reported as an `AggregateError` after all dismissals. |
| `resolve<T>(id: ModalId, value: T): void` | Fulfills the specified pending promise. The caller supplies the value type. |
| `reject(id: ModalId, reason?: unknown): void` | Rejects the specified pending promise. |
| `dismiss(id: ModalId, reason?: ModalDismissReason): void` | Applies the entry’s dismissal policy. The default reason is `"close"`. |

Operations on an absent ID or an empty stack have no effect. Each entry settles at most once.

### `ModalPromise<T>`

A `Promise<T>` with readonly `id: ModalId` and `close(reason?: ModalDismissReason): void`. This `close` dismisses the specific entry even when you call it from outside React. It has no effect after that entry has settled.

### `ModalOpenOptions<T>`

Every field is optional.

| Field | Type | Default and behavior |
| --- | --- | --- |
| `id` | `ModalId` | Generated `rpm-<number>` ID. An active duplicate throws synchronously. |
| `closedBy` | `ClosedBy` | `"closerequest"`. |
| `dismissValue` | `T` | `undefined` at runtime. Include it in `T` or supply an explicit fallback. |
| `rejectOnDismiss` | `boolean` | `false`. When true, dismissal rejects with `ModalDismissError`. |
| `ariaLabel` | `string` | Omitted. Takes precedence over `aria-labelledby`. |
| `ariaLabelledBy` | `string` | Falls back to `dialogProps["aria-labelledby"]`, then the generated `titleId`. |
| `ariaDescribedBy` | `string` | Falls back to `dialogProps["aria-describedby"]`, then the generated description ID for built-ins with a description. |
| `className` | `string` | Omitted. Combined with the root and `dialogProps` classes. |
| `dialogProps` | `Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" \| "children" \| "onClose" \| "onCancel">` | Omitted. Attributes for the native dialog. The library manages its own close and cancel handlers. `alert` and destructive `confirm` default to `role="alertdialog"`, which can be overridden via `dialogProps.role`. |
| `onDismiss` | `(reason: ModalDismissReason) => void` | Omitted. Called after the promise settles on dismissal. |

Set the description on a custom modal with `ariaDescribedBy` and a matching element ID, or pass `dialogProps["aria-describedby"]`. You can set `ariaLabel` or attach the supplied `titleId` to a heading.

### `ModalRenderProps<T>`

| Field | Type | Behavior |
| --- | --- | --- |
| `id` | `ModalId` | Active entry ID. |
| `resolve` | `(value: T) => void` | Fulfills the promise and removes the entry. |
| `reject` | `(reason?: unknown) => void` | Rejects the promise and removes the entry. |
| `close` | `(value?: T) => void` | Calling `close()` with no arguments routes through `dismiss('close')` (honoring `dismissValue` and `rejectOnDismiss`); calling `close(value)` resolves with `value`. |
| `dismiss` | `(reason?: ModalDismissReason) => void` | Applies the dismissal policy. The default reason is `"close"`. |
| `isTop` | `boolean` | True for the last entry of this store. |
| `index` | `number` | Zero-based stack position, oldest first. |
| `titleId` | `string` | Generated ID for the accessible title. |
| `descriptionId` | `string` | Generated ID for the description. Custom modals must reference it explicitly. |

A render callback runs during React rendering. For hooks and local state, return a React component from the callback. Render errors thrown inside a modal are caught by a per-dialog error boundary and reject that modal’s promise cleanly.

## Built-in options and render props

`ConfirmOptions`, `AlertOptions`, and `PromptOptions` share these optional fields.

| Field | Type | Default and behavior |
| --- | --- | --- |
| `title` | `ReactNode` | Built-in title shown below. |
| `description` | `ReactNode` | Omitted. A string argument supplies this field. |
| `confirmLabel` | `string` | Built-in action label shown below. |
| `closedBy` | `ClosedBy` | `"closerequest"`. |
| `className` | `string` | Omitted. Appended to the root class. |
| `dialogProps` | `Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" \| "children" \| "onClose" \| "onCancel">` | Omitted. Attributes for the native dialog (e.g. overriding `role`, `className`, or event handlers). The library manages its own close and cancel handlers. |
| `ariaLabel` | `string` | Omitted. The title supplies the accessible name. |

| Options | Default title | Confirm label | Additional options |
| --- | --- | --- | --- |
| `ConfirmOptions` | `"Confirm"` | `"Confirm"` | `cancelLabel?: string` defaults to `"Cancel"`. `destructive?: boolean` defaults to `false` and when true focuses Cancel and applies the danger variant. |
| `AlertOptions` | `"Alert"` | `"OK"` | None. |
| `PromptOptions` | `"Prompt"` | `"OK"` | `cancelLabel?: string` defaults to `"Cancel"`. Input options are listed below. |

| Field | Type | Default and behavior |
| --- | --- | --- |
| `defaultValue` | `string` | `""` on initial render. |
| `placeholder` | `string` | Omitted. |
| `inputLabel` | `string` | `"Value"`. |
| `inputType` | `'text' \| 'email' \| 'password' \| 'search' \| 'tel' \| 'url' \| 'number'` | `"text"`. |
| `validate` | `(value: string) => string \| null \| undefined` | Omitted. A nonempty message keeps the dialog open, returns focus to the input field, and is announced as an error. Empty string, `null`, and `undefined` permit submission. |

| Type | Shape |
| --- | --- |
| `BuiltInConfirmRenderProps` | Extends `ModalRenderProps<boolean>` with `options: ConfirmOptions`. |
| `BuiltInAlertRenderProps` | Extends `ModalRenderProps<void>` with `options: AlertOptions`. |
| `BuiltInPromptRenderProps` | Extends `ModalRenderProps<string \| null>` with `options: PromptOptions`. |

## Entry and dismissal types

The following aliases describe the store’s IDs, snapshots, and dismissal policy. `ModalContent<T>` is exported from the source type module and used by `ModalEntry<T>`. The package root exposes `ModalEntry<T>` for consumers.

| Type or constructor | Shape and behavior |
| --- | --- |
| `ModalId` | A `string` unique among active entries in one store. |
| `ClosedBy` | `"any" \| "closerequest" \| "none"`. Allows requests and backdrop dismissal, requests only, or explicit actions only, respectively. |
| `ModalDismissReason` | `"backdrop" \| "escape" \| "close" \| "closeAll" \| "unmount"`. |
| `ModalDismissError(reason: ModalDismissReason, modalId: ModalId)` | Extends `Error`. Its name is `"ModalDismissError"` and it exposes readonly `reason` and `modalId`. |
| `ModalKind` | `"custom" \| "confirm" \| "alert" \| "prompt"`. |
| `ModalContent<T>` | Discriminated union keyed by `kind`. Custom entries carry `render: (props: ModalRenderProps<T>) => ReactNode`. The other kinds carry their corresponding `options`. |
| `ModalEntry<T = unknown>` | `ModalContent<T>` plus readonly `id: ModalId`, `key: number` (render identity), and `dialogOptions: ModalOpenOptions<T>`. |

## `useUnsavedChangesPrompt`

```ts
function useUnsavedChangesPrompt(when: boolean, options?: UnsavedChangesPromptOptions): {
  isBlocked: boolean
  confirmLeave: () => Promise<boolean>
  guard: <T>(action: () => T | Promise<T>) => Promise<T | undefined>
}
```

Uses the context store. `isBlocked` equals `when`. `confirmLeave()` resolves immediately to `true` when clean and otherwise awaits a confirmation. Calling `confirmLeave()` or `guard()` while a prompt from the same hook instance is already open shares the in-flight prompt result instead of stacking duplicate modals. If `when` flips from `true` to `false` while a prompt is open, the active prompt is dismissed automatically. Unmounting the hook dismisses any active prompt with reason `"unmount"` and resolves it to `false` (so `guard` does not run the action). `guard` runs the action only when allowed and resolves to `undefined` if declined. Action failures propagate to the caller.

### `UnsavedChangesPromptOptions`

| Field | Type | Default and behavior |
| --- | --- | --- |
| `enableBeforeUnload` | `boolean` | `true`. Adds a browser unload listener only while `when` is true. |
| `confirmOptions` | `ConfirmOptions` | Overrides the defaults `"Unsaved changes"`, `"You have unsaved changes. Are you sure you want to leave?"`, `"Leave"`, `"Stay"`, and `destructive: true`. |

## Styling hooks

The first three attributes are present on every dialog. The remaining attributes are emitted by the built-in renderers where applicable.

| Attribute | Element or value |
| --- | --- |
| `data-rpm-dialog` | Native dialog element. |
| `data-rpm-top` | `"true"` or `"false"` within its store. |
| `data-rpm-kind` | `"custom"`, `"confirm"`, `"alert"`, or `"prompt"`. |
| `data-rpm-content` | Built-in content wrapper or prompt form. |
| `data-rpm-header` | Title and optional description wrapper. |
| `data-rpm-title` | Heading with the generated title ID. |
| `data-rpm-description` | Optional description with the generated description ID. |
| `data-rpm-body` | Prompt input and validation wrapper. |
| `data-rpm-input` | Prompt input. |
| `data-rpm-error` | Prompt validation message with `role="alert"`. |
| `data-rpm-actions` | Action button group. |
| `data-rpm-button` | Action button. |
| `data-rpm-variant` | Button variant `"primary"`, `"secondary"`, or `"danger"`. |
| `data-rpm-autofocus` | Custom renderer element to focus right after `showModal()` (skips disabled or unfocusable candidates). |

The optional stylesheet defines these properties on `dialog[data-rpm-dialog]`.

| Property | Light | Dark | Use |
| --- | --- | --- | --- |
| `--rpm-surface` | `#fff` | `#1d2430` | Dialog and control background |
| `--rpm-text` | `#18202b` | `#f1f4f8` | Foreground text |
| `--rpm-border` | `#8b95a5` | `#64748b` | Dialog and control borders |
| `--rpm-muted` | `#526071` | `#b3bfd0` | Description text |
| `--rpm-primary` | `#2555ad` | `#99bbff` | Primary action fill and border |
| `--rpm-danger` | `#a32433` | `#ff9ba4` | Destructive actions and input errors |
| `--rpm-on-accent` | `#fff` | `#161c26` | Text on primary and danger actions |
