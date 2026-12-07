import type { ReactNode } from 'react'

/** 옆으로 넘기는 거르기 버튼 줄 */
export function Chips({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-gutter flex gap-2 overflow-x-auto px-gutter">
      {children}
    </div>
  )
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="min-h-touch shrink-0 rounded-field bg-card px-4 text-sub text-t2 aria-pressed:bg-primary-weak aria-pressed:font-semibold aria-pressed:text-primary-text"
    >
      {children}
    </button>
  )
}
