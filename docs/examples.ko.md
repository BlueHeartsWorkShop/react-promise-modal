# 예제

[README](../README.ko.md) · [English](./examples.md)

TypeScript 레시피 6개입니다. 모달을 여는 모든 레시피에는 마운트된 `ModalRoot`가 필요합니다.

## 1. 타입이 지정된 폼 모달

훅은 컴포넌트에 두고 렌더 콜백에서 그 컴포넌트를 반환합니다. dismiss 결과에도 타입이 있도록 `null`을 포함합니다.

```tsx
import { useState } from 'react'
import { modal } from '@blueheartsworkshop/react-promise-modal'

export interface UserProfile {
  name: string
  email: string
}

function ProfileForm({ titleId, onSave, onCancel }: {
  titleId: string
  onSave: (profile: UserProfile) => void
  onCancel: () => void
}) {
  const [profile, setProfile] = useState<UserProfile>({ name: '', email: '' })
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSave(profile) }}>
      <h2 id={titleId}>프로필 수정</h2>
      <label>
        이름
        <input required data-rpm-autofocus="" value={profile.name}
          onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
      </label>
      <label>
        이메일
        <input required type="email" value={profile.email}
          onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
      </label>
      <button type="button" onClick={onCancel}>취소</button>
      <button type="submit">저장</button>
    </form>
  )
}

export function editProfile() {
  return modal.open<UserProfile | null>(
    ({ titleId, resolve }) => (
      <ProfileForm titleId={titleId} onSave={resolve} onCancel={() => resolve(null)} />
    ),
    { dismissValue: null },
  )
}
```

## 2. 중첩 다단계 스택

커스텀 모달 안에서 연 확인 창은 그 위에 쌓입니다. 거절하면 상태를 유지한 채 같은 단계로 돌아갑니다.

```tsx
import { useState } from 'react'
import { modal } from '@blueheartsworkshop/react-promise-modal'

function Wizard({ titleId, onDone }: { titleId: string; onDone: (published: boolean) => void }) {
  const [step, setStep] = useState(1)

  async function cancel() {
    const discard = await modal.confirm({ title: '릴리스를 취소할까요?', destructive: true })
    if (discard) onDone(false)
  }

  async function publish() {
    if (await modal.confirm('지금 게시할까요?')) onDone(true)
  }

  return (
    <section>
      <h2 id={titleId}>릴리스, 2단계 중 {step}단계</h2>
      <button onClick={cancel}>취소</button>
      {step === 1
        ? <button onClick={() => setStep(2)}>다음</button>
        : <button onClick={publish}>게시</button>}
    </section>
  )
}

export function publishRelease() {
  return modal.open<boolean>(
    ({ titleId, resolve }) => <Wizard titleId={titleId} onDone={resolve} />,
    { closedBy: 'none', dismissValue: false },
  )
}
```

## 3. 디자인 시스템 연동

기본 렌더러 세 개를 모두 교체합니다. `Button`은 디자인 시스템 컴포넌트를 대신하는 예시입니다.

```tsx
import { useState } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import { ModalRoot } from '@blueheartsworkshop/react-promise-modal'
import type { BuiltInPromptRenderProps } from '@blueheartsworkshop/react-promise-modal'

function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className="ds-button" {...props} />
}

function PromptPanel({ options, titleId, descriptionId, resolve }: BuiltInPromptRenderProps) {
  const [value, setValue] = useState(options.defaultValue ?? '')
  const [error, setError] = useState<string>()

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      const message = options.validate?.(value)
      if (message) setError(message)
      else resolve(value)
    }}>
      <h2 id={titleId}>{options.title ?? '입력'}</h2>
      {options.description != null && <div id={descriptionId}>{options.description}</div>}
      <label>
        {options.inputLabel ?? '값'}
        <input data-rpm-autofocus="" type={options.inputType ?? 'text'} placeholder={options.placeholder}
          value={value} onChange={(event) => { setValue(event.target.value); setError(undefined) }} />
      </label>
      {error && <p role="alert">{error}</p>}
      <Button onClick={() => resolve(null)}>{options.cancelLabel ?? '취소'}</Button>
      <Button type="submit">{options.confirmLabel ?? '확인'}</Button>
    </form>
  )
}

export function DesignSystemModalRoot() {
  return (
    <ModalRoot
      renderConfirm={({ options, titleId, descriptionId, resolve }) => (
        <div>
          <h2 id={titleId}>{options.title ?? '확인'}</h2>
          {options.description != null && <div id={descriptionId}>{options.description}</div>}
          <Button data-rpm-autofocus={options.destructive ? '' : undefined} onClick={() => resolve(false)}>
            {options.cancelLabel ?? '취소'}
          </Button>
          <Button data-rpm-autofocus={!options.destructive ? '' : undefined} onClick={() => resolve(true)}>
            {options.confirmLabel ?? '확인'}
          </Button>
        </div>
      )}
      renderAlert={({ options, titleId, descriptionId, resolve }) => (
        <div>
          <h2 id={titleId}>{options.title ?? '알림'}</h2>
          {options.description != null && <div id={descriptionId}>{options.description}</div>}
          <Button data-rpm-autofocus="" onClick={() => resolve()}>{options.confirmLabel ?? '확인'}</Button>
        </div>
      )}
      renderPrompt={(props) => <PromptPanel {...props} />}
    />
  )
}
```

