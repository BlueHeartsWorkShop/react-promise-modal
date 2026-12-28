import { useCallback, useContext, useEffect, useRef } from 'react'
import { ModalStoreContext } from './ModalRoot'
import type { ConfirmOptions, ModalPromise } from './types'

export interface UnsavedChangesPromptOptions {
  enableBeforeUnload?: boolean
  confirmOptions?: ConfirmOptions
}

export function useUnsavedChangesPrompt(
  when: boolean,
  { enableBeforeUnload = true, confirmOptions }: UnsavedChangesPromptOptions = {},
) {
  const store = useContext(ModalStoreContext)
  const confirmOptionsRef = useRef(confirmOptions)
  confirmOptionsRef.current = confirmOptions
  const pendingPromptRef = useRef<ModalPromise<boolean> | null>(null)

  useEffect(() => () => {
    pendingPromptRef.current?.close('unmount')
    pendingPromptRef.current = null
  }, [store])

  useEffect(() => {
    if (!when && pendingPromptRef.current) {
      pendingPromptRef.current.close('unmount')
      pendingPromptRef.current = null
    }
  }, [when])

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
    if (pendingPromptRef.current) return pendingPromptRef.current

    const prompt = store.confirm({
      title: 'Unsaved changes',
      description: 'You have unsaved changes. Are you sure you want to leave?',
      confirmLabel: 'Leave',
      cancelLabel: 'Stay',
      destructive: true,
      ...confirmOptionsRef.current,
    })
    pendingPromptRef.current = prompt
    // then() rather than finally(): a rejected prompt must not leave a second unhandled promise.
    const clear = () => {
      if (pendingPromptRef.current === prompt) pendingPromptRef.current = null
    }
    void prompt.then(clear, clear)
    return prompt
  }, [when, store])

  const guard = useCallback(async <T,>(action: () => T | Promise<T>): Promise<T | undefined> => {
    if (await confirmLeave()) return action()
    return undefined
  }, [confirmLeave])

  return { isBlocked: when, confirmLeave, guard }
}
