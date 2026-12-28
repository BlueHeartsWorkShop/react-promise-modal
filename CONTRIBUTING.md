# Contributing

Thanks for helping improve React Promise Modal. See the [README](./README.md) for an overview.

## Develop

Use Node.js 22 and pnpm 12 to match CI.

```sh
pnpm install --frozen-lockfile
pnpm demo:dev
```

## Test

Run these before opening a pull request.

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm build:demo
```

Tests run in jsdom with a mocked `showModal()`. Check changes to focus, dismissal, or styling in a real browser too, and say which one in the pull request.

## Pull requests

- Keep each pull request to one change.
- Add or update tests for behavior changes.
- Discuss new runtime dependencies in an issue first.
- Update both English and Korean documents, and add an entry under `[Unreleased]` in both changelogs.

## Report an issue

Open a [GitHub issue](https://github.com/BlueHeartsWorkShop/react-promise-modal/issues) with the library, React, and browser versions, a minimal reproduction, and the expected and actual behavior.

Report security vulnerabilities privately. See the [Security policy](./SECURITY.md).
