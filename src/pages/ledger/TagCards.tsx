import { ChevronRight } from 'lucide-react'
import { shiftMonth, type YearMonth } from '../../lib/date'
import { useCashflow, useReviewTags, useTagReport, useUntaggedCount } from '../../queries'
import type { TagRow } from '../../services'
import type { TagColor } from '../../types/database.types'
import { TagDot } from '../../ui/Edit'
import { monthLabel, percent, won } from '../../ui/format'
import { QueryState } from '../../ui/QueryState'

interface Props {
  month: YearMonth
  /** 태그 id, 또는 'none' = 태그 안 단 지출 */
  onTag: (tag: string) => void
}

/**
 * 회고 태그 통계 (한 달).
 * 폰 1열 → 폴드·탭 세로 2열 → 탭 가로·PC 3열. 카드를 누르면 그 태그 내역.
 */
export function TagCards({ month, onTag }: Props) {
  const from = shiftMonth(month, -5)
  const report = useTagReport(from, month)
  const tags = useReviewTags().data?.filter((tag) => tag.is_active)
  const flow = useCashflow(month).data?.at(-1)
  const untagged = useUntaggedCount(month).data ?? 0

  if (!report.data || !tags) {
    return (
      <section aria-labelledby="tag-title" className="rounded-card bg-card p-card">
        <h2 id="tag-title" className="text-heading">
          회고 태그
        </h2>
        <QueryState query={report} />
      </section>
    )
  }

  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(from, i))
  const anyTagged = report.data.some((row) => row.kind === 'expense')
  const spent = flow?.living ?? 0
  const income = flow?.income ?? 0

  return (
    <section aria-labelledby="tag-title" className="grid gap-3">
      <div className="flex min-h-touch items-center justify-between gap-3 px-1">
        <h2 id="tag-title" className="text-heading">
          회고 태그 <span className="text-sub font-normal text-t3">{monthLabel(month)}</span>
        </h2>
        {untagged > 0 && (
          <button type="button" onClick={() => onTag('none')} className="-mr-2 flex min-h-touch items-center gap-0.5 px-2 text-sub font-semibold text-primary-text">
            태그 안 단 지출 {untagged}건
            <ChevronRight aria-hidden size={18} />
          </button>
        )}
      </div>
      {!anyTagged ? (
        <p className="rounded-card bg-card p-card text-sub text-t2">
          내역 상세에서 '줄이기 가능 · 만족 · 흠...'을 달면 여기서 태그별로 모아 볼 수 있어요.
        </p>
      ) : (
        <div className="grid grid-cols-1 items-start gap-stack wide:grid-cols-2 desk:grid-cols-3">
          {tags.map((tag) => (
            <TagCard
              key={tag.id}
              name={tag.name}
              color={tag.color as TagColor}
              rows={report.data.filter((row) => row.review_tag_id === tag.id && row.kind === 'expense')}
              month={month}
              months={months}
              spent={spent}
              income={income}
              onOpen={() => onTag(tag.id)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

interface CardProps {
  name: string
  color: TagColor
  rows: TagRow[]
  month: YearMonth
  months: YearMonth[]
  spent: number
  income: number
  onOpen: () => void
}

function TagCard({ name, color, rows, month, months, spent, income, onOpen }: CardProps) {
  const key = `${month}-01`
  const thisMonth = rows.filter((row) => row.month === key)
  const amount = thisMonth.reduce((sum, row) => sum + row.amount, 0)
  const count = thisMonth.reduce((sum, row) => sum + row.tx_count, 0)
  const byMonth = months.map((m) => rows.filter((row) => row.month === `${m}-01`).reduce((sum, row) => sum + row.amount, 0))
  const max = Math.max(1, ...byMonth)
  const top = [...thisMonth].sort((a, b) => b.amount - a.amount).slice(0, 3)
  // '줄이기 가능' 처럼 줄일 돈을 모으는 태그면: 이만큼 줄였다면 저축률이 얼마나 오르나
  const cuttable = /줄이/.test(name)

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${name} ${won(amount)}, ${count}건. 내역 보기`}
      className="block w-full rounded-card bg-card p-card text-left transition-transform active:scale-[0.99]"
    >
      <span className="flex items-center gap-2 text-sub text-t2">
        <TagDot color={color} />
        {name}
        <ChevronRight aria-hidden size={16} className="ml-auto text-t3" />
      </span>
      <span className="num mt-1 block text-title">{won(amount)}</span>
      <span className="num block text-sub text-t3">
        {count}건{spent > 0 && amount > 0 && ` · 쓴 돈의 ${percent((amount / spent) * 100)}`}
      </span>
      {cuttable && amount > 0 && income > 0 && (
        <span className="num mt-2 block rounded-field bg-primary-weak px-3 py-2 text-sub text-primary-text">
          이만큼 줄였다면 저축률 +{((amount / income) * 100).toFixed(1)}%p
        </span>
      )}
      <span aria-hidden className="mt-3 grid h-10 grid-cols-6 items-end gap-1.5">
        {byMonth.map((value, i) => (
          <span key={months[i]} className="flex h-full flex-col justify-end">
            <span
              className={`block rounded-t-sm ${i === 5 ? 'bg-primary' : 'bg-line'}`}
              style={{ height: `${value > 0 ? Math.max(8, (value / max) * 100) : 0}%` }}
            />
          </span>
        ))}
      </span>
      <span aria-hidden className="mt-1 grid grid-cols-6 gap-1.5 text-center text-caption text-t3">
        {months.map((m) => (
          <span key={m}>{Number(m.slice(5))}</span>
        ))}
      </span>
      {top.length > 0 && (
        <span className="mt-3 block border-t border-line pt-2">
          {top.map((row) => (
            <span key={row.category_id ?? row.label} className="flex justify-between gap-3 py-0.5 text-sub">
              <span className="min-w-0 truncate text-t2">{row.label}</span>
              <span className="num shrink-0">{won(row.amount)}</span>
            </span>
          ))}
        </span>
      )}
    </button>
  )
}
