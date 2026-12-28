# Changelog

[한국어](./CHANGELOG.ko.md)

All notable changes to `@blueheartsworkshop/react-promise-modal` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/BlueHeartsWorkShop/react-promise-modal/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/BlueHeartsWorkShop/react-promise-modal/releases/tag/v0.1.0
