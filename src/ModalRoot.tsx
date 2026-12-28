import { createContext, useCallback, useContext, useRef, useState, useSyncExternalStore } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ModalDialog } from './ModalDialog'
import { defaultModalStore } from './store'
import type {
  BuiltInAlertRenderProps,
  BuiltInConfirmRenderProps,
  BuiltInPromptRenderProps,
  ModalStore,
} from './types'

export const ModalStoreContext = createContext<ModalStore>(defaultModalStore)

export interface ModalProviderProps {
  store: ModalStore
  children?: ReactNode
}

export function ModalProvider({ store, children }: ModalProviderProps) {
  return <ModalStoreContext.Provider value={store}>{children}</ModalStoreContext.Provider>
}

export interface ModalRootProps {
  store?: ModalStore
  renderConfirm?: (props: BuiltInConfirmRenderProps) => ReactNode
  renderAlert?: (props: BuiltInAlertRenderProps) => ReactNode
  renderPrompt?: (props: BuiltInPromptRenderProps) => ReactNode
  className?: string
  suspenseFallback?: ReactNode
}

interface HeaderProps {
  title: ReactNode
  description?: ReactNode
  titleId: string
  descriptionId: string
}

function Header({ title, description, titleId, descriptionId }: HeaderProps) {
  return (
    <header data-rpm-header="">
      <h1 id={titleId} data-rpm-title="">{title}</h1>
      {description != null && typeof description !== 'boolean' && (
        <div id={descriptionId} data-rpm-description="">{description}</div>
      )}
    </header>
  )
}

// React handles autoFocus on mount. The attribute also lets showModal pick
// the intended control when the dialog enters the native top layer.
function nativeAutofocus(element: HTMLElement | null) {
  element?.setAttribute('autofocus', '')
}

function DefaultConfirm({ options, resolve, titleId, descriptionId }: BuiltInConfirmRenderProps) {
  const { destructive = false } = options
  return (
    <div data-rpm-content="">
      <Header {...{ titleId, descriptionId }} title={options.title ?? 'Confirm'} description={options.description} />
      <div data-rpm-actions="">
        <button
          type="button"
          data-rpm-button=""
          data-rpm-variant="secondary"
          autoFocus={destructive}
          ref={destructive ? nativeAutofocus : undefined}
          onClick={() => resolve(false)}
        >
          {options.cancelLabel ?? 'Cancel'}
        </button>
        <button
          type="button"
          data-rpm-button=""
          data-rpm-variant={destructive ? 'danger' : 'primary'}
          autoFocus={!destructive}
          ref={destructive ? undefined : nativeAutofocus}
          onClick={() => resolve(true)}
        >
          {options.confirmLabel ?? 'Confirm'}
        </button>
      </div>
    </div>
  )
}

function DefaultAlert({ options, resolve, titleId, descriptionId }: BuiltInAlertRenderProps) {
  return (
    <div data-rpm-content="">
      <Header {...{ titleId, descriptionId }} title={options.title ?? 'Alert'} description={options.description} />
      <div data-rpm-actions="">
        <button
          type="button"
          data-rpm-button=""
          data-rpm-variant="primary"
          autoFocus
          ref={nativeAutofocus}
          onClick={() => resolve()}
        >
          {options.confirmLabel ?? 'OK'}
        </button>
      </div>
    </div>
  )
}

function DefaultPrompt({ options, resolve, titleId, descriptionId }: BuiltInPromptRenderProps) {
  const [value, setValue] = useState(options.defaultValue ?? '')
  const [error, setError] = useState<string>()
  const errorId = `${titleId}-error`
  const inputRef = useRef<HTMLInputElement | null>(null)
  const setInput = useCallback((element: HTMLInputElement | null) => {
    inputRef.current = element
    nativeAutofocus(element)
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = options.validate?.(value)
    if (message) {
      setError(message)
      inputRef.current?.focus()
    } else {
      resolve(value)
    }
  }

  return (
    <form data-rpm-content="" onSubmit={submit}>
      <Header {...{ titleId, descriptionId }} title={options.title ?? 'Prompt'} description={options.description} />
      <div data-rpm-body="">
        <label>
          {options.inputLabel ?? 'Value'}
          <input
            data-rpm-input=""
            type={options.inputType ?? 'text'}
            value={value}
            placeholder={options.placeholder}
            autoFocus
            ref={setInput}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              setValue(event.currentTarget.value)
              setError(undefined)
            }}
          />
        </label>
        {error && <p id={errorId} data-rpm-error="" role="alert">{error}</p>}
      </div>
      <div data-rpm-actions="">
        <button type="button" data-rpm-button="" data-rpm-variant="secondary" onClick={() => resolve(null)}>
          {options.cancelLabel ?? 'Cancel'}
        </button>
        <button type="submit" data-rpm-button="" data-rpm-variant="primary">
          {options.confirmLabel ?? 'OK'}
        </button>
      </div>
    </form>
  )
}

const defaultRenderConfirm = (props: BuiltInConfirmRenderProps) => <DefaultConfirm {...props} />
const defaultRenderAlert = (props: BuiltInAlertRenderProps) => <DefaultAlert {...props} />
const defaultRenderPrompt = (props: BuiltInPromptRenderProps) => <DefaultPrompt {...props} />

export function ModalRoot({
  store: storeOverride,
  renderConfirm = defaultRenderConfirm,
  renderAlert = defaultRenderAlert,
  renderPrompt = defaultRenderPrompt,
  className,
  suspenseFallback,
}: ModalRootProps) {
  const contextStore = useContext(ModalStoreContext)
  const store = storeOverride ?? contextStore
  const stack = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)

  return (
    <>
      {stack.map((entry, index) => (
        <ModalDialog
          key={entry.key}
          entry={entry}
          store={store}
          index={index}
          isTop={index === stack.length - 1}
          className={className}
          suspenseFallback={suspenseFallback}
          render={(props) => {
            switch (entry.kind) {
              case 'custom':
                return entry.render(props)
              case 'confirm':
                return renderConfirm({ ...props, options: entry.options })
              case 'alert':
                return renderAlert({ ...props, options: entry.options })
              case 'prompt':
                return renderPrompt({ ...props, options: entry.options })
            }
          }}
        />
      ))}
    </>
  )
}
