import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ModalDismissError, ModalRoot, useModal, useUnsavedChangesPrompt } from '../src'
import type { ClosedBy } from '../src'
import '../src/styles.css'
import './demo.css'

let nextStackId = 0

function App() {
  const { open, confirm, alert, prompt, closeAll, count } = useModal()
  const [closedBy, setClosedBy] = useState<ClosedBy>('closerequest')
  const [result, setResult] = useState('Choose a dialog to see what its promise returns.')
  const [draft, setDraft] = useState('')
  const { guard } = useUnsavedChangesPrompt(draft.length > 0)

  async function openStack() {
    const descriptionId = `rpm-demo-stack-description-${++nextStackId}`
    try {
      const value = await open<string>(({ titleId, index, isTop, resolve }) => (
        <div data-rpm-content="">
          <header data-rpm-header="">
            <h1 id={titleId} data-rpm-title="">Custom dialog</h1>
            <p id={descriptionId} data-rpm-description="">
              Stack position {index + 1}. {isTop ? 'Top dialog' : 'Another dialog is on top'}.
            </p>
            <p>Open a second dialog or resolve this promise with a value.</p>
          </header>
          <div data-rpm-actions="">
            <button data-rpm-button="" onClick={() => void alert({ title: 'Nested alert', closedBy })}>
              Open nested alert
            </button>
            <button data-rpm-button="" onClick={closeAll}>Close all</button>
            <button data-rpm-button="" data-rpm-variant="primary" onClick={() => resolve('custom value')}>
              Resolve
            </button>
          </div>
        </div>
      ), { ariaDescribedBy: descriptionId, closedBy, rejectOnDismiss: true })
      setResult(`Custom dialog resolved with "${value}".`)
    } catch (error) {
      if (!(error instanceof ModalDismissError)) throw error
      setResult(`Custom dialog dismissed with reason "${error.reason}".`)
    }
  }

  return (
    <main>
      <header>
        <h1>React Promise Modal</h1>
        <p>Open native dialogs, stack them, and await a typed response.</p>
      </header>

      <section aria-labelledby="examples">
        <h2 id="examples">Dialog examples</h2>
        <label>
          Dismissal behavior
          <select value={closedBy} onChange={(event) => setClosedBy(event.currentTarget.value as ClosedBy)}>
            <option value="closerequest">Escape</option>
            <option value="any">Escape and backdrop</option>
            <option value="none">Dialog controls</option>
          </select>
        </label>
        <div className="controls">
          <button onClick={async () => {
            const accepted = await confirm({
              title: 'Delete draft?',
              description: 'The draft will be permanently deleted.',
              confirmLabel: 'Delete draft',
              destructive: true,
              closedBy,
            })
            setResult(`Confirm resolved with ${accepted}.`)
          }}>Confirm</button>
          <button onClick={async () => {
            await alert({ description: 'Your changes have been saved.', closedBy })
            setResult('Alert resolved with undefined.')
          }}>Alert</button>
          <button onClick={async () => {
            const name = await prompt({
              title: 'Name your project',
              inputLabel: 'Project name',
              placeholder: 'My project',
              validate: (value) => value.trim() ? undefined : 'Enter a project name.',
              closedBy,
            })
            setResult(name === null ? 'Prompt resolved with null.' : `Project name is "${name}".`)
          }}>Prompt</button>
          <button onClick={() => void openStack()}>Custom stack</button>
        </div>
        <p role="status">{result} Open dialogs: {count}.</p>
      </section>

      <section aria-labelledby="draft">
        <h2 id="draft">Unsaved changes</h2>
        <label>
          Draft
          <textarea value={draft} onChange={(event) => setDraft(event.currentTarget.value)} rows={3} />
        </label>
        <button onClick={() => void guard(() => {
          setDraft('')
          setResult('You left the draft.')
        })}>Leave draft</button>
      </section>

      <ModalRoot />
    </main>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Demo root element is missing.')
createRoot(root).render(<StrictMode><App /></StrictMode>)
