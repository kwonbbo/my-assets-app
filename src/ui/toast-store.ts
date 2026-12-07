import { useSyncExternalStore } from 'react'
import { toAppError } from '../lib/errors'

export interface ToastMessage {
  text: string
  action?: { label: string; run: () => Promise<void> }
}

let current: ToastMessage | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function set(next: ToastMessage | null) {
  clearTimeout(timer)
  current = next
  if (next) timer = setTimeout(() => set(null), next.action ? 7000 : 3000)
  listeners.forEach((listener) => listener())
}

/** 화면 아래에 잠깐 뜨는 알림. 어디서든 부를 수 있습니다. */
export function showToast(text: string, action?: ToastMessage['action']): void {
  set({ text, action })
}

export async function runToastAction(): Promise<void> {
  const action = current?.action
  if (!action) return
  set(null) // 두 번 눌리지 않게 먼저 닫기
  try {
    await action.run()
  } catch (error) {
    showToast(toAppError(error).message)
  }
}

export function useToast(): ToastMessage | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
  )
}
