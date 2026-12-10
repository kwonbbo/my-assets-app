import { assertDate, monthStart, shiftMonth, type YearMonth } from '../lib/date'
import { AppError, assertOk, toAppError, unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { PaymentMethodKind, Tables, TablesInsert, TablesUpdate, TransactionKind } from '../types/database.types'

/** 거래 한 건 + 화면에 필요한 이름들 */
export interface Transaction extends Tables<'transactions'> {
  category: { id: string; name: string }
  payment_method: { id: string; name: string; kind: PaymentMethodKind } | null
  account: { id: string; name: string; nickname: string | null } | null
}

const SELECT =
  '*, category:categories(id,name), payment_method:payment_methods(id,name,kind), account:accounts(id,name,nickname)'

/* ── 조회 ─────────────────────────────────────────────── */

export interface TransactionFilter {
  month?: YearMonth // '2026-12'
  kind?: TransactionKind
  categoryId?: string
  paymentMethodId?: string
  needsReview?: boolean // '확인 필요'만
  search?: string // 내용 검색
  limit?: number // 기본 100, 최대 500
  offset?: number
}

/** 최신순 목록. total 은 조건에 맞는 전체 건수 (더 보기용) */
export async function listTransactions(filter: TransactionFilter = {}): Promise<{ rows: Transaction[]; total: number }> {
  const limit = Math.min(Math.max(filter.limit ?? 100, 1), 500)
  const offset = Math.max(filter.offset ?? 0, 0)

  let query = supabase.from('transactions').select(SELECT, { count: 'exact' })
  if (filter.month) {
    query = query.gte('occurred_on', monthStart(filter.month)).lt('occurred_on', monthStart(shiftMonth(filter.month, 1)))
  }
  if (filter.kind) query = query.eq('kind', filter.kind)
  if (filter.categoryId) query = query.eq('category_id', filter.categoryId)
  if (filter.paymentMethodId) query = query.eq('payment_method_id', filter.paymentMethodId)
  if (filter.needsReview !== undefined) query = query.eq('needs_review', filter.needsReview)
  const search = filter.search?.trim()
  if (search) query = query.ilike('title', `%${search.replace(/[\\%_]/g, '\\$&')}%`)

  const result = await query
    .order('occurred_on', { ascending: false })
    .order('occurred_time', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .order('id')
    .range(offset, offset + limit - 1)

  return { rows: unwrap(result) as unknown as Transaction[], total: result.count ?? 0 }
}

export async function getTransaction(id: string): Promise<Transaction> {
  return unwrap(await supabase.from('transactions').select(SELECT).eq('id', id).single()) as unknown as Transaction
}

/* ── 입력 ─────────────────────────────────────────────── */

export interface TransactionInput {
  /** newId() 로 미리 만든 id. 넘기면 저장을 두 번 눌러도 1건만 저장됩니다. */
  id?: string
  occurredOn: string // 'YYYY-MM-DD'
  occurredTime?: string | null // 'HH:MM'
  amount: number // 원 단위 정수
  categoryId: string
  title: string
  paymentMethodId?: string | null
  /** 이체·현금일 때 돈이 나간 통장. 통장별 예산에 쓰입니다. 잔액은 바뀌지 않습니다. */
  accountId?: string | null
  memo?: string | null
  needsReview?: boolean
}

/** 지출 입력 */
export function createExpense(input: TransactionInput): Promise<Transaction> {
  return create('expense', input)
}

/** 수입 입력 */
export function createIncome(input: TransactionInput): Promise<Transaction> {
  return create('income', input)
}

async function create(kind: TransactionKind, input: TransactionInput): Promise<Transaction> {
  const row: TablesInsert<'transactions'> = {
    ...(input.id ? { id: input.id } : {}),
    kind,
    occurred_on: assertDate(input.occurredOn),
    occurred_time: input.occurredTime ?? null,
    amount: assertAmount(input.amount),
    category_id: assertRequired(input.categoryId, '분류를 골라 주세요.'),
    title: assertRequired(input.title, '내용을 적어 주세요.'),
    payment_method_id: input.paymentMethodId ?? null,
    account_id: input.accountId ?? null,
    memo: clean(input.memo),
    needs_review: input.needsReview ?? false,
  }
  const result = await supabase.from('transactions').insert(row).select(SELECT).single()
  if (result.error && input.id && toAppError(result.error).code === 'duplicate') {
    return getTransaction(input.id) // 첫 번째 저장이 이미 성공한 경우
  }
  return unwrap(result) as unknown as Transaction
}

/* ── 수정 · 삭제 ──────────────────────────────────────── */

/** 넘긴 항목만 바꿉니다. */
export async function updateTransaction(id: string, patch: Partial<Omit<TransactionInput, 'id'>>): Promise<Transaction> {
  const row: TablesUpdate<'transactions'> = {}
  if (patch.occurredOn !== undefined) row.occurred_on = assertDate(patch.occurredOn)
  if (patch.occurredTime !== undefined) row.occurred_time = patch.occurredTime
  if (patch.amount !== undefined) row.amount = assertAmount(patch.amount)
  if (patch.categoryId !== undefined) row.category_id = assertRequired(patch.categoryId, '분류를 골라 주세요.')
  if (patch.title !== undefined) row.title = assertRequired(patch.title, '내용을 적어 주세요.')
  if (patch.paymentMethodId !== undefined) row.payment_method_id = patch.paymentMethodId
  if (patch.accountId !== undefined) row.account_id = patch.accountId
  if (patch.memo !== undefined) row.memo = clean(patch.memo)
  if (patch.needsReview !== undefined) row.needs_review = patch.needsReview
  if (Object.keys(row).length === 0) return getTransaction(id)

  return unwrap(
    await supabase.from('transactions').update(row).eq('id', id).select(SELECT).single(),
  ) as unknown as Transaction
}

/** '확인 필요' 정리 */
export function resolveReview(id: string, patch: { categoryId?: string; memo?: string } = {}): Promise<Transaction> {
  return updateTransaction(id, { ...patch, needsReview: false })
}

export async function deleteTransaction(id: string): Promise<void> {
  const deleted = unwrap(await supabase.from('transactions').delete().eq('id', id).select('receipt_path').single())
  // 새 앱에서 올린 영수증도 정리 (실패해도 거래 삭제는 유효)
  if (deleted.receipt_path) await supabase.storage.from('receipts').remove([deleted.receipt_path])
}

/** 회고 태그 붙이기. null 이면 떼기 */
export async function setReviewTag(id: string, tagId: string | null): Promise<void> {
  assertOk(await supabase.from('transactions').update({ review_tag_id: tagId }).eq('id', id))
}

/** 여러 건의 분류를 한 번에 */
export async function setCategory(ids: string[], categoryId: string): Promise<void> {
  if (ids.length === 0) return
  assertOk(await supabase.from('transactions').update({ category_id: categoryId }).in('id', ids))
}

/* ── 입력값 확인 ──────────────────────────────────────── */

function assertAmount(amount: number): number {
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new AppError('invalid', '금액을 확인해 주세요.')
  return amount
}

function assertRequired(value: string, message: string): string {
  const text = value.trim()
  if (!text) throw new AppError('invalid', message)
  return text
}

function clean(value: string | null | undefined): string | null {
  return value?.trim() || null
}