## 4. 저장하지 않은 변경 사항 보호

`useUnsavedChangesPrompt(when)`은 `isBlocked`, `confirmLeave`, `guard`를 반환합니다.

### 커스텀 내비게이션

```tsx
import { useState } from 'react'
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function Editor({ goBack }: { goBack: () => void }) {
  const [text, setText] = useState('')
  const { guard } = useUnsavedChangesPrompt(text !== '')

  return (
    <>
      <textarea value={text} onChange={(event) => setText(event.target.value)} />
      <button onClick={() => void guard(goBack)}>뒤로</button>
    </>
  )
}
```

### React Router

data router(`createBrowserRouter`)가 필요합니다. ref는 effect가 다시 실행될 때 확인 창이 중복으로 열리는 것을 막습니다.

```tsx
import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function useRouteGuard(dirty: boolean) {
  const { confirmLeave } = useUnsavedChangesPrompt(dirty)
  const blocker = useBlocker(dirty)
  const asking = useRef(false)

  useEffect(() => {
    if (blocker.state !== 'blocked' || asking.current) return
    asking.current = true
    void confirmLeave().then((leave) => {
      asking.current = false
      if (leave) blocker.proceed()
      else blocker.reset()
    })
  }, [blocker, confirmLeave])
}
```

### TanStack Router

`shouldBlockFn`이 `true`를 반환하면 이동을 막습니다. `beforeunload`는 훅이 이미 등록하므로 라우터에서는 끕니다.

```tsx
import { useBlocker } from '@tanstack/react-router'
import { useUnsavedChangesPrompt } from '@blueheartsworkshop/react-promise-modal'

export function useRouteGuard(dirty: boolean) {
  const { confirmLeave } = useUnsavedChangesPrompt(dirty)

  useBlocker({
    shouldBlockFn: async () => !(await confirmLeave()),
    disabled: !dirty,
    enableBeforeUnload: false,
  })
}
```

## 5. 에러 기반 dismiss 처리

`rejectOnDismiss: true`이면 dismiss 시 `ModalDismissError`로 거부합니다. 이 옵션은 `modal.open`에서만 사용할 수 있으며 `confirm`, `alert`, `prompt` 옵션은 받지 않습니다.

```tsx
import { modal, ModalDismissError } from '@blueheartsworkshop/react-promise-modal'

export async function chooseRegion() {
  try {
    return await modal.open<string>(
      ({ titleId, resolve }) => (
        <div>
          <h2 id={titleId}>리전 선택</h2>
          <button onClick={() => resolve('eu')}>유럽</button>
          <button onClick={() => resolve('ap')}>아시아 태평양</button>
        </div>
      ),
      { rejectOnDismiss: true },
    )
  } catch (error) {
    if (error instanceof ModalDismissError) {
      console.info(`리전 선택이 닫혔습니다: ${error.reason}`)
      return undefined
    }
    throw error
  }
}
```

## 6. Vitest 테스트

jsdom에 `showModal()`이 구현되어 있지 않을 수 있으므로 최소한의 mock을 정의합니다. `environment: 'jsdom'`을 사용하세요. 이 mock은 top layer, 포커스 가두기, light dismiss를 재현하지 않으므로 실제 브라우저에서 확인하세요.

```tsx
// delete.test.tsx
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, expect, test } from 'vitest'
import { modal, ModalRoot } from '@blueheartsworkshop/react-promise-modal'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
    this.querySelector<HTMLElement>('[autofocus]')?.focus()
  }
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return
    this.removeAttribute('open')
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => {
  act(() => modal.closeAll())
  cleanup()
})

test('resolves true when the user confirms', async () => {
  const user = userEvent.setup()
  render(<ModalRoot />)

  let result!: Promise<boolean>
  act(() => { result = modal.confirm({ title: 'Delete file?', confirmLabel: 'Delete' }) })
  await user.click(screen.getByRole('button', { name: 'Delete' }))

  await expect(result).resolves.toBe(true)
})
```
