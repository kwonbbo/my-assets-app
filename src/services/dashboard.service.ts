import { currentMonth, monthStart } from '../lib/date'
import { toAppError, unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { Tables, Views } from '../types/database.types'
import { listAccounts, type Account } from './accounts.service'
import { listLoans, type Loan } from './assets.service'
import { getCashflow, listBudgetUsage, type BudgetUsage, type Cashflow } from './cashflow.service'

export type NetWorth = Omit<Views<'v_net_worth'>, 'user_id'>
export type Snapshot = Tables<'net_worth_snapshots'>
export type JobStatus = Views<'v_job_status'>

export interface Dashboard {
  netWorth: NetWorth
  /** 지난 월말과 비교. 월말 기록이 없으면 null. note 는 그 기록에 달린 메모 */
  change: { amount: number; rate: number | null; since: string; note: string | null } | null
  cashflow: Cashflow // 이번 달
  budgets: BudgetUsage[]
  accounts: Account[]
  loans: Loan[]
  /** 멈췄거나 실패한 자동 작업 (시세 · 백업 등). 비어 있으면 정상 */
  jobProblems: JobStatus[]
}

const EMPTY: NetWorth = {
  cash: 0,
  emergency: 0,
  investment: 0,
  investment_cost: 0,
  investment_profit: 0,
  real_estate: 0,
  total_assets: 0,
  total_debt: 0,
  net_worth: 0,
}

/** 현재 순자산 (DB 가 최신 시세로 계산) */
export async function getNetWorth(): Promise<NetWorth> {
  const { data, error } = await supabase.from('v_net_worth').select('*').maybeSingle()
  if (error) throw toAppError(error)
  return data ?? EMPTY
}

/** 월말 순자산 기록 (오래된 달 → 최근 달) */
export async function listSnapshots(limit = 12): Promise<Snapshot[]> {
  const rows = unwrap(
    await supabase.from('net_worth_snapshots').select('*').order('month', { ascending: false }).limit(limit),
  )
  return rows.reverse()
}

/** 시세 · 백업 · 자동 기록의 마지막 상태 */
export async function listJobStatus(): Promise<JobStatus[]> {
  return unwrap(await supabase.from('v_job_status').select('*'))
}

/** 홈 화면 한 번에 */
export async function getDashboard(): Promise<Dashboard> {
  const [netWorth, snapshots, cashflow, budgets, accounts, loans, jobs] = await Promise.all([
    getNetWorth(),
    listSnapshots(2),
    getCashflow(),
    listBudgetUsage(),
    listAccounts(),
    listLoans(),
    listJobStatus(),
  ])
  const last = snapshots.filter((s) => s.month < monthStart(currentMonth())).at(-1)
  return {
    netWorth,
    change: last
      ? {
          amount: Math.round(netWorth.net_worth - last.net_worth),
          rate: last.net_worth !== 0 ? ((netWorth.net_worth - last.net_worth) / Math.abs(last.net_worth)) * 100 : null,
          since: last.recorded_on,
          note: last.note,
        }
      : null,
    cashflow,
    budgets,
    accounts,
    loans,
    jobProblems: jobs.filter((j) => j.is_late || j.last_status === 'error'),
  }
}
