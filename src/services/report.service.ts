import { currentMonth, monthStart, shiftMonth, type YearMonth } from '../lib/date'
import { unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { CategorySection, FunctionReturns } from '../types/database.types'

/* ── 가계부 분석: 1년 표 · 회고 태그 ─────────────────────────── */

export type YearRow = FunctionReturns<'year_report'>[number]
export type TagRow = FunctionReturns<'tag_report'>[number]

export async function getYearReport(year: number): Promise<YearRow[]> {
  return unwrap(await supabase.rpc('year_report', { p_year: year }))
}

/** from 달부터 until 달까지 (둘 다 포함) */
export async function getTagReport(from: YearMonth, until: YearMonth): Promise<TagRow[]> {
  return unwrap(await supabase.rpc('tag_report', { p_from: monthStart(from), p_to: monthStart(shiftMonth(until, 1)) }))
}

/** 그 달 지출 중 회고 태그를 안 단 건수 */
export async function countUntagged(month: YearMonth): Promise<number> {
  const { count, error } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'expense')
    .is('review_tag_id', null)
    .gte('occurred_on', monthStart(month))
    .lt('occurred_on', monthStart(shiftMonth(month, 1)))
  if (error) throw error
  return count ?? 0
}

/* ── 1년 표 모양 만들기 (화면과 상관없는 계산) ─────────────────── */

export type Months = number[] // 1~12월, 길이 12

export interface YearLine {
  key: string
  label: string
  categoryId: string | null
  amounts: Months
  total: number
  /** 월평균: 다 끝난, 가계부를 쓴 달만으로 나눔. 그런 달이 없으면 null */
  average: number | null
}

export interface YearGroup extends YearLine {
  /** 소분류. 대분류 하나뿐이면(월급, 대출 이자 …) 비어 있음 */
  children: YearLine[]
}

export type YearSectionKey = 'income' | 'saving' | 'fixed' | 'variable'

export interface YearSection extends YearLine {
  key: YearSectionKey
  groups: YearGroup[]
}

export interface YearModel {
  year: number
  sections: YearSection[]
  /** 0~11 중 평균에 넣은 달 (다 끝났고 가계부를 쓴 달) */
  averageMonths: number[]
  /** 가계부를 쓴 달 (끝나지 않은 이번 달 포함) */
  recordedMonths: number[]
  /** 이번 달(0~11). 다른 해면 null */
  current: number | null
  /** 아직 안 온 달은 true */
  future: boolean[]
  income: YearLine
  saving: YearLine
  spending: YearLine
  /** 수입 − 저축 − 지출 (통장에 남은 돈) */
  left: YearLine
  /** 저축률 = 저축 ÷ 수입 (%) */
  savingsRate: number | null
}

const SECTION_LABEL: Record<YearSectionKey, string> = { income: '수입', saving: '저축', fixed: '고정 지출', variable: '변동 지출' }
const SECTION_ORDER: YearSectionKey[] = ['income', 'saving', 'fixed', 'variable']

const zero = (): Months => Array.from({ length: 12 }, () => 0)

export function buildYear(rows: YearRow[], year: number, today: YearMonth = currentMonth()): YearModel {
  const thisYear = Number(today.slice(0, 4))
  const current = thisYear === year ? Number(today.slice(5, 7)) - 1 : null
  const future = Array.from({ length: 12 }, (_, i) => year > thisYear || (year === thisYear && i > (current ?? 11)))

  // 가계부를 쓴 달 = 분류가 있는 수입·지출·저축 이체가 있는 달 (대출 자동 기록만 있는 달은 제외)
  const recorded = new Set(rows.filter((r) => r.category_id !== null).map((r) => monthIndex(r.month)))
  const recordedMonths = [...recorded].sort((a, b) => a - b)
  const averageMonths = recordedMonths.filter((i) => current === null || i < current)

  const line = (key: string, label: string, categoryId: string | null, amounts: Months): YearLine => {
    const total = sum(amounts)
    const average = averageMonths.length > 0 ? Math.round(sum(averageMonths.map((i) => amounts[i])) / averageMonths.length) : null
    return { key, label, categoryId, amounts, total, average }
  }

  const sections = SECTION_ORDER.map((key): YearSection => {
    const mine = rows.filter((r) => sectionOf(r.section) === key)
    const groupKeys = unique([...mine].sort(byOrder).map((r) => r.group_key))
    const groups = groupKeys.map((groupKey): YearGroup => {
      const inGroup = mine.filter((r) => r.group_key === groupKey).sort(byOrder)
      const first = inGroup[0]
      const childKeys = unique(inGroup.map((r) => r.row_key))
      const children = childKeys
        .filter(() => !(childKeys.length === 1 && childKeys[0] === groupKey))
        .map((rowKey) => {
          const of = inGroup.filter((r) => r.row_key === rowKey)
          return line(rowKey, of[0].name, of[0].category_id, spread(of))
        })
      const single = children.length === 0 ? first.category_id : null
      return { ...line(groupKey, first.group_name, single, spread(inGroup)), children }
    })
    return { ...line(key, SECTION_LABEL[key], null, add(groups.map((g) => g.amounts))), key, groups }
  })

  const pick = (key: YearSectionKey) => sections.find((s) => s.key === key)!.amounts
  const income = line('income', '수입', null, pick('income'))
  const saving = line('saving', '저축', null, pick('saving'))
  const spending = line('spending', '지출', null, add([pick('fixed'), pick('variable')]))
  const left = line('left', '남은 돈', null, income.amounts.map((v, i) => v - saving.amounts[i] - spending.amounts[i]))
  const savingsRate = income.total > 0 ? Math.round((saving.total / income.total) * 1000) / 10 : null

  return { year, sections, averageMonths, recordedMonths, current, future, income, saving, spending, left, savingsRate }
}

/** 고정 지출에 들어가는 대출 이자, 변동 지출의 카드 할부, 저축의 대출 원금은 DB 가 section 을 정해 줌 */
function sectionOf(section: CategorySection): YearSectionKey {
  return section
}

function monthIndex(month: string): number {
  return Number(month.slice(5, 7)) - 1
}

function spread(rows: YearRow[]): Months {
  const out = zero()
  for (const r of rows) out[monthIndex(r.month)] += r.amount
  return out
}

function add(list: Months[]): Months {
  return list.reduce((acc, m) => acc.map((v, i) => v + m[i]), zero())
}

function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0)
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}

function byOrder(a: YearRow, b: YearRow): number {
  return a.section_order - b.section_order || a.group_order - b.group_order || a.item_order - b.item_order || a.name.localeCompare(b.name, 'ko')
}

/** 달 묶음 (1~6월 = [0..5]) 표시: "1~7월", "3월, 5월" */
export function monthsText(indexes: number[]): string {
  if (indexes.length === 0) return ''
  const runs: string[] = []
  let start = indexes[0]
  for (let k = 1; k <= indexes.length; k++) {
    if (indexes[k] === indexes[k - 1] + 1) continue
    const end = indexes[k - 1]
    runs.push(start === end ? `${start + 1}월` : `${start + 1}~${end + 1}월`)
    start = indexes[k]
  }
  return runs.join(', ')
}
