import { StrictMode, useState } from 'react'
import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createModalStore,
  modal,
  ModalDismissError,
  ModalProvider,
  ModalRoot,
  useModal,
} from '../src'
import type { ModalPromise, ModalRenderFn } from '../src'

afterEach(() => {
  act(() => modal.closeAll())
})

function begin<T>(open: () => ModalPromise<T>): ModalPromise<T> {
  let promise!: ModalPromise<T>
  act(() => { promise = open() })
  return promise
}

function getDialog() {
  const element = screen.getByRole('dialog')
  if (!(element instanceof HTMLDialogElement)) throw new Error('Expected a native dialog.')
  return element
}

function requestClose(dialog: HTMLDialogElement) {
  const cancel = new Event('cancel', { cancelable: true })
  act(() => {
    if (dialog.dispatchEvent(cancel)) dialog.close()
  })
  return cancel
}

describe('custom dialogs', () => {
  it('opens a native dialog and resolves the typed value once', async () => {
    const user = userEvent.setup()
    render(<ModalRoot className="root-dialog" />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<number>(({ titleId, descriptionId, resolve }) => (
      <>
        <h1 id={titleId}>Pick a number</h1>
        <p id={descriptionId}>Choose a value to return.</p>
        <button onClick={() => resolve(42)}>Pick 42</button>
      </>
    ), { id: 'number', className: 'custom-dialog', onDismiss }))
    const dialog = screen.getByRole('dialog', { name: 'Pick a number' })
    expect(result.id).toBe('number')
    expect(dialog.tagName).toBe('DIALOG')
    expect(dialog).toHaveAttribute('open')
    expect(dialog).toHaveAttribute('closedby', 'closerequest')
    expect(dialog).toHaveAttribute('data-rpm-kind', 'custom')
    expect(dialog).toHaveClass('root-dialog', 'custom-dialog')
    expect(dialog).not.toHaveAttribute('role')
    expect(dialog).not.toHaveAttribute('aria-modal')

    await user.click(screen.getByRole('button', { name: 'Pick 42' }))
    await expect(result).resolves.toBe(42)
    result.close()
    expect(onDismiss).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('uses explicit accessibility attributes and forwards dialog props', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.open<void>(() => <p id="help">Instructions</p>, {
      ariaLabel: 'Example dialog',
      ariaLabelledBy: 'unused',
      ariaDescribedBy: 'help',
      dialogProps: { id: 'example' },
    }))
    const dialog = screen.getByRole('dialog', { name: 'Example dialog' })
    expect(dialog).toHaveAttribute('id', 'example')
    expect(dialog).not.toHaveAttribute('aria-labelledby')
    expect(dialog).toHaveAccessibleDescription('Instructions')
    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })

  it('supports render callbacks for rejection and value-based closing', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const failure = new Error('Failed')
    const rejected = begin(() => modal.open<void>(({ reject }) => (
      <button onClick={() => reject(failure)}>Reject</button>
    ), { ariaLabel: 'Reject example' }))
    const rejection = expect(rejected).rejects.toBe(failure)
    await user.click(screen.getByRole('button', { name: 'Reject' }))
    await rejection

    const closed = begin(() => modal.open<string>(({ close }) => (
      <button onClick={() => close('done')}>Finish</button>
    ), { ariaLabel: 'Close example' }))
    await user.click(screen.getByRole('button', { name: 'Finish' }))
    await expect(closed).resolves.toBe('done')
  })

  it('rejects on dismissal and passes the reason to onDismiss', async () => {
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<string>(() => null, {
      id: 'must-answer',
      ariaLabel: 'Must answer',
      rejectOnDismiss: true,
      onDismiss,
    }))
    const rejection = result.catch((error: unknown) => error)
    act(() => {
      result.close('escape')
      result.close('backdrop')
    })
    const error = await rejection
    expect(error).toBeInstanceOf(ModalDismissError)
    expect(error).toMatchObject({ reason: 'escape', modalId: 'must-answer' })
    expect(onDismiss.mock.calls).toEqual([['escape']])
  })

  it('survives StrictMode replay and dismisses a mounted entry on unmount', async () => {
    const store = createModalStore()
    const onDismiss = vi.fn()
    const result = store.open<string>(() => null, {
      ariaLabel: 'Pending dialog',
      dismissValue: 'unmounted',
      onDismiss,
    })
    const app = render(<StrictMode><ModalRoot store={store} /></StrictMode>)
    await Promise.resolve()
    expect(screen.getByRole('dialog', { name: 'Pending dialog' })).toHaveAttribute('open')
    expect(store.getSnapshot()).toHaveLength(1)
    app.unmount()
    await expect(result).resolves.toBe('unmounted')
    expect(store.getSnapshot()).toHaveLength(0)
    expect(onDismiss.mock.calls).toEqual([['unmount']])
  })
})

