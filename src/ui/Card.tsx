import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** 흰 카드. 제목과 오른쪽 버튼은 필요할 때만 */
export function Card({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-card bg-card p-card ${className}`}>
      {title && (
        <div className="-mt-2 mb-1 flex min-h-touch items-center justify-between gap-3">
          <h2 className="text-heading">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

interface RowProps {
  label: ReactNode
  caption?: ReactNode
  value: ReactNode
  to?: string
}

/** 목록 한 줄: 왼쪽 이름, 오른쪽 금액 */
export function Row({ label, caption, value, to }: RowProps) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {caption && <span className="block truncate text-caption text-t3">{caption}</span>}
      </span>
      <span className="num font-semibold">{value}</span>
    </>
  )
  const layout = 'flex min-h-row items-center gap-3 py-1'
  if (!to) return <div className={layout}>{body}</div>
  return (
    <Link to={to} className={`${layout} -mx-2 rounded-field px-2 active:bg-field`}>
      {body}
      <ChevronRight aria-hidden size={18} className="-ml-1 shrink-0 text-t3" />
    </Link>
  )
}
