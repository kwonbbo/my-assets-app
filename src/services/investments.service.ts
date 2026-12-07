import { unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { AssetClass, Views } from '../types/database.types'
import { getNetWorth } from './dashboard.service'

/** 종목 한 줄 + 평가액·손익 (원화) */
export type Holding = Views<'v_holdings'>

export interface PortfolioGroup<K> {
  key: K
  value: number
  cost: number
  profit: number
  share: number // 전체 평가액 중 비중 (%)
}

export interface Portfolio {
  value: number // 총 평가액 (순자산 화면과 항상 같은 값)
  cost: number
  profit: number
  profitRate: number | null // %
  holdings: Holding[] // 평가액이 큰 순서
  byClass: PortfolioGroup<AssetClass>[]
  byAccount: PortfolioGroup<string>[] // key = account_id
}

/** 보유 중인 종목 (평가액이 큰 순서) */
export async function listHoldings(): Promise<Holding[]> {
  return unwrap(
    await supabase.from('v_holdings').select('*').gt('quantity', 0).order('value_krw', { ascending: false }),
  )
}

/** 투자 화면 한 번에: 총액 + 종목 + 자산군별 + 계좌별 */
export async function getPortfolio(): Promise<Portfolio> {
  const [holdings, netWorth] = await Promise.all([listHoldings(), getNetWorth()])
  const value = netWorth.investment
  const cost = netWorth.investment_cost
  return {
    value,
    cost,
    profit: value - cost,
    profitRate: cost > 0 ? ((value - cost) / cost) * 100 : null,
    holdings,
    byClass: groupBy(holdings, (h) => h.asset_class),
    byAccount: groupBy(holdings, (h) => h.account_id),
  }
}

function groupBy<K>(holdings: Holding[], keyOf: (h: Holding) => K): PortfolioGroup<K>[] {
  const sums = new Map<K, { value: number; cost: number }>()
  let total = 0
  for (const h of holdings) {
    const sum = sums.get(keyOf(h)) ?? { value: 0, cost: 0 }
    sum.value += h.value_krw
    sum.cost += h.cost_krw
    total += h.value_krw
    sums.set(keyOf(h), sum)
  }
  return [...sums]
    .map(([key, s]) => ({
      key,
      value: Math.round(s.value),
      cost: Math.round(s.cost),
      profit: Math.round(s.value - s.cost),
      share: total > 0 ? (s.value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value)
}