describe('built-in dialogs', () => {
  it('confirms with affirmative autofocus and assigns a string description', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const result = begin(() => modal.confirm('Continue to checkout?'))
    const dialog = screen.getByRole('dialog', { name: 'Confirm' })
    const button = within(dialog).getByRole('button', { name: 'Confirm' })
    expect(dialog).toHaveAccessibleDescription('Continue to checkout?')
    expect(within(dialog).getByRole('heading', { level: 1, name: 'Confirm' })).toBeInTheDocument()
    expect(button).toHaveFocus()
    await user.click(button)
    await expect(result).resolves.toBe(true)
  })

  it('focuses the safe action in a destructive confirmation', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const result = begin(() => modal.confirm({ title: 'Delete draft?', confirmLabel: 'Delete', destructive: true }))
    const cancel = screen.getByRole('button', { name: 'Cancel' })
    expect(cancel).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute('data-rpm-variant', 'danger')
    await user.click(cancel)
    await expect(result).resolves.toBe(false)
  })

  it('focuses the alert acknowledgment and resolves void', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const result = begin(() => modal.alert({ title: 'Saved', confirmLabel: 'Done' }))
    const button = screen.getByRole('button', { name: 'Done' })
    expect(button).toHaveFocus()
    await user.click(button)
    await expect(result).resolves.toBeUndefined()
  })

  it('validates a controlled prompt and connects the error to the input', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const result = begin(() => modal.prompt({
      inputLabel: 'Project name',
      defaultValue: 'a',
      validate: (value) => value.length < 3 ? 'Use at least three characters.' : null,
    }))
    const input = screen.getByRole('textbox', { name: 'Project name' })
    expect(input).toHaveFocus()
    expect(input).toHaveValue('a')
    await user.keyboard('{Enter}')
    expect(screen.getByRole('alert')).toHaveTextContent('Use at least three characters.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Use at least three characters.')

    await user.type(input, 'bc{Enter}')
    await expect(result).resolves.toBe('abc')
  })

  it('returns focus to the input when submit fails validation', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const result = begin(() => modal.prompt({ validate: () => 'Invalid.' }))
    const input = screen.getByRole('textbox')
    await user.click(screen.getByRole('button', { name: 'OK' }))
    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Invalid.')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await expect(result).resolves.toBeNull()
  })

  it('keeps UI-only options out of dialogOptions', async () => {
    const store = createModalStore()
    const ui = { title: 'T', description: 'D', confirmLabel: 'Yes' }
    const shared = { closedBy: 'none' as const, className: 'c', ariaLabel: 'L' }
    const results = [
      store.confirm({ ...ui, ...shared, cancelLabel: 'No', destructive: true }),
      store.alert({ ...ui, ...shared }),
      store.prompt({ ...ui, ...shared, defaultValue: 'v', validate: () => null }),
      store.alert(),
    ]
    expect(store.getSnapshot().map((entry) => entry.dialogOptions)).toStrictEqual([
      { ...shared, dismissValue: false },
      { ...shared, dismissValue: undefined },
      { ...shared, dismissValue: null },
      { dismissValue: undefined },
    ])
    store.closeAll()
    await Promise.all(results)
  })

  it('resolves a canceled prompt to null', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const result = begin(() => modal.prompt('Enter a value.'))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await expect(result).resolves.toBeNull()
  })

  it('passes typed control props and options to all three headless renderers', async () => {
    const user = userEvent.setup()
    render(
      <ModalRoot
        renderConfirm={({ titleId, options, resolve }) => (
          <button id={titleId} onClick={() => resolve(true)}>{options.confirmLabel}</button>
        )}
        renderAlert={({ titleId, options, resolve }) => (
          <button id={titleId} onClick={() => resolve()}>{options.confirmLabel}</button>
        )}
        renderPrompt={({ titleId, options, resolve }) => (
          <button id={titleId} onClick={() => resolve(options.defaultValue ?? null)}>Use default</button>
        )}
      />,
    )
    const confirmation = begin(() => modal.confirm({ confirmLabel: 'Headless confirm' }))
    await user.click(screen.getByRole('button', { name: 'Headless confirm' }))
    await expect(confirmation).resolves.toBe(true)

    const alert = begin(() => modal.alert({ confirmLabel: 'Headless alert' }))
    await user.click(screen.getByRole('button', { name: 'Headless alert' }))
    await expect(alert).resolves.toBeUndefined()

    const prompt = begin(() => modal.prompt({ defaultValue: 'Headless prompt' }))
    await user.click(screen.getByRole('button', { name: 'Use default' }))
    await expect(prompt).resolves.toBe('Headless prompt')
  })
})

