# Examples

[README](../README.md) · [한국어](./examples.ko.md)

Six TypeScript recipes. Every recipe that opens a modal needs a mounted `ModalRoot`.

## 1. Typed form modal

Keep hooks in a component and return it from the render callback. Include `null` in the type so dismissal has a typed value.

```tsx
import { useState } from 'react'
import { modal } from '@blueheartsworkshop/react-promise-modal'

export interface UserProfile {
  name: string
  email: string
}

function ProfileForm({ titleId, onSave, onCancel }: {
  titleId: string
  onSave: (profile: UserProfile) => void
  onCancel: () => void
}) {
  const [profile, setProfile] = useState<UserProfile>({ name: '', email: '' })
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSave(profile) }}>
      <h2 id={titleId}>Edit profile</h2>
      <label>
        Name
        <input required data-rpm-autofocus="" value={profile.name}
          onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
      </label>
      <label>
        Email
        <input required type="email" value={profile.email}
          onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
      </label>
      <button type="button" onClick={onCancel}>Cancel</button>
      <button type="submit">Save</button>
    </form>
  )
}

export function editProfile() {
  return modal.open<UserProfile | null>(
    ({ titleId, resolve }) => (
      <ProfileForm titleId={titleId} onSave={resolve} onCancel={() => resolve(null)} />
    ),
    { dismissValue: null },
  )
}
```

## 2. Nested multi-step stack

A confirmation opened from inside a custom modal stacks above it. Declining returns to the same step with its state intact.

```tsx
import { useState } from 'react'
import { modal } from '@blueheartsworkshop/react-promise-modal'

function Wizard({ titleId, onDone }: { titleId: string; onDone: (published: boolean) => void }) {
  const [step, setStep] = useState(1)

  async function cancel() {
    const discard = await modal.confirm({ title: 'Discard the release?', destructive: true })
    if (discard) onDone(false)
  }

  async function publish() {
    if (await modal.confirm('Publish now?')) onDone(true)
  }

  return (
    <section>
      <h2 id={titleId}>Release, step {step} of 2</h2>
      <button onClick={cancel}>Cancel</button>
      {step === 1
        ? <button onClick={() => setStep(2)}>Next</button>
        : <button onClick={publish}>Publish</button>}
    </section>
  )
}

export function publishRelease() {
  return modal.open<boolean>(
    ({ titleId, resolve }) => <Wizard titleId={titleId} onDone={resolve} />,
    { closedBy: 'none', dismissValue: false },
  )
}
```

## 3. Design system integration

Replace all three built-in renderers. `Button` stands in for your design system component.

```tsx
import { useState } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'
import type { BuiltInPromptRenderProps } from '@blueheartsworkshop/react-promise-modal'

function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="ds-button" {...props} />
}

function PromptPanel({ options, titleId, descriptionId, resolve }: BuiltInPromptRenderProps) {
  const [value, setValue] = useState(options.defaultValue ?? '')
  const [error, setError] = useState<string>()

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      const message = options.validate?.(value)
      if (message) setError(message)
      else resolve(value)
    }}>
      <h2 id={titleId}>{options.title ?? 'Input'}</h2>
      {options.description != null && <div id={descriptionId}>{options.description}</div>}
      <label>
        {options.inputLabel ?? 'Value'}
        <input data-rpm-autofocus="" type={options.inputType ?? 'text'} placeholder={options.placeholder}
          value={value} onChange={(event) => { setValue(event.target.value); setError(undefined) }} />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button onClick={() => resolve(null)}>{options.cancelLabel ?? 'Cancel'}</Button>
      <Button type="submit">{options.confirmLabel ?? 'OK'}</Button>
    </form>
  )
}

export function DesignSystemModalRoot() {
  return (
    <ModalRoot
      renderConfirm={({ options, titleId, descriptionId, resolve }) => (
        <div>
          <h2 id={titleId}>{options.title ?? 'Confirm'}</h2>
          {options.description != null && <div id={descriptionId}>{options.description}</div>}
          <Button data-rpm-autofocus={options.destructive ? '' : undefined} onClick={() => resolve(false)}>
            {options.cancelLabel ?? 'Cancel'}
          </Button>
          <Button data-rpm-autofocus={!options.destructive ? '' : undefined} onClick={() => resolve(true)}>
            {options.confirmLabel ?? 'Confirm'}
          </Button>
        </div>
      )}
      renderAlert={({ options, titleId, descriptionId, resolve }) => (
        <div>
          <h2 id={titleId}>{options.title ?? 'Alert'}</h2>
          {options.description != null && <div id={descriptionId}>{options.description}</div>}
          <Button data-rpm-autofocus="" onClick={() => resolve()}>{options.confirmLabel ?? 'OK'}</Button>
        </div>
      )}
      renderPrompt={(props) => <PromptPanel {...props} />}
    />
  )
}
```

