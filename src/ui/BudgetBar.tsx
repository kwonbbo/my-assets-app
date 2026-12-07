import type { BudgetUsage } from '../services'
import { won } from './format'

/** 예산 하나: 이름, 남은 금액, 쓴 만큼 채워지는 막대 */
export function BudgetBar({ budget }: { budget: BudgetUsage }) {
  const over = budget.remaining < 0
  const percent = budget.monthly_amount > 0 ? Math.min(100, Math.max(0, (budget.used / budget.monthly_amount) * 100)) : 0
  return (
    <div className="pt-3">
      <div className="flex justify-between gap-3 text-sub">
        <span className="min-w-0 truncate text-t2">{budget.label}</span>
        <span className={`num ${over ? 'font-semibold text-warn' : 'text-t2'}`}>
          {won(Math.abs(budget.remaining))} {over ? '넘음' : '남음'}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-field">
        <div className={`h-full rounded-full ${over ? 'bg-warn' : 'bg-primary'}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