describe('stack and stores', () => {
  it('updates index and top status as dialogs settle by ID, top, and all', async () => {
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    function open(name: string) {
      return begin(() => modal.open<string>(({ index, isTop }) => (
        <span>{index}:{String(isTop)}</span>
      ), { ariaLabel: name, dismissValue: name, onDismiss }))
    }

    const first = open('First')
    const second = open('Second')
    const third = open('Third')
    expect(screen.getByRole('dialog', { name: 'First' })).toHaveTextContent('0:false')
    expect(screen.getByRole('dialog', { name: 'Third' })).toHaveAttribute('data-rpm-top', 'true')

    act(() => modal.close(second.id))
    await expect(second).resolves.toBe('Second')
    expect(screen.getByRole('dialog', { name: 'Third' })).toHaveTextContent('1:true')

    act(() => modal.closeTop())
    await expect(third).resolves.toBe('Third')
    expect(screen.getByRole('dialog', { name: 'First' })).toHaveTextContent('0:true')

    const fourth = open('Fourth')
    act(() => modal.closeAll())
    await expect(Promise.all([first, fourth])).resolves.toEqual(['First', 'Fourth'])
    expect(onDismiss.mock.calls).toEqual([['close'], ['close'], ['closeAll'], ['closeAll']])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps provider and override subscriptions isolated', async () => {
    const store = createModalStore()
    const override = createModalStore()
    const { result } = renderHook(() => ({
      scoped: useModal(),
      overridden: useModal(override),
    }), {
      wrapper: ({ children }) => (
        <ModalProvider store={store}>
          {children}
          <ModalRoot />
          <ModalRoot store={override} />
        </ModalProvider>
      ),
    })

    const scoped = begin(() => result.current.scoped.alert({ title: 'Provider' }))
    expect(result.current.scoped).toMatchObject({ count: 1, isOpen: true })
    expect(result.current.scoped.stack).toBe(store.getSnapshot())
    expect(result.current.overridden).toMatchObject({ count: 0, isOpen: false })
    expect(screen.getByRole('alertdialog', { name: 'Provider' })).toBeInTheDocument()

    const isolated = begin(() => result.current.overridden.confirm({ title: 'Override' }))
    expect(result.current.overridden.count).toBe(1)
    expect(screen.getByRole('dialog', { name: 'Override' })).toBeInTheDocument()
    act(() => {
      result.current.overridden.closeTop()
      result.current.scoped.close(scoped.id)
    })
    await expect(isolated).resolves.toBe(false)
    await expect(scoped).resolves.toBeUndefined()
  })

  it('keeps a stable frozen server snapshot and ignores old close handles after ID reuse', async () => {
    const store = createModalStore()
    const serverSnapshot = store.getServerSnapshot()
    const first = store.open(() => null, { id: 'same' })
    store.close(first.id)
    const second = store.confirm()
    const third = store.open(() => null, { id: 'same' })
    first.close()
    expect(store.getSnapshot()).toHaveLength(2)
    expect(store.getServerSnapshot()).toBe(serverSnapshot)
    expect(Object.isFrozen(serverSnapshot)).toBe(true)
    expect(serverSnapshot).toHaveLength(0)
    store.closeAll()
    await expect(Promise.all([second, third])).resolves.toEqual([false, undefined])
  })
})

