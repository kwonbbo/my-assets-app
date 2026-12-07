import { assertDate, todayKst } from '../lib/date'
import { AppError, assertOk, unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { Currency, Tables, TablesInsert, Views } from '../types/database.types'

/** 계좌 + 장부로 계산한 현재 잔액 */
export type Account = Views<'v_account_balances'>
export type CashEntry = Tables<'cash_entries'>

/* ── 조회 ─────────────────────────────────────────────── */

/** 잔액이 큰 순서 */
export async function listAccounts(): Promise<Account[]> {
  return unwrap(
    await supabase
      .from('v_account_balances')
      .select('*')
      .eq('is_active', true)
      .order('total_krw', { ascending: false })
      .order('name'),
  )
}

export async function getAccount(accountId: string): Promise<Account> {
  return unwrap(await supabase.from('v_account_balances').select('*').eq('account_id', accountId).single())
}

/** 계좌 장부 (최신순). entry_type 이 'set' 이면 amount 가 그때의 잔액, 나머지는 증감액 */
export async function listCashEntries(accountId: string, limit = 50): Promise<CashEntry[]> {
  return unwrap(
    await supabase
      .from('cash_entries')
      .select('*')
      .eq('account_id', accountId)
      .order('entry_date', { ascending: false })
      .order('seq', { ascending: false })
      .limit(limit),
  )
}

/* ── 잔액 수정 ────────────────────────────────────────── */

export interface SetBalanceInput {
  accountId: string
  /** 실제 잔액. 원화는 정수, 달러는 센트까지 */
  balance: number
  currency?: Currency // 기본 KRW
  asOf?: string // 잔액을 확인한 날짜, 기본 오늘
  /** 달러 잔액일 때 평균 환전 환율. 비우면 기존 평균을 유지 */
  fxRate?: number
  memo?: string
}

export interface SetBalanceResult {
  entryId: string // undoSetBalance 에 넘기면 되돌리기
  previousBalance: number
  account: Account // 바뀐 뒤의 계좌
}

/**
 * 계좌 잔액 수정. 기존 기록을 고치지 않고 장부에 '이 날짜의 실제 잔액'(set) 한 줄을 더합니다.
 * 이후 잔액과 순자산은 DB View 가 이 줄부터 다시 계산합니다.
 */
export async function setAccountBalance(input: SetBalanceInput): Promise<SetBalanceResult> {
  const currency = input.currency ?? 'KRW'
  const asOf = assertDate(input.asOf ?? todayKst())
  if (asOf > todayKst()) throw new AppError('invalid', '미래 날짜의 잔액은 넣을 수 없어요.')
  assertBalance(input.balance, currency)

  // 더 늦은 날짜의 기록이 있으면 지금 잔액이 그 기록으로 결정되므로 막습니다.
  const [before, later] = await Promise.all([
    getAccount(input.accountId),
    supabase
      .from('cash_entries')
      .select('*')
      .eq('account_id', input.accountId)
      .eq('currency', currency)
      .gt('entry_date', asOf)
      .limit(1),
  ])
  if (unwrap(later).length > 0) {
    throw new AppError('invalid', '이 날짜보다 뒤의 기록이 있어요. 오늘 날짜로 잔액을 맞춰 주세요.')
  }

  const row: TablesInsert<'cash_entries'> = {
    account_id: input.accountId,
    currency,
    entry_date: asOf,
    entry_type: 'set',
    amount: input.balance,
    fx_rate: currency === 'USD' ? (input.fxRate ?? null) : null,
    memo: input.memo?.trim() || '잔액 수정',
  }
  const entry = unwrap(await supabase.from('cash_entries').insert(row).select('id').single())

  return {
    entryId: entry.id,
    previousBalance: currency === 'KRW' ? before.krw_balance : before.usd_balance,
    account: await getAccount(input.accountId),
  }
}

/** 방금 한 잔액 수정 되돌리기. 그 계좌의 유일한 기록이면 잔액이 0이 되므로 막습니다. */
export async function undoSetBalance(entryId: string): Promise<Account> {
  const entry = unwrap(await supabase.from('cash_entries').select('*').eq('id', entryId).eq('entry_type', 'set').single())
  const others = unwrap(
    await supabase
      .from('cash_entries')
      .select('*')
      .eq('account_id', entry.account_id)
      .eq('currency', entry.currency)
      .neq('id', entryId)
      .limit(1),
  )
  if (others.length === 0) throw new AppError('invalid', '이 계좌의 유일한 잔액 기록이라 지울 수 없어요.')
  assertOk(await supabase.from('cash_entries').delete().eq('id', entryId))
  return getAccount(entry.account_id)
}

function assertBalance(balance: number, currency: Currency): void {
  const ok =
    currency === 'KRW'
      ? Number.isSafeInteger(balance)
      : Number.isFinite(balance) && Math.abs(balance * 100 - Math.round(balance * 100)) < 1e-6
  if (!ok || Math.abs(balance) > 1e13) throw new AppError('invalid', '잔액을 확인해 주세요.')
}
