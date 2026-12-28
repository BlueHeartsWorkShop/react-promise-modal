import { useCallback, useContext, useEffect } from 'react'
import { ModalStoreContext } from './ModalRoot'
import type { ConfirmOptions } from './types'

export interface UnsavedChangesPromptOptions {
  enableBeforeUnload?: boolean
  confirmOptions?: ConfirmOptions
}

export function useUnsavedChangesPrompt(
  when: boolean,
  { enableBeforeUnload = true, confirmOptions }: UnsavedChangesPromptOptions = {},
) {
  const store = useContext(ModalStoreContext)

  useEffect(() => {
    if (!when || !enableBeforeUnload) return

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [when, enableBeforeUnload])

  const confirmLeave = useCallback(async () => {
    if (!when) return true
    return store.confirm({
      title: 'Unsaved changes',
      description: 'You have unsaved changes. Are you sure you want to leave?',
      confirmLabel: 'Leave',
      cancelLabel: 'Stay',
      destructive: true,
      ...confirmOptions,
    })
  }, [when, store, confirmOptions])

  const guard = useCallback(async <T,>(action: () => T | Promise<T>): Promise<T | undefined> => {
    if (await confirmLeave()) return action()
    return undefined
  }, [confirmLeave])

  return { isBlocked: when, confirmLeave, guard }
}