describe('native dismissal', () => {
  function withBounds(dialog: HTMLDialogElement) {
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 100, 100))
  }

  function pointer(dialog: HTMLDialogElement, xDown: number, xUp: number) {
    fireEvent.pointerDown(dialog, { clientX: xDown, clientY: 40, pointerId: 1, button: 0 })
    fireEvent.pointerUp(dialog, { clientX: xUp, clientY: 40, pointerId: 1, button: 0 })
  }

  it('requires both fallback pointer coordinates to be outside for any', async () => {
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<string>(() => null, {
      ariaLabel: 'Light dismiss',
      closedBy: 'any',
      dismissValue: 'dismissed',
      onDismiss,
    }))
    const dialog = getDialog()
    withBounds(dialog)
    pointer(dialog, 40, 10)
    pointer(dialog, 10, 40)
    expect(dialog).toHaveAttribute('open')
    expect(onDismiss).not.toHaveBeenCalled()

    pointer(dialog, 10, 10)
    await expect(result).resolves.toBe('dismissed')
    expect(onDismiss.mock.calls).toEqual([['backdrop']])
  })

  it('leaves backdrop dismissal to browsers with native closedBy support', async () => {
    const prototype = HTMLDialogElement.prototype
    const original = Object.getOwnPropertyDescriptor(prototype, 'closedBy')
    Object.defineProperty(prototype, 'closedBy', { configurable: true, value: 'any' })
    try {
      render(<ModalRoot />)
      const onDismiss = vi.fn()
      const result = begin(() => modal.open<void>(() => null, {
        ariaLabel: 'Native light dismiss',
        closedBy: 'any',
        onDismiss,
      }))
      const dialog = getDialog()
      withBounds(dialog)
      pointer(dialog, 10, 10)
      expect(dialog).toHaveAttribute('open')

      requestClose(dialog)
      await expect(result).resolves.toBeUndefined()
      expect(onDismiss.mock.calls).toEqual([['backdrop']])
    } finally {
      if (original) Object.defineProperty(prototype, 'closedBy', original)
      else Reflect.deleteProperty(prototype, 'closedBy')
    }
  })

  it('ignores backdrop pointers with closerequest and records escape on native close', async () => {
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<void>(() => null, { ariaLabel: 'Escape only', closedBy: 'closerequest', onDismiss }))
    const dialog = getDialog()
    withBounds(dialog)
    pointer(dialog, 10, 10)
    expect(dialog).toHaveAttribute('open')
    expect(requestClose(dialog).defaultPrevented).toBe(false)
    await expect(result).resolves.toBeUndefined()
    expect(onDismiss.mock.calls).toEqual([['escape']])
  })

  it('prevents a native cancel with none and keeps programmatic dismissal available', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.confirm({ closedBy: 'none' }))
    const dialog = getDialog()
    withBounds(dialog)
    pointer(dialog, 10, 10)
    expect(requestClose(dialog).defaultPrevented).toBe(true)
    expect(dialog).toHaveAttribute('open')
    act(() => result.close())
    await expect(result).resolves.toBe(false)
  })

  async function withNativeClosedBy(run: () => Promise<void>) {
    const prototype = HTMLDialogElement.prototype
    const original = Object.getOwnPropertyDescriptor(prototype, 'closedBy')
    Object.defineProperty(prototype, 'closedBy', { configurable: true, value: 'any' })
    try {
      await run()
    } finally {
      if (original) Object.defineProperty(prototype, 'closedBy', original)
      else Reflect.deleteProperty(prototype, 'closedBy')
    }
  }

  function openAny() {
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<void>(() => null, { ariaLabel: 'Reasons', closedBy: 'any', onDismiss }))
    const dialog = getDialog()
    withBounds(dialog)
    return { onDismiss, result, dialog }
  }

  const outside = { clientX: 10, clientY: 40, pointerId: 1, button: 0 }

  it.each([
    ['cancel after pointerup', 'backdrop', (dialog: HTMLDialogElement) => {
      pointer(dialog, 10, 10)
      requestClose(dialog)
    }],
    ['cancel before pointerup', 'backdrop', (dialog: HTMLDialogElement) => {
      fireEvent.pointerDown(dialog, outside)
      requestClose(dialog)
    }],
    ['cancel without an outside pointer', 'escape', (dialog: HTMLDialogElement) => {
      requestClose(dialog)
    }],
    ['imperative close', 'close', (dialog: HTMLDialogElement) => {
      act(() => dialog.close())
    }],
  ] as const)('reports native %s as %s', async (_name, reason, dismissNatively) => {
    await withNativeClosedBy(async () => {
      render(<ModalRoot />)
      const { onDismiss, result, dialog } = openAny()
      dismissNatively(dialog)
      await result
      expect(onDismiss.mock.calls).toEqual([[reason]])
    })
  })

  it('forgets a backdrop click that the browser did not act on', async () => {
    await withNativeClosedBy(async () => {
      render(<ModalRoot />)
      const { onDismiss, result, dialog } = openAny()
      pointer(dialog, 10, 10)
      await act(() => new Promise<void>((done) => setTimeout(done)))
      requestClose(dialog)
      await result
      expect(onDismiss.mock.calls).toEqual([['escape']])
    })
  })

  it('reports a form method="dialog" submission as close', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<void>(() => (
      // jsdom does not implement dialog submission; emulate the browser's close without cancel.
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault()
          event.currentTarget.closest('dialog')?.close()
        }}
      >
        <button>Done</button>
      </form>
    ), { ariaLabel: 'Form close', onDismiss }))
    await user.click(screen.getByRole('button', { name: 'Done' }))
    await result
    expect(onDismiss.mock.calls).toEqual([['close']])
  })

  it('clears stale backdrop state on a right click without dismissing', async () => {
    render(<ModalRoot />)
    const { onDismiss, result, dialog } = openAny()
    fireEvent.pointerDown(dialog, outside)
    fireEvent.pointerDown(dialog, { ...outside, button: 2 })
    fireEvent.pointerUp(dialog, { ...outside, button: 2 })
    expect(dialog).toHaveAttribute('open')
    expect(onDismiss).not.toHaveBeenCalled()
    requestClose(dialog)
    await result
    expect(onDismiss.mock.calls).toEqual([['escape']])
  })

  it('treats a native close without cancel as close and clears returnValue', async () => {
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<void>(() => null, { ariaLabel: 'Native close', closedBy: 'any', onDismiss }))
    const dialog = getDialog()
    act(() => dialog.close('ignored'))
    await expect(result).resolves.toBeUndefined()
    expect(dialog.returnValue).toBe('')
    expect(onDismiss.mock.calls).toEqual([['close']])
  })
})

