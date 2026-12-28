// @vitest-environment node

import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { createModalStore, ModalProvider, ModalRoot, useModal } from '../src'

it('renders the empty server snapshot without browser globals', async () => {
  const store = createModalStore()
  const pending = store.alert({ title: 'Client-only dialog' })

  function Count() {
    const { count } = useModal()
    return <output>{count}</output>
  }

  expect(renderToString(
    <ModalProvider store={store}>
      <Count />
      <ModalRoot />
    </ModalProvider>,
  )).toBe('<output>0</output>')
  expect(store.getSnapshot()).toHaveLength(1)
  store.closeAll()
  await expect(pending).resolves.toBeUndefined()
})
