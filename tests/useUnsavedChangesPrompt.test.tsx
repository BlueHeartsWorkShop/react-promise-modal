import { act, renderHook, screen } from '@testing-library/react'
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
    expect(screen.getByRole('dialog', { name: 'Discard the draft?' })).toBeInTheDocument()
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
    expect(screen.getByRole('dialog', { name: 'Unsaved changes' })).toBeInTheDocument()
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
})