describe('round 2 regressions', () => {
  it('focuses [data-rpm-autofocus] on custom dialog open', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.open<void>(({ resolve }) => (
      <div>
        <button type="button">First</button>
        <button type="button" data-rpm-autofocus="" onClick={() => resolve()}>Target</button>
      </div>
    ), { ariaLabel: 'Custom autofocus' }))
    expect(screen.getByRole('button', { name: 'Target' })).toHaveFocus()
    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })

  it('does not dismiss on cleanup when dialog stays connected (Suspense/Activity hide)', async () => {
    const store = createModalStore()
    const onDismiss = vi.fn()
    const result = store.open<string>(() => null, {
      ariaLabel: 'Connected hide',
      dismissValue: 'hidden',
      onDismiss,
    })
    const app = render(<ModalRoot store={store} />)
    const dialog = screen.getByRole('dialog', { name: 'Connected hide' })
    const isConnectedSpy = vi.spyOn(dialog, 'isConnected', 'get').mockReturnValue(true)
    app.unmount()
    await Promise.resolve()
    expect(store.getSnapshot()).toHaveLength(1)
    expect(onDismiss).not.toHaveBeenCalled()
    isConnectedSpy.mockRestore()
    store.closeAll()
    await expect(result).resolves.toBe('hidden')
  })

  it('does not remount inline renderPrompt when parent re-renders', async () => {
    const user = userEvent.setup()
    function MyPrompt({ resolve }: { resolve: (value: string | null) => void }) {
      const [text, setText] = useState('')
      return (
        <div>
          <input aria-label="Inline input" value={text} onChange={(event) => setText(event.currentTarget.value)} />
          <button type="button" onClick={() => resolve(text)}>Submit</button>
        </div>
      )
    }
    function Host() {
      const [tick, setTick] = useState(0)
      return (
        <>
          <button type="button" onClick={() => setTick((n) => n + 1)}>Rerender {tick}</button>
          <ModalRoot renderPrompt={(props) => <MyPrompt {...props} />} />
        </>
      )
    }

    render(<Host />)
    const result = begin(() => modal.prompt({ title: 'Inline prompt' }))
    const input = screen.getByRole('textbox', { name: 'Inline input' })
    await user.type(input, 'hello')
    await user.click(screen.getByRole('button', { name: 'Rerender 0' }))
    expect(screen.getByRole('button', { name: 'Rerender 1' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Inline input' })).toHaveValue('hello')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await expect(result).resolves.toBe('hello')
  })

  it('catches render errors in ErrorBoundary, rejects the promise, and removes the entry', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const store = createModalStore()
      const boom = new Error('render boom')
      render(<ModalRoot store={store} />)
      const result = begin(() => store.open<string>(() => { throw boom }, { ariaLabel: 'Broken' }))
      await expect(result).rejects.toBe(boom)
      expect(store.getSnapshot()).toHaveLength(0)
    } finally {
      consoleError.mockRestore()
    }
  })

  it('restores focus to the trigger button after closeAll() on stacked modals', async () => {
    render(
      <>
        <button type="button">Open modal</button>
        <ModalRoot />
      </>,
    )
    const trigger = screen.getByRole('button', { name: 'Open modal' })
    trigger.focus()
    expect(trigger).toHaveFocus()

    const first = begin(() => modal.open<void>(() => <button type="button">First action</button>, { ariaLabel: 'First modal' }))
    const second = begin(() => modal.open<void>(() => <button type="button">Second action</button>, { ariaLabel: 'Second modal' }))
    act(() => modal.closeAll())
    await act(async () => {
      await Promise.all([first, second])
      await Promise.resolve()
    })
    expect(trigger).toHaveFocus()
  })

  it('ignores backdrop clicks originating on a positioned child outside dialog bounds', async () => {
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<string>(() => (
      <button type="button">Overflow child</button>
    ), { ariaLabel: 'Overflow guard', closedBy: 'any', dismissValue: 'dismissed', onDismiss }))
    const dialog = getDialog()
    const child = screen.getByRole('button', { name: 'Overflow child' })
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 100, 100))

    fireEvent.pointerDown(child, { clientX: 5, clientY: 5, pointerId: 1, button: 0 })
    fireEvent.pointerUp(child, { clientX: 5, clientY: 5, pointerId: 1, button: 0 })
    expect(dialog).toHaveAttribute('open')
    expect(onDismiss).not.toHaveBeenCalled()

    act(() => result.close())
    await expect(result).resolves.toBe('dismissed')
  })

  it('prevents Escape keydown when closedBy is none', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.confirm({ closedBy: 'none' }))
    const dialog = getDialog()
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    act(() => { dialog.dispatchEvent(event) })
    expect(event.defaultPrevented).toBe(true)
    act(() => result.close())
    await expect(result).resolves.toBe(false)
  })

  it('defaults role to alertdialog for alert and destructive confirm, allowing override', async () => {
    render(<ModalRoot />)
    const alertPromise = begin(() => modal.alert({ title: 'Alert title' }))
    expect(screen.getByRole('alertdialog', { name: 'Alert title' })).toHaveAttribute('role', 'alertdialog')
    act(() => alertPromise.close())
    await alertPromise

    const destructivePromise = begin(() => modal.confirm({ title: 'Delete item', destructive: true }))
    expect(screen.getByRole('alertdialog', { name: 'Delete item' })).toHaveAttribute('role', 'alertdialog')
    act(() => destructivePromise.close())
    await destructivePromise

    const confirmPromise = begin(() => modal.confirm({ title: 'Save item' }))
    const confirmDialog = screen.getByRole('dialog', { name: 'Save item' })
    expect(confirmDialog).not.toHaveAttribute('role')
    act(() => confirmPromise.close())
    await confirmPromise

    const overridePromise = begin(() => modal.open<void>(() => null, {
      ariaLabel: 'Custom role',
      dialogProps: { role: 'dialog' },
    }))
    expect(screen.getByRole('dialog', { name: 'Custom role' })).toHaveAttribute('role', 'dialog')
    act(() => overridePromise.close())
    await overridePromise
  })
})

