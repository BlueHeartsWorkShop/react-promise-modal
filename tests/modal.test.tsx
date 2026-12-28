import { StrictMode } from 'react'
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
import type { ModalPromise } from '../src'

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
    expect(screen.getByRole('dialog', { name: 'Provider' })).toBeInTheDocument()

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

      act(() => dialog.close())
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

  it('treats a native close without cancel as backdrop and clears returnValue', async () => {
    render(<ModalRoot />)
    const onDismiss = vi.fn()
    const result = begin(() => modal.open<void>(() => null, { ariaLabel: 'Native close', closedBy: 'any', onDismiss }))
    const dialog = getDialog()
    act(() => dialog.close('ignored'))
    await expect(result).resolves.toBeUndefined()
    expect(dialog.returnValue).toBe('')
    expect(onDismiss.mock.calls).toEqual([['backdrop']])
  })
})
