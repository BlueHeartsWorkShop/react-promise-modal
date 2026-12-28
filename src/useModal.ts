import { useContext, useSyncExternalStore } from 'react'
import { ModalStoreContext } from './ModalRoot'
import type { ModalStore } from './types'

export function useModal(storeOverride?: ModalStore) {
  const contextStore = useContext(ModalStoreContext)
  const store = storeOverride ?? contextStore
  const stack = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)
  const { open, confirm, alert, prompt, close, closeTop, closeAll } = store
  return { stack, isOpen: stack.length > 0, count: stack.length, open, confirm, alert, prompt, close, closeTop, closeAll }
}