describe('round 3 regressions', () => {
  it('allows overriding default role via dialogProps on built-in alert and destructive confirm', async () => {
    render(<ModalRoot />)
    const alertPromise = begin(() => modal.alert({
      title: 'Notice',
      dialogProps: { role: 'dialog' },
    }))
    expect(screen.getByRole('dialog', { name: 'Notice' })).toHaveAttribute('role', 'dialog')
    act(() => alertPromise.close())
    await alertPromise

    const confirmPromise = begin(() => modal.confirm({
      title: 'Delete',
      destructive: true,
      dialogProps: { role: 'dialog' },
    }))
    expect(screen.getByRole('dialog', { name: 'Delete' })).toHaveAttribute('role', 'dialog')
    act(() => confirmPromise.close())
    await confirmPromise
  })

  it('skips [data-rpm-autofocus] inside a disabled fieldset and focuses the next enabled candidate', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.open<void>(({ resolve }) => (
      <div>
        <fieldset disabled>
          <button type="button" data-rpm-autofocus="">Disabled candidate</button>
        </fieldset>
        <button type="button" data-rpm-autofocus="" onClick={() => resolve()}>Enabled candidate</button>
      </div>
    ), { ariaLabel: 'Fieldset autofocus' }))
    expect(screen.getByRole('button', { name: 'Enabled candidate' })).toHaveFocus()
    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })

  it('routes zero-arg close() to dismiss, honoring dismissValue and rejectOnDismiss', async () => {
    const user = userEvent.setup()
    render(<ModalRoot />)
    const withDismissValue = begin(() => modal.open<string>(({ close }) => (
      <button type="button" onClick={() => close()}>Close</button>
    ), { ariaLabel: 'Zero-arg dismissValue', dismissValue: 'fallback' }))
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await expect(withDismissValue).resolves.toBe('fallback')

    const withReject = begin(() => modal.open<string>(({ close }) => (
      <button type="button" onClick={() => close()}>Close</button>
    ), { id: 'zero-arg-reject', ariaLabel: 'Zero-arg reject', rejectOnDismiss: true }))
    const rejection = withReject.catch((error: unknown) => error)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    const error = await rejection
    expect(error).toBeInstanceOf(ModalDismissError)
    expect(error).toMatchObject({ reason: 'close', modalId: 'zero-arg-reject' })
  })

  it('does not prevent Escape keydown during IME composition when closedBy is none', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.confirm({ closedBy: 'none' }))
    const dialog = getDialog()
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    Object.defineProperty(event, 'isComposing', { value: true })
    act(() => { dialog.dispatchEvent(event) })
    expect(event.defaultPrevented).toBe(false)
    act(() => result.close())
    await expect(result).resolves.toBe(false)
  })
})

