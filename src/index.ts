export { ModalProvider, ModalRoot, ModalStoreContext } from './ModalRoot'
export type { ModalProviderProps, ModalRootProps } from './ModalRoot'
export { createModalStore, defaultModalStore, modal } from './store'
export { ModalDismissError } from './types'
export type {
  AlertOptions,
  BuiltInAlertRenderProps,
  BuiltInConfirmRenderProps,
  BuiltInPromptRenderProps,
  ClosedBy,
  ConfirmOptions,
  ModalDismissReason,
  ModalEntry,
  ModalId,
  ModalKind,
  ModalOpenOptions,
  ModalPromise,
  ModalRenderFn,
  ModalRenderProps,
  ModalStore,
  PromptOptions,
} from './types'
export { useModal } from './useModal'
export { useUnsavedChangesPrompt } from './useUnsavedChangesPrompt'
export type { UnsavedChangesPromptOptions } from './useUnsavedChangesPrompt'
