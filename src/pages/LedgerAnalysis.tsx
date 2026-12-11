import type { YearMonth } from '../lib/date'
import { useBudgetUsage, useCashflow, useCategorySpending } from '../queries'
import type { Cashflow } from '../services'
import { BudgetBar } from '../ui/BudgetBar'
import { Card, Row } from '../ui/Card'
import { monthLabel, percent, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { TagCards } from './ledger/TagCards'

interface Props {
  month: YearMonth
  onMonth: (month: YearMonth) => void
  onCategory: (categoryId: string) => void
  onTag: (tag: string) => void
}

/** 가계부 분석: 회고 태그, 분류별, 예산, 6개월 흐름 */
export function LedgerAnalysis({ month, onMonth, onCategory, onTag }: Props) {
  return (
    <div className="grid grid-cols-1 items-start gap-stack desk:grid-cols-2">
      <div className="desk:col-span-2">
        <TagCards month={month} onTag={onTag} />
      </div>
      <div className="grid grid-cols-1 gap-stack">
        <CategoryCard month={month} onCategory={onCategory} />
      </div>
      <div className="grid grid-cols-1 gap-stack">
        <FlowCard month={month} onMonth={onMonth} />
        <BudgetCard month={month} />
      </div>
    </div>
  )
}

function CategoryCard({ month, onCategory }: { month: YearMonth; onCategory: (categoryId: string) => void }) {
  const spending = useCategorySpending(month)
  const max = spending.data?.[0]?.amount ?? 0
  return (
    <Card title="어디에 썼나요">
      {!spending.data ? (
        <QueryState query={spending} />
      ) : spending.data.length === 0 ? (
        <p className="py-2 text-sub text-t2">쓴 돈이 없어요.</p>
      ) : (
        spending.data.map((item) => (
          <button
            key={item.categoryId}
            type="button"
            onClick={() => onCategory(item.categoryId)}
            className="-mx-2 block w-[calc(100%+1rem)] rounded-field px-2 py-2 text-left active:bg-field"
          >
            <span className="flex justify-between gap-3">
              <span className="min-w-0 truncate">
                {item.category} <span className="text-sub text-t3">{percent(item.share)}</span>
              </span>
              <span className="num font-semibold">{won(item.amount)}</span>
            </span>
            <span aria-hidden className="mt-1.5 block h-2 overflow-hidden rounded-full bg-field">
              <span className="block h-full rounded-full bg-primary" style={{ width: `${max > 0 ? (item.amount / max) * 100 : 0}%` }} />
            </span>
          </button>
        ))
      )}
    </Card>
  )
}

function BudgetCard({ month }: { month: YearMonth }) {
  const budgets = useBudgetUsage(month)
  if (budgets.data?.length === 0) return null
  return (
    <Card title="예산">
      {budgets.data ? (
        [...budgets.data]
          .sort((a, b) => ORDER[a.scope] - ORDER[b.scope] || b.monthly_amount - a.monthly_amount)
          .map((budget) => <BudgetBar key={budget.budget_id} budget={budget} />)
      ) : (
        <QueryState query={budgets} />
      )}
    </Card>
  )
}

const ORDER = { payment_method: 0, category: 1, total: 2 }

const spent = (flow: Cashflow) => flow.living + flow.interest + flow.installment_principal
/** 가계부를 쓰지 않은 달은 대출 이자만 있어 비교가 안 되므로 막대를 그리지 않음 */
const recorded = (flow: Cashflow) => flow.income > 0 || flow.living > 0

function FlowCard({ month, onMonth }: { month: YearMonth; onMonth: (month: YearMonth) => void }) {
  const flows = useCashflow(month)
  if (!flows.data) {
    return (
      <Card title="6개월 흐름">
        <QueryState query={flows} />
      </Card>
    )
  }
  const max = Math.max(1, ...flows.data.filter(recorded).flatMap((flow) => [flow.income, spent(flow)]))
  const current = flows.data.find((flow) => flow.month === month)
  const height = (value: number) => `${Math.max(value > 0 ? 2 : 0, (value / max) * 100)}%`

  return (
    <Card title="6개월 흐름">
      <div className="flex gap-4 text-caption text-t2">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-full bg-income" />
          들어온 돈
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-full bg-primary" />
          나간 돈
        </span>
      </div>
      <div className="mt-3 grid grid-cols-6">
        {flows.data.map((flow) => (
          <button
            key={flow.month}
            type="button"
            aria-pressed={flow.month === month}
            aria-label={`${monthLabel(flow.month)} 들어온 돈 ${won(flow.income)}, 나간 돈 ${won(spent(flow))}`}
            onClick={() => onMonth(flow.month)}
            className="rounded-field pt-2 pb-1 text-caption text-t3 active:bg-field aria-pressed:bg-field aria-pressed:font-semibold aria-pressed:text-t1"
          >
            <span aria-hidden className="flex h-28 items-end justify-center gap-0.5">
              <span className="w-3 rounded-t-sm bg-income" style={{ height: height(flow.income) }} />
              <span className="w-3 rounded-t-sm bg-primary" style={{ height: recorded(flow) ? height(spent(flow)) : 0 }} />
            </span>
            <span className="mt-1 block">{Number(flow.month.slice(5))}월</span>
          </button>
        ))}
      </div>
      {current && (
        <div className="mt-2">
          <Row label="들어온 돈" value={won(current.income)} />
          <Row label="생활비" value={won(-current.living)} />
          <Row label="대출 이자" value={won(-current.interest)} />
          {current.installment_principal > 0 && <Row label="할부" value={won(-current.installment_principal)} />}
          <div className="border-t border-line">
            <Row label="남은 돈" value={won(current.saved)} />
          </div>
        </div>
      )}
    </Card>
  )
}