describe('round 4 regressions', () => {
  it('records backdrop reason on native closedBy even when onPointerDown calls preventDefault', async () => {
    const prototype = HTMLDialogElement.prototype
    const original = Object.getOwnPropertyDescriptor(prototype, 'closedBy')
    Object.defineProperty(prototype, 'closedBy', { configurable: true, value: 'any' })
    try {
      render(<ModalRoot />)
      const onDismiss = vi.fn()
      const result = begin(() => modal.open<void>(() => null, {
        ariaLabel: 'Native preventDefault backdrop',
        closedBy: 'any',
        onDismiss,
        dialogProps: {
          onPointerDown: (event) => { event.preventDefault() },
          onPointerUp: (event) => { event.preventDefault() },
        },
      }))
      const dialog = getDialog()
      vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 100, 100))
      fireEvent.pointerDown(dialog, { clientX: 10, clientY: 40, pointerId: 1, button: 0 })
      fireEvent.pointerUp(dialog, { clientX: 10, clientY: 40, pointerId: 1, button: 0 })
      requestClose(dialog)
      await expect(result).resolves.toBeUndefined()
      expect(onDismiss.mock.calls).toEqual([['backdrop']])
    } finally {
      if (original) Object.defineProperty(prototype, 'closedBy', original)
      else Reflect.deleteProperty(prototype, 'closedBy')
    }
  })

  it('focuses [data-rpm-autofocus] after Suspense async content resolves', async () => {
    let resolveContent!: () => void
    let ready = false
    const pending = new Promise<void>((resolve) => {
      resolveContent = () => {
        ready = true
        resolve()
      }
    })
    function AsyncContent({ onDone }: { onDone: () => void }) {
      if (!ready) throw pending
      return (
        <button type="button" data-rpm-autofocus="" onClick={onDone}>
          Loaded button
        </button>
      )
    }

    render(<ModalRoot suspenseFallback={<p>Loading...</p>} />)
    const result = begin(() => modal.open<void>(({ resolve }) => (
      <AsyncContent onDone={() => resolve()} />
    ), { ariaLabel: 'Async autofocus' }))
    expect(screen.getByText('Loading...')).toBeInTheDocument()

    await act(async () => {
      resolveContent()
      await pending
    })
    expect(await screen.findByRole('button', { name: 'Loaded button' })).toHaveFocus()
    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })

  it('falls through unfocusable [data-rpm-autofocus] candidates to the next focusable one', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.open<void>(({ resolve }) => (
      <div>
        <div data-rpm-autofocus="">Not focusable</div>
        <button type="button" data-rpm-autofocus="" onClick={() => resolve()}>Focusable button</button>
      </div>
    ), { ariaLabel: 'Fallback autofocus' }))
    expect(screen.getByRole('button', { name: 'Focusable button' })).toHaveFocus()
    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })

  it('does not steal focus on re-render when an initially disabled [data-rpm-autofocus] button becomes enabled', async () => {
    function DynamicAutofocus({ onResolve }: { onResolve: () => void }) {
      const [enabled, setEnabled] = useState(false)
      return (
        <div>
          <input aria-label="Text input" />
          <button type="button" data-rpm-autofocus="" disabled={!enabled} onClick={onResolve}>
            Confirm action
          </button>
          <button type="button" onClick={() => setEnabled(true)}>
            Enable button
          </button>
        </div>
      )
    }

    function Host() {
      const [tick, setTick] = useState(0)
      return (
        <>
          <button type="button" onClick={() => setTick((n) => n + 1)}>
            Rerender parent {tick}
          </button>
          <ModalRoot />
        </>
      )
    }

    render(<Host />)
    const result = begin(() => modal.open<void>(({ resolve }) => (
      <DynamicAutofocus onResolve={() => resolve()} />
    ), { ariaLabel: 'Stable autofocus' }))

    const input = screen.getByRole('textbox', { name: 'Text input' })
    const target = screen.getByRole('button', { name: 'Confirm action' })
    expect(target).toBeDisabled()

    act(() => {
      input.focus()
    })
    expect(input).toHaveFocus()

    // Enable the button and trigger a parent re-render that re-renders ModalDialog
    fireEvent.click(screen.getByRole('button', { name: 'Enable button' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rerender parent 0' }))
    expect(target).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Rerender parent 1' })).toBeInTheDocument()
    expect(input).toHaveFocus()

    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })

  it('does not dismiss modal 1 when pointerUp fires after modal 2 opens on top', async () => {
    render(<ModalRoot />)
    const onDismiss1 = vi.fn()
    const first = begin(() => modal.open<string>(() => null, {
      ariaLabel: 'First modal',
      closedBy: 'any',
      dismissValue: 'first-dismissed',
      onDismiss: onDismiss1,
    }))
    const dialog1 = screen.getByRole('dialog', { name: 'First modal' })
    vi.spyOn(dialog1, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 100, 100))

    fireEvent.pointerDown(dialog1, { clientX: 10, clientY: 40, pointerId: 1, button: 0 })

    const second = begin(() => modal.open<void>(() => null, {
      ariaLabel: 'Second modal',
      closedBy: 'any',
    }))
    expect(dialog1).toHaveAttribute('data-rpm-top', 'false')

    fireEvent.pointerUp(dialog1, { clientX: 10, clientY: 40, pointerId: 1, button: 0 })
    expect(dialog1).toHaveAttribute('open')
    expect(onDismiss1).not.toHaveBeenCalled()

    act(() => modal.closeAll())
    await expect(first).resolves.toBe('first-dismissed')
    await expect(second).resolves.toBeUndefined()
  })

  it('restores focus to original trigger button when stacked modals close out of order', async () => {
    render(
      <>
        <button type="button">Open stacked</button>
        <ModalRoot />
      </>,
    )
    const trigger = screen.getByRole('button', { name: 'Open stacked' })
    trigger.focus()
    expect(trigger).toHaveFocus()

    const first = begin(() => modal.open<void>(() => (
      <button type="button">First inside</button>
    ), { ariaLabel: 'Stack 1' }))
    const second = begin(() => modal.open<void>(() => (
      <button type="button">Second inside</button>
    ), { ariaLabel: 'Stack 2' }))

    // Close modal 1 first while modal 2 is still open
    act(() => first.close())
    await act(async () => {
      await first
      await Promise.resolve()
    })

    // Now close modal 2; focus should fall back to the original trigger button
    act(() => second.close())
    await act(async () => {
      await second
      await Promise.resolve()
    })
    expect(trigger).toHaveFocus()
  })
})

