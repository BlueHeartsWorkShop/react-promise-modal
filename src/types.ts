import type { DialogHTMLAttributes, HTMLInputTypeAttribute, ReactNode } from 'react'

export type ModalId = string
export type ClosedBy = 'any' | 'closerequest' | 'none'
export type ModalDismissReason = 'backdrop' | 'escape' | 'close' | 'closeAll' | 'unmount'

export class ModalDismissError extends Error {
  constructor(
    readonly reason: ModalDismissReason,
    readonly modalId: ModalId,
  ) {
    super(`Modal "${modalId}" was dismissed (${reason}).`)
    this.name = 'ModalDismissError'
  }
}

export type ModalPromise<T> = Promise<T> & {
  readonly id: ModalId
  readonly close: (reason?: ModalDismissReason) => void
}

export interface ModalRenderProps<T> {
  id: ModalId
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
  close: (value?: T) => void
  dismiss: (reason?: ModalDismissReason) => void
  isTop: boolean
  index: number
  titleId: string
  descriptionId: string
}

export interface ModalOpenOptions<T> {
  id?: ModalId
  closedBy?: ClosedBy
  dismissValue?: T
  rejectOnDismiss?: boolean
  ariaLabel?: string
  ariaLabelledBy?: string
  ariaDescribedBy?: string
  className?: string
  dialogProps?: Omit<DialogHTMLAttributes<HTMLDialogElement>, 'open' | 'children' | 'onClose' | 'onCancel'>
  onDismiss?: (reason: ModalDismissReason) => void
}

export interface ConfirmOptions {
  title?: ReactNode
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  closedBy?: ClosedBy
  className?: string
  ariaLabel?: string
}

export interface AlertOptions {
  title?: ReactNode
  description?: ReactNode
  confirmLabel?: string
  closedBy?: ClosedBy
  className?: string
  ariaLabel?: string
}

export interface PromptOptions {
  title?: ReactNode
  description?: ReactNode
  defaultValue?: string
  placeholder?: string
  inputLabel?: string
  inputType?: HTMLInputTypeAttribute
  confirmLabel?: string
  cancelLabel?: string
  validate?: (value: string) => string | null | undefined
  closedBy?: ClosedBy
  className?: string
  ariaLabel?: string
}

export interface BuiltInConfirmRenderProps extends ModalRenderProps<boolean> {
  options: ConfirmOptions
}

export interface BuiltInAlertRenderProps extends ModalRenderProps<void> {
  options: AlertOptions
}

export interface BuiltInPromptRenderProps extends ModalRenderProps<string | null> {
  options: PromptOptions
}

export type ModalKind = 'custom' | 'confirm' | 'alert' | 'prompt'

export type ModalContent<T> =
  | { kind: 'custom'; render: (props: ModalRenderProps<T>) => ReactNode }
  | { kind: 'confirm'; options: ConfirmOptions }
  | { kind: 'alert'; options: AlertOptions }
  | { kind: 'prompt'; options: PromptOptions }

export type ModalEntry<T = unknown> = ModalContent<T> & {
  readonly id: ModalId
  readonly key: number
  readonly dialogOptions: ModalOpenOptions<T>
}

export interface ModalStore {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => readonly ModalEntry[]
  getServerSnapshot: () => readonly ModalEntry[]
  open: <T>(render: (props: ModalRenderProps<T>) => ReactNode, options?: ModalOpenOptions<T>) => ModalPromise<T>
  confirm: (options?: ConfirmOptions | string) => ModalPromise<boolean>
  alert: (options?: AlertOptions | string) => ModalPromise<void>
  prompt: (options?: PromptOptions | string) => ModalPromise<string | null>
  close: (id: ModalId) => void
  closeTop: () => void
  closeAll: () => void
  resolve: <T>(id: ModalId, value: T) => void
  reject: (id: ModalId, reason?: unknown) => void
  dismiss: (id: ModalId, reason?: ModalDismissReason) => void
}
