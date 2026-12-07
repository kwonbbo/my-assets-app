import { currentMonth, monthStart, shiftMonth, type YearMonth } from '../lib/date'
import { unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { FunctionReturns, TransactionKind, Views } from '../types/database.types'

/** 한 달 현금흐름. saved = 수입 − 생활비 − 대출 이자 − 카드할부 원금 */
export interface Cashflow extends Omit<Views<'v_monthly_cashflow'>, 'user_id' | 'month'> {
  month: YearMonth
}
export interface CategorySpending {
  categoryId: string
  category: string
  amount: number
  count: number
  share: number // 그 달 합계 중 비중 (%)
}
export type BudgetUsage = FunctionReturns<'budget_usage'>[number]

/** 최근 n개월 (오래된 달 → 최근 달). 기록이 없는 달은 0으로 채웁니다. */
export async function listCashflow(months = 6, until: YearMonth = currentMonth()): Promise<Cashflow[]> {
  const list = Array.from({ length: months }, (_, i) => shiftMonth(until, i - months + 1))
  const rows = unwrap(
    await supabase
      .from('v_monthly_cashflow')
      .select('*')
      .gte('month', monthStart(list[0]))
      .lte('month', monthStart(until)),
  )
  return list.map((month) => {
    const row = rows.find((r) => r.month === monthStart(month))
    return {
      month,
      income: row?.income ?? 0,
      living: row?.living ?? 0,
      interest: row?.interest ?? 0,
      loan_principal: row?.loan_principal ?? 0,
      installment_principal: row?.installment_principal ?? 0,
      saved: row?.saved ?? 0,
      savings_rate: row?.savings_rate ?? null,
    }
  })
}

/** 한 달 현금흐름 (기본: 이번 달) */
export async function getCashflow(month: YearMonth = currentMonth()): Promise<Cashflow> {
  return (await listCashflow(1, month))[0]
}

/** 분류별 합계 (금액이 큰 순서) */
export async function listCategorySpending(
  month: YearMonth = currentMonth(),
  kind: TransactionKind = 'expense',
): Promise<CategorySpending[]> {
  const rows = unwrap(
    await supabase
      .from('v_monthly_categories')
      .select('*')
      .eq('month', monthStart(month))
      .eq('kind', kind)
      .order('amount', { ascending: false }),
  )
  const total = rows.reduce((sum, r) => sum + r.amount, 0)
  return rows.map((r) => ({
    categoryId: r.category_id,
    category: r.category,
    amount: r.amount,
    count: r.tx_count,
    share: total > 0 ? (r.amount / total) * 100 : 0,
  }))
}

/** 예산 대비 사용액: 전체 · 분류별 · 결제수단별 */
export async function listBudgetUsage(month: YearMonth = currentMonth()): Promise<BudgetUsage[]> {
  return unwrap(await supabase.rpc('budget_usage', { p_month: monthStart(month) }))
}
