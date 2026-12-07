import type { Category, PaymentMethod, Transaction } from '../services'

/*
 * 최근 거래에서 자주 쓰는 것을 골라 입력을 줄여 줍니다.
 * 급여·반복처럼 자동으로 들어온 거래는 손으로 입력할 일이 없으므로 뺍니다.
 */

export type CategoryOption = Pick<Category, 'id' | 'name'>
export type MethodOption = Pick<PaymentMethod, 'id' | 'name' | 'kind'>

export interface Combo {
  category: CategoryOption
  method: MethodOption
}

export interface TitleSuggestion {
  title: string
  /** 그 가게의 가장 최근 거래 */
  latest: Transaction
}

const manual = (rows: Transaction[]) => rows.filter((row) => row.source !== 'recurring' && row.source !== 'salary')

/** 많이 나온 순서. 횟수가 같으면 최근 것이 먼저 (rows 는 최신순) */
function rank<T>(items: T[], keyOf: (item: T) => string): T[] {
  const counts = new Map<string, { first: T; count: number }>()
  for (const item of items) {
    const entry = counts.get(keyOf(item))
    if (entry) entry.count += 1
    else counts.set(keyOf(item), { first: item, count: 1 })
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).map((entry) => entry.first)
}

/** 자주 쓰는 분류 + 결제수단 조합 */
export function topCombos(rows: Transaction[], categories: CategoryOption[], methods: MethodOption[], limit = 6): Combo[] {
  return rank(manual(rows), (row) => `${row.category_id}|${row.payment_method_id}`)
    .flatMap((row) => {
      const category = categories.find((c) => c.id === row.category_id)
      const method = methods.find((m) => m.id === row.payment_method_id)
      return category && method ? [{ category, method }] : []
    })
    .slice(0, limit)
}

/** 자주 쓰는 분류부터 */
export function sortByUse<T extends { id: string }>(items: T[], rows: Transaction[], idOf: (row: Transaction) => string | null): T[] {
  const order = rank(manual(rows), (row) => idOf(row) ?? '').map(idOf)
  const position = (item: T) => (order.includes(item.id) ? order.indexOf(item.id) : order.length)
  return [...items].sort((a, b) => position(a) - position(b))
}

/** 이 분류에서 가장 많이 쓴 결제수단 */
export function usualMethod(rows: Transaction[], categoryId: string, methods: MethodOption[]): string | null {
  const used = rank(
    manual(rows).filter((row) => row.category_id === categoryId && methods.some((m) => m.id === row.payment_method_id)),
    (row) => row.payment_method_id ?? '',
  )
  return used[0]?.payment_method_id ?? methods[0]?.id ?? null
}

/** 이체로 낼 때 마지막으로 쓴 통장 */
export function usualAccount(rows: Transaction[], categoryId: string | null, methodId: string | null): string | null {
  const match = rows.find((row) => row.payment_method_id === methodId && row.category_id === categoryId && row.account_id)
  return match?.account_id ?? null
}

/** 자주 간 가게. 글자를 치면 그 글자가 들어간 곳만 */
export function suggestTitles(rows: Transaction[], typed: string, limit = 12): TitleSuggestion[] {
  const word = typed.trim().toLowerCase()
  return rank(
    manual(rows).filter((row) => row.title.toLowerCase().includes(word)),
    (row) => row.title,
  )
    .slice(0, limit)
    .map((row) => ({ title: row.title, latest: row }))
}
