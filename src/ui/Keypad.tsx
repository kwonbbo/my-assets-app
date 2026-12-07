import { Delete } from 'lucide-react'
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import type { Key } from './amount'

/** 숫자 키패드. 열리자마자 누를 수 있고 화면을 밀어 올리지 않습니다. */
export function Keypad({ decimal = false, onKey }: { decimal?: boolean; onKey: (key: Key) => void }) {
  const keys: Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', decimal ? '.' : '00', '0', 'back']
  return (
    <div className="grid touch-manipulation grid-cols-3 select-none">
      {keys.map((key) => (
        <button
          key={key}
          type="button"
          aria-label={key === 'back' ? '지우기' : undefined}
          onMouseDown={(event) => event.preventDefault()} // 초점을 뺏지 않아 키보드 입력도 이어서 가능
          onClick={() => onKey(key)}
          className="num grid h-key place-items-center rounded-field text-title active:bg-field"
        >
          {key === 'back' ? <Delete aria-hidden size={26} /> : key}
        </button>
      ))}
    </div>
  )
}

interface AmountFormProps {
  onKey: (key: Key) => void
  onSubmit: () => void
  children: ReactNode
}

/** 키패드를 쓰는 입력 영역. PC 에서는 숫자 키와 Enter 로도 입력합니다. */
export function AmountForm({ onKey, onSubmit, children }: AmountFormProps) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    root.current?.focus({ preventScroll: true })
  }, [])

  function handleKeyDown(event: KeyboardEvent) {
    const onButton = event.target instanceof HTMLButtonElement
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (/^[0-9.]$/.test(event.key)) onKey(event.key as Key)
    else if (event.key === 'Backspace') onKey('back')
    else if (event.key === 'Enter' && !onButton && !event.repeat) onSubmit()
    else return
    event.preventDefault()
  }

  return (
    <div ref={root} tabIndex={-1} onKeyDown={handleKeyDown} className="flex min-h-0 flex-1 flex-col outline-none short:flex-row short:*:w-1/2 short:*:overflow-y-auto">
      {children}
    </div>
  )
}
