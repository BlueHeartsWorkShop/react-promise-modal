import { act, render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createModalStore, ModalProvider, ModalRoot, useUnsavedChangesPrompt } from '../src'
import type { UnsavedChangesPromptOptions } from '../src'

function setup(when: boolean, options?: UnsavedChangesPromptOptions) {
  const store = createModalStore()
  const hook = renderHook(
    (blocked: boolean) => useUnsavedChangesPrompt(blocked, options),
    {
      initialProps: when,
      wrapper: ({ children }) => (
        <ModalProvider store={store}>
          {children}
          <ModalRoot />
        </ModalProvider>
      ),
    },
  )
  return { ...hook, store }
}

function beforeUnload() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

describe('useUnsavedChangesPrompt', () => {
  it('attaches beforeunload only while dirty and removes it on unmount', () => {
    const { result, rerender, unmount } = setup(false)
    expect(result.current.isBlocked).toBe(false)
    expect(beforeUnload()).toBe(false)

    rerender(true)
    expect(result.current.isBlocked).toBe(true)
    expect(beforeUnload()).toBe(true)

    rerender(false)
    expect(beforeUnload()).toBe(false)
    rerender(true)
    unmount()
    expect(beforeUnload()).toBe(false)
  })

  it('allows disabling beforeunload while preserving the in-app prompt', async () => {
    const user = userEvent.setup()
    const { result } = setup(true, {
      enableBeforeUnload: false,
      confirmOptions: { title: 'Discard the draft?', cancelLabel: 'Keep editing' },
    })
    expect(beforeUnload()).toBe(false)

    let accepted!: Promise<boolean>
    act(() => { accepted = result.current.confirmLeave() })
    expect(screen.getByRole('alertdialog', { name: 'Discard the draft?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    await expect(accepted).resolves.toBe(false)
  })

  it('resolves true immediately when clean and asks for confirmation when dirty', async () => {
    const user = userEvent.setup()
    const { result, rerender, store } = setup(false)
    await expect(result.current.confirmLeave()).resolves.toBe(true)
    expect(store.getSnapshot()).toHaveLength(0)

    rerender(true)
    let accepted!: Promise<boolean>
    act(() => { accepted = result.current.confirmLeave() })
    expect(screen.getByRole('alertdialog', { name: 'Unsaved changes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stay' })).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Leave' }))
    await expect(accepted).resolves.toBe(true)
  })

  it('runs and returns the guarded action after confirmation', async () => {
    const user = userEvent.setup()
    const { result } = setup(true)
    const action = vi.fn(async () => 42)
    let guarded!: Promise<number | undefined>
    act(() => { guarded = result.current.guard(action) })
    expect(action).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Leave' }))
    await expect(guarded).resolves.toBe(42)
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('skips the action when the user stays', async () => {
    const user = userEvent.setup()
    const { result } = setup(true)
    const action = vi.fn(() => 'left')
    let guarded!: Promise<string | undefined>
    act(() => { guarded = result.current.guard(action) })
    await user.click(screen.getByRole('button', { name: 'Stay' }))
    await expect(guarded).resolves.toBeUndefined()
    expect(action).not.toHaveBeenCalled()
  })

  it('shares one dialog between concurrent confirmLeave and guard calls', async () => {
    const user = userEvent.setup()
    const { result, store } = setup(true)
    const action = vi.fn(() => 'left')
    let first!: Promise<boolean>
    let second!: Promise<boolean>
    let guarded!: Promise<string | undefined>
    act(() => {
      first = result.current.confirmLeave()
      second = result.current.confirmLeave()
      guarded = result.current.guard(action)
    })
    expect(store.getSnapshot()).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Leave' }))
    await expect(Promise.all([first, second, guarded])).resolves.toEqual([true, true, 'left'])

    act(() => { void result.current.confirmLeave() })
    expect(store.getSnapshot()).toHaveLength(1)
    act(() => store.closeAll())
  })

  it('closes a pending dialog with false when the hook unmounts', async () => {
    const store = createModalStore()
    let confirmLeave!: () => Promise<boolean>
    function Editor() {
      confirmLeave = useUnsavedChangesPrompt(true).confirmLeave
      return null
    }
    const tree = (editing: boolean) => (
      <ModalProvider store={store}>
        {editing && <Editor />}
        <ModalRoot />
      </ModalProvider>
    )
    const app = render(tree(true))
    let accepted!: Promise<boolean>
    act(() => { accepted = confirmLeave() })
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    app.rerender(tree(false))
    await expect(accepted).resolves.toBe(false)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('keeps callbacks stable across inline confirmOptions and uses the latest ones', () => {
    const store = createModalStore()
    const { result, rerender } = renderHook(
      (title: string) => useUnsavedChangesPrompt(true, { confirmOptions: { title } }),
      {
        initialProps: 'First',
        wrapper: ({ children }) => (
          <ModalProvider store={store}>
            {children}
            <ModalRoot />
          </ModalProvider>
        ),
      },
    )
    const { confirmLeave, guard } = result.current
    rerender('Second')
    expect(result.current.confirmLeave).toBe(confirmLeave)
    expect(result.current.guard).toBe(guard)
    act(() => { void confirmLeave() })
    expect(screen.getByRole('alertdialog', { name: 'Second' })).toBeInTheDocument()
    act(() => store.closeAll())
  })

  it('dismisses a stale pending prompt when when flips from true to false and opens a fresh one later', async () => {
    const user = userEvent.setup()
    const { result, rerender, store } = setup(true)
    let first!: Promise<boolean>
    act(() => { first = result.current.confirmLeave() })
    expect(screen.getByRole('alertdialog', { name: 'Unsaved changes' })).toBeInTheDocument()

    rerender(false)
    await expect(first).resolves.toBe(false)
    expect(store.getSnapshot()).toHaveLength(0)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    rerender(true)
    let second!: Promise<boolean>
    act(() => { second = result.current.confirmLeave() })
    expect(second).not.toBe(first)
    expect(screen.getByRole('alertdialog', { name: 'Unsaved changes' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Leave' }))
    await expect(second).resolves.toBe(true)
  })

  it('closes a stale pending prompt and clears ref when the context store changes', async () => {
    const user = userEvent.setup()
    const storeA = createModalStore()
    const storeB = createModalStore()
    let confirmLeave!: () => Promise<boolean>
    function Editor() {
      confirmLeave = useUnsavedChangesPrompt(true).confirmLeave
      return null
    }
    const tree = (store: ReturnType<typeof createModalStore>) => (
      <ModalProvider store={store}>
        <Editor />
        <ModalRoot />
      </ModalProvider>
    )

    const app = render(tree(storeA))
    let first!: Promise<boolean>
    act(() => { first = confirmLeave() })
    expect(storeA.getSnapshot()).toHaveLength(1)

    app.rerender(tree(storeB))
    await expect(first).resolves.toBe(false)
    expect(storeA.getSnapshot()).toHaveLength(0)

    let second!: Promise<boolean>
    act(() => { second = confirmLeave() })
    expect(second).not.toBe(first)
    expect(storeB.getSnapshot()).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'Leave' }))
    await expect(second).resolves.toBe(true)
  })
})
