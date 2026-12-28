import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { ModalDismissReason, ModalEntry, ModalRenderProps, ModalStore } from './types'

const useDialogEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

interface ModalDialogProps {
  entry: ModalEntry
  store: ModalStore
  index: number
  isTop: boolean
  className?: string
  render: (props: ModalRenderProps<unknown>) => ReactNode
}

function isOutside(event: PointerEvent<HTMLDialogElement>) {
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
}

export function ModalDialog({ entry, store, index, isTop, className, render }: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const mounted = useRef(false)
  const pendingReason = useRef<ModalDismissReason | undefined>(undefined)
  const outsidePointer = useRef<number | undefined>(undefined)
  const labelId = useId()
  const titleId = `${labelId}-title`
  const descriptionId = `${labelId}-description`
  const { id, dialogOptions } = entry
  const { closedBy = 'closerequest', ariaLabel, ariaLabelledBy, ariaDescribedBy, dialogProps } = dialogOptions
  const { onPointerDown, onPointerUp, onPointerCancel, ...attributes } = dialogProps ?? {}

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

  useDialogEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    mounted.current = true
    pendingReason.current = undefined
    outsidePointer.current = undefined
    if (!dialog.open && store.getSnapshot().includes(entry)) dialog.showModal()

    return () => {
      mounted.current = false
      dialog.close()
      // A StrictMode effect replay reopens the same dialog before this runs.
      queueMicrotask(() => {
        if (!mounted.current && store.getSnapshot().includes(entry)) {
          store.dismiss(id, 'unmount')
        }
      })
    }
  }, [entry, id, store])

  const usesPointerFallback = () =>
    closedBy === 'any' && isTop && !('closedBy' in HTMLDialogElement.prototype)
  const names = [className, dialogOptions.className, dialogProps?.className].filter(Boolean).join(' ')
  const hasDescription = entry.kind !== 'custom' &&
    entry.options.description != null && typeof entry.options.description !== 'boolean'

  return (
    <dialog
      {...attributes}
      {...({ closedby: closedBy } as Record<string, unknown>)}
      ref={dialogRef}
      className={names || undefined}
      aria-label={ariaLabel ?? dialogProps?.['aria-label']}
      aria-labelledby={(ariaLabel ?? dialogProps?.['aria-label']) === undefined
        ? (ariaLabelledBy ?? dialogProps?.['aria-labelledby'] ?? titleId)
        : undefined}
      aria-describedby={ariaDescribedBy ?? dialogProps?.['aria-describedby'] ?? (hasDescription ? descriptionId : undefined)}
      data-rpm-dialog=""
      data-rpm-top={isTop ? 'true' : 'false'}
      data-rpm-kind={entry.kind}
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (usesPointerFallback() && event.button === 0) {
          outsidePointer.current = !event.defaultPrevented && isOutside(event) ? event.pointerId : undefined
        }
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event)
        const startedOutside = outsidePointer.current !== undefined && outsidePointer.current === event.pointerId
        if (startedOutside) outsidePointer.current = undefined
        if (startedOutside && usesPointerFallback() && !event.defaultPrevented && isOutside(event)) {
          dismiss('backdrop')
        }
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event)
        if (outsidePointer.current === event.pointerId) outsidePointer.current = undefined
      }}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return
        if (closedBy === 'none') event.preventDefault()
        else pendingReason.current = 'escape'
      }}
      onClose={(event) => {
        const dialog = event.currentTarget
        if (event.target !== dialog) return
        dialog.returnValue = ''
        if (dialog.open || !mounted.current) return
        const reason = pendingReason.current ?? 'backdrop'
        pendingReason.current = undefined
        dismiss(reason)
      }}
    >
      {render({ id, resolve, reject, close: resolve, dismiss, isTop, index, titleId, descriptionId })}
    </dialog>
  )
}
