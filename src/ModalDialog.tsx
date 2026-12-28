import { Component, Suspense, useCallback, useEffect, useId, useLayoutEffect, useRef } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { ModalDismissReason, ModalEntry, ModalRenderProps, ModalStore } from './types'

const useDialogEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const rootFocusByDialog = new WeakMap<HTMLDialogElement, HTMLElement>()

interface ModalDialogProps {
  entry: ModalEntry
  store: ModalStore
  index: number
  isTop: boolean
  className?: string
  suspenseFallback?: ReactNode
  render: (props: ModalRenderProps<unknown>) => ReactNode
}

interface ModalErrorBoundaryProps {
  onError: (error: unknown) => void
  children: ReactNode
}

interface ModalErrorBoundaryState {
  hasError: boolean
}

class ModalErrorBoundary extends Component<ModalErrorBoundaryProps, ModalErrorBoundaryState> {
  state: ModalErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ModalErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error)
  }

  render() {
    return this.state.hasError ? null : this.props.children
  }
}

function isDisabled(element: HTMLElement): boolean {
  try {
    return element.matches(':disabled')
  } catch {
    return 'disabled' in element && Boolean((element as HTMLButtonElement).disabled)
  }
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'iframe',
  'object',
  'embed',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]:not([contenteditable="false"])',
].join(',')

function focusFirstFocusable(dialog: HTMLDialogElement): boolean {
  for (const candidate of dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) {
    if (isDisabled(candidate) || candidate.closest('[inert], [hidden]')) continue
    if (candidate.tabIndex >= 0) {
      candidate.focus()
      if (document.activeElement === candidate) return true
    }
  }
  return false
}

function focusAutofocus(dialog: HTMLDialogElement): boolean {
  for (const candidate of dialog.querySelectorAll<HTMLElement>('[data-rpm-autofocus]')) {
    if (isDisabled(candidate) || candidate.closest('[inert], [hidden]')) continue
    candidate.focus()
    if (document.activeElement === candidate) return true
  }
  for (const candidate of dialog.querySelectorAll<HTMLElement>('[autofocus]')) {
    if (isDisabled(candidate) || candidate.closest('[inert], [hidden]')) continue
    candidate.focus()
    if (document.activeElement === candidate) return true
  }
  return false
}

function ModalContent({
  render,
  renderProps,
  onCommit,
}: {
  render: (props: ModalRenderProps<unknown>) => ReactNode
  renderProps: ModalRenderProps<unknown>
  onCommit: () => void
}) {
  useDialogEffect(() => {
    onCommit()
  }, [onCommit])
  return <>{render(renderProps)}</>
}

function isOutside(event: PointerEvent<HTMLDialogElement>) {
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
}

