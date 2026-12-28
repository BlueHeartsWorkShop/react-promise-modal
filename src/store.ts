import { ModalDismissError } from './types'
import type {
  AlertOptions,
  ConfirmOptions,
  ModalContent,
  ModalDismissReason,
  ModalEntry,
  ModalId,
  ModalOpenOptions,
  ModalPromise,
  ModalRenderFn,
  ModalStore,
  PromptOptions,
} from './types'

const EMPTY_STACK: readonly ModalEntry[] = Object.freeze([])
let nextKey = 0

type Settlement =
  | { type: 'resolve'; value: unknown }
  | { type: 'reject'; reason: unknown }
  | { type: 'dismiss'; reason: ModalDismissReason }

function normalizeOptions<T extends object>(options?: T | string): T | { description?: string } {
  return typeof options === 'string' ? { description: options } : (options ?? {})
}

function pickDialogOptions({ closedBy, className, ariaLabel, dialogProps }: ConfirmOptions | AlertOptions | PromptOptions) {
  return {
    ...(closedBy !== undefined && { closedBy }),
    ...(className !== undefined && { className }),
    ...(ariaLabel !== undefined && { ariaLabel }),
    ...(dialogProps !== undefined && { dialogProps }),
  }
}

export function createModalStore(): ModalStore {
  let stack = EMPTY_STACK
  const listeners = new Set<() => void>()
  const pending = new Map<ModalId, (settlement: Settlement) => void>()

  function publish() {
    for (const listener of Array.from(listeners)) listener()
  }

  function settle(id: ModalId, settlement: Settlement) {
    const complete = pending.get(id)
    if (!complete) return
    pending.delete(id)
    stack = Object.freeze(stack.filter((entry) => entry.id !== id))
    try {
      complete(settlement)
    } finally {
      publish()
    }
  }

  function dismiss(id: ModalId, reason: ModalDismissReason = 'close') {
    settle(id, { type: 'dismiss', reason })
  }

  function enqueue<T>(
    content: ModalContent<T>,
    options: ModalOpenOptions<T>,
  ): ModalPromise<T> {
    const key = ++nextKey
    let id = options.id
    if (id === undefined) {
      id = `rpm-${key}`
      while (pending.has(id)) id = `rpm-${++nextKey}`
    }
    if (pending.has(id)) throw new Error(`A modal with id "${id}" is already open.`)

    const modalId = id
    const dialogOptions = { ...options }
    const entry: ModalEntry = { ...content, id: modalId, key, dialogOptions }
    const promise = new Promise<T>((resolve, reject) => {
      pending.set(modalId, (settlement) => {
        switch (settlement.type) {
          case 'resolve':
            resolve(settlement.value as T)
            break
          case 'reject':
            reject(settlement.reason)
            break
          case 'dismiss':
            if (dialogOptions.rejectOnDismiss) {
              reject(new ModalDismissError(settlement.reason, modalId))
            } else {
              resolve(dialogOptions.dismissValue as T)
            }
            dialogOptions.onDismiss?.(settlement.reason)
            break
        }
      })
    })
    const result = Object.defineProperties(promise, {
      id: { value: modalId },
      close: {
        value: (reason?: ModalDismissReason) => {
          if (stack.includes(entry)) dismiss(modalId, reason)
        },
      },
    }) as ModalPromise<T>

    stack = Object.freeze([...stack, entry])
    publish()
    return result
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => stack,
    getServerSnapshot: () => EMPTY_STACK,
    open: ((render: ModalRenderFn<unknown>, options: ModalOpenOptions<unknown> = {}) =>
      enqueue({ kind: 'custom', render }, options)) as ModalStore['open'],
    confirm(input) {
      const options = normalizeOptions(input)
      return enqueue<boolean>({ kind: 'confirm', options }, { ...pickDialogOptions(options), dismissValue: false })
    },
    alert(input) {
      const options = normalizeOptions(input)
      return enqueue<void>({ kind: 'alert', options }, { ...pickDialogOptions(options), dismissValue: undefined })
    },
    prompt(input) {
      const options = normalizeOptions(input)
      return enqueue<string | null>({ kind: 'prompt', options }, { ...pickDialogOptions(options), dismissValue: null })
    },
    close: (id) => dismiss(id),
    closeTop() {
      const entry = stack.at(-1)
      if (entry) dismiss(entry.id)
    },
    closeAll() {
      if (stack.length === 0) return
      const completions = Array.from(pending.values()).reverse()
      pending.clear()
      stack = EMPTY_STACK

      const errors: unknown[] = []
      for (const complete of completions) {
        try {
          complete({ type: 'dismiss', reason: 'closeAll' })
        } catch (error) {
          errors.push(error)
        }
      }
      publish()
      if (errors.length > 0) throw new AggregateError(errors, 'Modal dismissal callbacks failed.')
    },
    resolve: (id, value) => settle(id, { type: 'resolve', value }),
    reject: (id, reason) => settle(id, { type: 'reject', reason }),
    dismiss,
  }
}

export const defaultModalStore = createModalStore()
const { open, confirm, alert, prompt, close, closeTop, closeAll } = defaultModalStore
export const modal = { open, confirm, alert, prompt, close, closeTop, closeAll }