describe('round 5 regressions', () => {
  it('clears outsidePointer when a higher modal opens so Escape on modal 1 is not misclassified as backdrop', async () => {
    render(<ModalRoot />)
    const onDismiss1 = vi.fn()
    const first = begin(() => modal.open<void>(() => null, {
      ariaLabel: 'First modal',
      closedBy: 'any',
      onDismiss: onDismiss1,
    }))
    const dialog1 = screen.getByRole('dialog', { name: 'First modal' })
    if (!(dialog1 instanceof HTMLDialogElement)) throw new Error('Expected a native dialog.')
    vi.spyOn(dialog1, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 100, 100))

    fireEvent.pointerDown(dialog1, { clientX: 10, clientY: 40, pointerId: 1, button: 0 })

    const second = begin(() => modal.open<void>(() => null, {
      ariaLabel: 'Second modal',
      closedBy: 'any',
    }))
    expect(dialog1).toHaveAttribute('data-rpm-top', 'false')

    act(() => second.close())
    await second
    expect(dialog1).toHaveAttribute('data-rpm-top', 'true')

    requestClose(dialog1)
    await first
    expect(onDismiss1.mock.calls).toEqual([['escape']])
  })

  it('re-runs [data-rpm-autofocus] after StrictMode closes and reopens the dialog', async () => {
    const store = createModalStore()
    const closeSpy = vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) {
      this.removeAttribute('open')
      if (document.activeElement instanceof HTMLElement && this.contains(document.activeElement)) {
        document.activeElement.blur()
      }
    })
    try {
      const result = store.open<void>(() => (
        <div>
          <button type="button">First</button>
          <button type="button" data-rpm-autofocus="">Target</button>
        </div>
      ), { ariaLabel: 'StrictMode autofocus' })

      const app = render(<StrictMode><ModalRoot store={store} /></StrictMode>)
      expect(screen.getByRole('button', { name: 'Target' })).toHaveFocus()

      app.unmount()
      await expect(result).resolves.toBeUndefined()
    } finally {
      closeSpy.mockRestore()
    }
  })

  it('moves focus into still-open modal 1 when modals 2 and 3 close out of order, then restores trigger on modal 1 close', async () => {
    render(
      <>
        <button type="button">Open 3-level stack</button>
        <ModalRoot />
      </>,
    )
    const trigger = screen.getByRole('button', { name: 'Open 3-level stack' })
    trigger.focus()
    expect(trigger).toHaveFocus()

    const first = begin(() => modal.open<void>(() => (
      <button type="button" data-rpm-autofocus="">Modal 1 button</button>
    ), { ariaLabel: 'Modal 1' }))
    const dialog1 = screen.getByRole('dialog', { name: 'Modal 1' })
    const modal1Button = screen.getByRole('button', { name: 'Modal 1 button' })

    const second = begin(() => modal.open<void>(() => (
      <button type="button" data-rpm-autofocus="">Modal 2 button</button>
    ), { ariaLabel: 'Modal 2' }))
    const third = begin(() => modal.open<void>(() => (
      <button type="button" data-rpm-autofocus="">Modal 3 button</button>
    ), { ariaLabel: 'Modal 3' }))

    // Close modal 2 first (while 1 and 3 are open)
    act(() => second.close())
    await act(async () => {
      await second
      await Promise.resolve()
    })

    // Now close modal 3; focus must move into still-open modal 1 (not trigger behind it)
    act(() => third.close())
    await act(async () => {
      await third
      await Promise.resolve()
    })
    expect(dialog1.contains(document.activeElement)).toBe(true)
    expect(modal1Button).toHaveFocus()
    expect(trigger).not.toHaveFocus()

    // Finally close modal 1; focus should return to the original trigger button
    act(() => first.close())
    await act(async () => {
      await first
      await Promise.resolve()
    })
    expect(trigger).toHaveFocus()
  })

  it('focuses [data-rpm-autofocus] inside a <legend> of a disabled <fieldset>', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.open<void>(() => (
      <fieldset disabled>
        <legend>
          <button type="button" data-rpm-autofocus="">Legend</button>
        </legend>
        <button type="button">Disabled sibling</button>
      </fieldset>
    ), { ariaLabel: 'Legend autofocus' }))
    expect(screen.getByRole('button', { name: 'Legend' })).toHaveFocus()
    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })
})

describe('round 6 regressions', () => {
  it('supports distinct T and D types in modal.open dismissValue overload and exports ModalRenderFn', async () => {
    render(<ModalRoot />)
    const renderModal: ModalRenderFn<number> = () => null
    const explicit = begin(() => modal.open<number, null>(renderModal, {
      ariaLabel: 'Distinct dismissValue explicit',
      dismissValue: null,
    }))
    act(() => explicit.close())
    await expect(explicit).resolves.toBeNull()

    const inferred = begin(() => modal.open(({ resolve }) => {
      void resolve
      return null
    }, {
      ariaLabel: 'Distinct dismissValue inferred',
      dismissValue: 'cancelled' as const,
    }))
    act(() => inferred.close())
    const value: unknown | 'cancelled' = await inferred
    expect(value).toBe('cancelled')

    const typedRender = begin(() => modal.open((props: Parameters<ModalRenderFn<number>>[0]) => {
      void props.resolve
      return null
    }, {
      ariaLabel: 'Distinct dismissValue inferred T',
      dismissValue: 'cancelled' as const,
    }))
    act(() => typedRender.close())
    const typedValue: number | 'cancelled' = await typedRender
    expect(typedValue).toBe('cancelled')
  })

  it('skips [data-rpm-autofocus] and [autofocus] inside [inert] or [hidden] containers', async () => {
    render(<ModalRoot />)
    const result = begin(() => modal.open<void>(() => (
      <div>
        <div {...({ inert: '' } as Record<string, unknown>)}>
          <button type="button" data-rpm-autofocus="">Inert data-rpm-autofocus</button>
        </div>
        <div hidden>
          <button type="button" data-rpm-autofocus="">Hidden data-rpm-autofocus</button>
        </div>
        <div {...({ inert: '' } as Record<string, unknown>)}>
          <button type="button" autoFocus>Inert autofocus</button>
        </div>
        <div hidden>
          <button type="button" autoFocus>Hidden autofocus</button>
        </div>
        <button type="button" data-rpm-autofocus="">Visible candidate</button>
      </div>
    ), { ariaLabel: 'Inert and hidden autofocus' }))
    expect(screen.getByRole('button', { name: 'Visible candidate' })).toHaveFocus()
    act(() => result.close())
    await expect(result).resolves.toBeUndefined()
  })

  it('rejects the promise and removes the entry if dialog.showModal() throws', async () => {
    const store = createModalStore()
    const boom = new Error('showModal failed')
    const showModalSpy = vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(() => {
      throw boom
    })
    try {
      render(<ModalRoot store={store} />)
      const result = begin(() => store.open<void>(() => <p>Broken dialog</p>, {
        ariaLabel: 'Broken showModal',
      }))
      await expect(result).rejects.toBe(boom)
      expect(store.getSnapshot()).toHaveLength(0)
    } finally {
      showModalSpy.mockRestore()
    }
  })
})