export function ModalDialog({ entry, store, index, isTop, className, suspenseFallback, render }: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const mounted = useRef(false)
  const didAutofocusRef = useRef(false)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const fallbackFocusRef = useRef<HTMLElement | null>(null)
  const pendingReason = useRef<ModalDismissReason | undefined>(undefined)
  const outsidePointer = useRef<number | undefined>(undefined)
  const reasonTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const labelId = useId()
  const titleId = `${labelId}-title`
  const descriptionId = `${labelId}-description`
  const { id, dialogOptions } = entry
  const { closedBy = 'closerequest', ariaLabel, ariaLabelledBy, ariaDescribedBy, dialogProps } = dialogOptions
  const { onPointerDown, onPointerUp, onPointerCancel, onKeyDown, ...attributes } = dialogProps ?? {}
  const defaultRole =
    entry.kind === 'alert' || (entry.kind === 'confirm' && entry.options.destructive)
      ? 'alertdialog'
      : undefined
  const role = dialogProps?.role ?? defaultRole

  const isActive = () => store.getSnapshot().includes(entry)
  const dismiss = (reason?: ModalDismissReason) => {
    if (isActive()) store.dismiss(id, reason)
  }
  const resolve = (value: unknown) => {
    if (isActive()) store.resolve(id, value)
  }
  const reject = (reason?: unknown) => {
    if (isActive()) store.reject(id, reason)
  }
  const close = (...args: [value?: unknown]) => {
    if (args.length === 0) dismiss('close')
    else resolve(args[0])
  }

  const tryAutofocus = useCallback(() => {
    const dialog = dialogRef.current
    if (!dialog || !dialog.open || didAutofocusRef.current) return
    if (focusAutofocus(dialog)) didAutofocusRef.current = true
  }, [])

  useDialogEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    mounted.current = true
    pendingReason.current = undefined
    outsidePointer.current = undefined
    if (dialog.isConnected && !dialog.open && store.getSnapshot().includes(entry)) {
      if (previousFocusRef.current === null) {
        const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
        previousFocusRef.current = active
        const parentDialog = active?.closest<HTMLDialogElement>('dialog[data-rpm-dialog]') ?? null
        fallbackFocusRef.current = parentDialog ? (rootFocusByDialog.get(parentDialog) ?? null) : null
        const rootFocus = fallbackFocusRef.current ?? active
        if (rootFocus) rootFocusByDialog.set(dialog, rootFocus)
      }
      try {
        dialog.showModal()
      } catch (error) {
        reject(error)
        return
      }
      tryAutofocus()
    }

    const activeDialog = dialog
    return () => {
      mounted.current = false
      clearTimeout(reasonTimer.current)
      if (activeDialog.open) {
        activeDialog.close()
        didAutofocusRef.current = false
      }
      // A StrictMode effect replay reopens the same dialog before this runs,
      // and Suspense / <Activity> hiding keeps the DOM node connected.
      queueMicrotask(() => {
        if (!mounted.current && !activeDialog.isConnected && store.getSnapshot().includes(entry)) {
          store.dismiss(id, 'unmount')
        }
        if (
          !mounted.current &&
          !activeDialog.isConnected &&
          (!document.activeElement || document.activeElement === document.body)
        ) {
          const remainingOpen = Array.from(
            document.querySelectorAll<HTMLDialogElement>('dialog[data-rpm-dialog][open]'),
          ).at(-1)
          if (remainingOpen) {
            if (
              previousFocusRef.current?.isConnected &&
              remainingOpen.contains(previousFocusRef.current)
            ) {
              previousFocusRef.current.focus()
              if (document.activeElement === previousFocusRef.current) return
            }
            if (!focusFirstFocusable(remainingOpen)) {
              remainingOpen.focus()
            }
          } else {
            const target = previousFocusRef.current?.isConnected
              ? previousFocusRef.current
              : fallbackFocusRef.current?.isConnected
                ? fallbackFocusRef.current
                : null
            target?.focus()
          }
        }
      })
    }
  }, [entry, id, store, tryAutofocus])

  useDialogEffect(() => {
    if (!isTop) outsidePointer.current = undefined
  }, [isTop])

  const names = [className, dialogOptions.className, dialogProps?.className].filter(Boolean).join(' ')
  const hasDescription = entry.kind !== 'custom' &&
    entry.options.description != null && typeof entry.options.description !== 'boolean'

  return (
    <dialog
      {...attributes}
      {...({ closedby: closedBy } as Record<string, unknown>)}
      ref={dialogRef}
      role={role}
      className={names || undefined}
      aria-label={ariaLabel ?? dialogProps?.['aria-label']}
      aria-labelledby={(ariaLabel ?? dialogProps?.['aria-label']) === undefined
        ? (ariaLabelledBy ?? dialogProps?.['aria-labelledby'] ?? titleId)
        : undefined}
      aria-describedby={ariaDescribedBy ?? dialogProps?.['aria-describedby'] ?? (hasDescription ? descriptionId : undefined)}
      data-rpm-dialog=""
      data-rpm-top={isTop ? 'true' : 'false'}
      data-rpm-kind={entry.kind}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (
          !event.defaultPrevented &&
          !event.nativeEvent.isComposing &&
          event.keyCode !== 229 &&
          closedBy === 'none' &&
          event.key === 'Escape'
        ) {
          event.preventDefault()
        }
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        outsidePointer.current = undefined
        const hasNativeClosedBy = 'closedBy' in HTMLDialogElement.prototype
        // Tracked on native closedBy browsers too, to tell a backdrop cancel from Escape.
        if (
          closedBy === 'any' &&
          store.getSnapshot().at(-1) === entry &&
          event.button === 0 &&
          (hasNativeClosedBy || !event.defaultPrevented) &&
          event.target === event.currentTarget &&
          isOutside(event)
        ) {
          outsidePointer.current = event.pointerId
        }
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event)
        if (store.getSnapshot().at(-1) !== entry) {
          outsidePointer.current = undefined
          return
        }
        const startedOutside = outsidePointer.current !== undefined && outsidePointer.current === event.pointerId
        outsidePointer.current = undefined
        const hasNativeClosedBy = 'closedBy' in HTMLDialogElement.prototype
        if (
          !startedOutside ||
          (!hasNativeClosedBy && event.defaultPrevented) ||
          event.target !== event.currentTarget ||
          !isOutside(event)
        ) return
        if (!hasNativeClosedBy) {
          dismiss('backdrop')
          return
        }
        pendingReason.current = 'backdrop'
        clearTimeout(reasonTimer.current)
        // Not a microtask: those can run before the browser's own light dismiss.
        reasonTimer.current = setTimeout(() => { pendingReason.current = undefined })
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event)
        if (outsidePointer.current === event.pointerId) outsidePointer.current = undefined
      }}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return
        if (closedBy === 'none') {
          event.preventDefault()
          return
        }
        // The close event is queued, so keep the reason until it arrives.
        clearTimeout(reasonTimer.current)
        pendingReason.current = pendingReason.current === 'backdrop' || outsidePointer.current !== undefined
          ? 'backdrop'
          : 'escape'
      }}
      onClose={(event) => {
        const dialog = event.currentTarget
        if (event.target !== dialog) return
        dialog.returnValue = ''
        if (dialog.open || !mounted.current) return
        const reason = pendingReason.current ?? (outsidePointer.current !== undefined ? 'backdrop' : 'close')
        clearTimeout(reasonTimer.current)
        pendingReason.current = undefined
        outsidePointer.current = undefined
        dismiss(reason)
      }}
    >
      <ModalErrorBoundary onError={reject}>
        <Suspense fallback={suspenseFallback ?? null}>
          <ModalContent
            render={render}
            renderProps={{ id, resolve, reject, close, dismiss, isTop, index, titleId, descriptionId }}
            onCommit={tryAutofocus}
          />
        </Suspense>
      </ModalErrorBoundary>
    </dialog>
  )
}