## 4. Unsaved changes guard

`useUnsavedChangesPrompt(when)` returns `isBlocked`, `confirmLeave`, and `guard`.

### Custom navigation

```tsx
import { useState } from 'react'
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function Editor({ goBack }: { goBack: () => void }) {
  const [text, setText] = useState('')
  const { guard } = useUnsavedChangesPrompt(text !== '')

  return (
    <>
      <textarea value={text} onChange={(event) => setText(event.target.value)} />
      <button onClick={() => void guard(goBack)}>Back</button>
    </>
  )
}
```

### React Router

Requires a data router (`createBrowserRouter`). The ref prevents a second confirmation when the effect runs again.

```tsx
import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function useRouteGuard(dirty: boolean) {
  const { confirmLeave } = useUnsavedChangesPrompt(dirty)
  const blocker = useBlocker(dirty)
  const asking = useRef(false)

  useEffect(() => {
    if (blocker.state !== 'blocked' || asking.current) return
    asking.current = true
    void confirmLeave().then((leave) => {
      asking.current = false
      if (leave) blocker.proceed()
      else blocker.reset()
    })
  }, [blocker, confirmLeave])
}
```

### TanStack Router

Return `true` from `shouldBlockFn` to block. The hook already registers `beforeunload`, so it is disabled on the router.

```tsx
import { useBlocker } from '@tanstack/react-router'
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function useRouteGuard(dirty: boolean) {
  const { confirmLeave } = useUnsavedChangesPrompt(dirty)

  useBlocker({
    shouldBlockFn: async () => !(await confirmLeave()),
    disabled: !dirty,
    enableBeforeUnload: false,
  })
}
```

## 5. Error-driven dismissal

With `rejectOnDismiss: true`, dismissal rejects with `ModalDismissError`. This option is available on `modal.open` only. The `confirm`, `alert`, and `prompt` options do not accept it.

```tsx
import { modal, ModalDismissError } from '@blueheartsworkshop/react-promise-modal'

export async function chooseRegion() {
  try {
    return await modal.open<string>(
      ({ titleId, resolve }) => (
        <div>
          <h2 id={titleId}>Choose a region</h2>
          <button onClick={() => resolve('eu')}>Europe</button>
          <button onClick={() => resolve('ap')}>Asia Pacific</button>
        </div>
      ),
      { rejectOnDismiss: true },
    )
  } catch (error) {
    if (error instanceof ModalDismissError) {
      console.info(`Region selection dismissed: ${error.reason}`)
      return undefined
    }
    throw error
  }
}
```

## 6. Testing with Vitest

jsdom may not implement `showModal()`, so define a minimal mock. Use `environment: 'jsdom'`. The mock does not emulate the top layer, focus containment, or light dismiss. Verify those in a real browser.

```tsx
// delete.test.tsx
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, expect, test } from 'vitest'
import { modal, ModalRoot } from '@blueheartsworkshop/react-promise-modal'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
    this.querySelector<HTMLElement>('[autofocus]')?.focus()
  }
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => {
  act(() => modal.closeAll())
  cleanup()
})

test('resolves true when the user confirms', async () => {
  const user = userEvent.setup()
  render(<ModalRoot />)

  let result!: Promise<boolean>
  act(() => { result = modal.confirm({ title: 'Delete file?', confirmLabel: 'Delete' }) })
  await user.click(screen.getByRole('button', { name: 'Delete' }))

  await expect(result).resolves.toBe(true)
})
```
