# Changelog

[한국어](https://github.com/BlueHeartsWorkShop/react-promise-modal/blob/main/CHANGELOG.ko.md)

All notable changes to `@blueheartsworkshop/react-promise-modal` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.4] - 2026-12-28

### Added

- Re-exported the `ModalRenderFn` type from the package entry point (`src/index.ts`).

### Fixed

- Fixed `ModalStore['open']` overload #2 intersecting `dismissValue?: T` with `dismissValue: D` into `never` when `D` is not assignable to `T` (now uses `Omit<ModalOpenOptions<T>, 'dismissValue'>`).
- Wrapped `ModalRoot` output in a React Fragment so its emitted return type is `JSX.Element` instead of `JSX.Element[]` for strict React 18 consumer compatibility.
- Added `[store]` to the cleanup `useEffect` dependency array in `useUnsavedChangesPrompt` so replacing `ModalProvider`'s `store` dismisses and clears any pending prompt from the previous store.
- Guarded `focusAutofocus` loops in `ModalDialog` against candidates inside `[inert]` or `[hidden]` ancestors.
- Wrapped `dialog.showModal()` in `try/catch` inside `ModalDialog` so unexpected browser errors reject the modal promise cleanly instead of leaving a stuck stack entry.

## [0.1.3] - 2026-12-28

### Changed

- Converted relative language-switch links in `CHANGELOG.md` and `CHANGELOG.ko.md` to absolute GitHub URLs for npmjs.com compatibility.
- Fixed README formatting and added `og:image` and favicon metadata to the demo site.
- Added bilingual engineering note backlinks in `README.md` and `README.ko.md`.

## [0.1.2] - 2026-12-28

### Changed

- Expanded EN/KO ecosystem comparison guide (`docs/comparison.md`, `docs/comparison.ko.md`) with a 7-option feature matrix, verified npm dependency/bundle snapshots, project-by-project selection guidance, and an API migration table from `window.*`, `sweetalert2`, and `@ebay/nice-modal-react`.
- Updated the `README.md` and `README.ko.md` comparison table to cover `@ebay/nice-modal-react`, Radix/Headless UI, SweetAlert2, and manual `useState` + `<dialog>`, linked to the full comparison guide via absolute GitHub URLs.
- Documented `data-rpm-autofocus` and exact `open<T>` return type overloads in `docs/api.md` and `docs/api.ko.md`.

## [0.1.1] - 2026-12-28

### Added

- `'use client'` banner in ESM and CJS bundles for direct `<ModalRoot />` usage in Next.js App Router Server Components.
- `data-rpm-autofocus` attribute support for reliable autofocus inside native `<dialog>` custom renderers (including `<Suspense>` async content and `<fieldset disabled>` / unfocusable element fall-through).
- Per-dialog error boundary and `<Suspense>` wrapper (with optional `ModalRoot` `suspenseFallback` prop) so render errors reject the modal promise cleanly without leaving stale store entries.
- `dialogProps` option support on built-in `confirm`, `alert`, and `prompt` options.
- `prepublishOnly` script and hardened split `verify` / `publish` OIDC release workflow with tag/version and `origin/main` ancestry checks.

### Changed

- Narrowed `modal.open<T>` return type overloads to `ModalPromise<T | undefined>` when neither `dismissValue` nor `rejectOnDismiss: true` is provided.
- Defaulted `role="alertdialog"` on `alert` and destructive `confirm` dialogs (overridable via `dialogProps.role`).
- Narrowed `PromptOptions.inputType` to text-like input types (`'text' | 'email' | 'password' | 'search' | 'tel' | 'url' | 'number'`).
- Invoked `renderConfirm`, `renderAlert`, and `renderPrompt` as plain render callbacks so inline arrow functions do not remount open modals on parent re-renders.
- Strengthened `--rpm-border` contrast (`#8b95a5` light / `#64748b` dark) to meet WCAG 1.4.11 3:1 non-text contrast.
- Routed zero-argument `close()` in custom renderers through `dismiss('close')` to honor `dismissValue` and `rejectOnDismiss`.

### Fixed

- Accurate `'backdrop'` vs `'escape'` vs `'close'` dismiss reason classification across native `closedBy` and fallback browsers, including pointer-target guards, `isTop` live checks, and `preventDefault()` handling.
- Focus restoration across `closeAll()`, StrictMode effect replays, `<Suspense>` / `<Activity>` hiding, and out-of-order multi-level stacked modal closures.
- `closedBy: 'none'` Escape key prevention with IME composition guard (`!isComposing`).
- `DefaultPrompt` validation failure returning focus to the input element.
- `useUnsavedChangesPrompt` concurrent call deduplication, unmount cleanup, callback stability, and automatic dismissal when `when` flips to `false`.
- `ModalDismissError` prototype chain fix, `store.ts` snapshot listener iteration, and `dialogOptions` filtering.
- Demo `ariaDescribedBy` wiring and full EN/KO documentation parity.

## [0.1.0] - 2026-12-28

### Added

- Promise-based `modal.open`, `confirm`, `alert`, and `prompt` on a stack of native `<dialog>` elements.
- `ModalRoot` with replaceable confirm, alert, and prompt renderers.
- `createModalStore`, `ModalProvider`, and `useModal` for isolated stores, with SSR-safe snapshots.
- `closedBy` modes with a backdrop dismissal fallback for browsers without native support.
- `rejectOnDismiss` with `ModalDismissError`.
- `useUnsavedChangesPrompt` with in-app confirmation and `beforeunload` protection.
- Optional stylesheet with `--rpm-*` custom properties and dark mode.
- ESM and CommonJS builds with TypeScript declarations.

[Unreleased]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.4...HEAD
[0.1.4]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/BlueHeartsWorkShop/react-promise-modal/releases/tag/v0.1.0
