import { keepPreviousData, QueryClient, useMutation, useQuery } from '@tanstack/react-query'
import type { YearMonth } from '../lib/date'
import { toAppError } from '../lib/errors'
import {
  createExpense,
  createIncome,
  deleteTransaction,
  dismissAlert,
  countUntagged,
  getAlertKeyInfo,
  getTagReport,
  getYearReport,
  getDashboard,
  getMonthChange,
  getMonthSavings,
  getNetWorthTrend,
  listGoalProgress,
  getPortfolio,
  getReceiptUrl,
  getTransaction,
  listAccounts,
  listAlerts,
  listCategoryTree,
  listPaymentMethodsAll,
  listReviewTags,
  listBudgetUsage,
  listCashEntries,
  listCashflow,
  listCategories,
  listCategorySpending,
  listPaymentMethods,
  listProperties,
  listTransactions,
  rotateAlertKey,
  setAccountBalance,
  setReviewTag,
  undoSetBalance,
  updateTransaction,
  type Transaction,
  type TransactionInput,
} from '../services'
import type { CategoryKind, TransactionKind } from '../types/database.types'

/*
 * 화면과 서비스 사이. 화면은 supabase 나 서비스의 조회 함수를 직접 부르지 않고 여기의 훅을 씁니다.
 * 금액이 들어간 조회는 모두 ['money', …] 로 시작합니다. 저장하면 한꺼번에 새로 불러옵니다.
 */

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // 1분 안에는 탭을 오가도 다시 부르지 않음
      networkMode: 'always', // 인터넷이 끊기면 기다리지 않고 바로 안내
      retry: (count, error) => count < 2 && ['network', 'unknown'].includes(toAppError(error).code),
    },
    mutations: { networkMode: 'always' },
  },
})

function refreshMoney() {
  void queryClient.invalidateQueries({ queryKey: ['money'] })
}

/* ── 조회 ─────────────────────────────────────────────── */

export function useNetWorthTrend(months: number) {
  return useQuery({ queryKey: ['money', 'trend', months], queryFn: () => getNetWorthTrend(months), placeholderData: (previous) => previous })
}

export function useMonthChange() {
  return useQuery({ queryKey: ['money', 'month-change'], queryFn: getMonthChange })
}

export function useGoalProgress() {
  return useQuery({ queryKey: ['money', 'goals'], queryFn: listGoalProgress })
}

export function useMonthSavings() {
  return useQuery({ queryKey: ['money', 'month-savings'], queryFn: () => getMonthSavings() })
}

/** 1년 표 (해마다) */
export function useYearReport(year: number) {
  return useQuery({ queryKey: ['money', 'year', year], queryFn: () => getYearReport(year), placeholderData: keepPreviousData })
}

/** 회고 태그 통계: from~until 달 */
export function useTagReport(from: YearMonth, until: YearMonth) {
  return useQuery({ queryKey: ['money', 'tags', from, until], queryFn: () => getTagReport(from, until), placeholderData: keepPreviousData })
}

export function useUntaggedCount(month: YearMonth) {
  return useQuery({ queryKey: ['money', 'untagged', month], queryFn: () => countUntagged(month) })
}

export function useDashboard() {
  return useQuery({ queryKey: ['money', 'dashboard'], queryFn: getDashboard })
}

export function useProperties() {
  return useQuery({ queryKey: ['money', 'properties'], queryFn: listProperties })
}

export function useCashEntries(accountId: string) {
  return useQuery({ queryKey: ['money', 'cash-entries', accountId], queryFn: () => listCashEntries(accountId) })
}

/** 한 달 내역 전체. 거르기는 화면에서 바로 합니다. */
export function useMonthTransactions(month: YearMonth) {
  return useQuery({
    queryKey: ['money', 'month', month],
    queryFn: async () => (await listTransactions({ month, limit: 500 })).rows,
  })
}

/** 달과 상관없이 '확인 필요'인 내역 */
export function useReviewTransactions() {
  return useQuery({
    queryKey: ['money', 'review'],
    queryFn: async () => (await listTransactions({ needsReview: true, limit: 500 })).rows,
  })
}

export function useSearchTransactions(search: string) {
  return useQuery({
    queryKey: ['money', 'search', search],
    queryFn: () => listTransactions({ search, limit: 100 }),
    enabled: search !== '',
    placeholderData: keepPreviousData, // 글자를 치는 동안 앞 결과를 유지
  })
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['money', 'transaction', id],
    queryFn: () => getTransaction(id),
    // 목록에서 눌렀으면 이미 있는 내용을 먼저 보여 줌
    placeholderData: () =>
      queryClient
        .getQueriesData<Transaction[]>({ queryKey: ['money'], predicate: ({ queryKey }) => queryKey[1] === 'month' || queryKey[1] === 'review' })
        .flatMap(([, rows]) => rows ?? [])
        .find((row) => row.id === id),
  })
}

export function useReceiptUrl(transaction: Transaction) {
  return useQuery({
    queryKey: ['receipt', transaction.id, transaction.receipt_path],
    queryFn: () => getReceiptUrl(transaction),
    enabled: Boolean(transaction.receipt_path ?? transaction.receipt_legacy_url),
    staleTime: 300_000, // 주소가 10분 동안만 열림
  })
}

/** 고른 달까지 6개월 흐름. 마지막이 고른 달 */
export function useCashflow(month: YearMonth) {
  return useQuery({ queryKey: ['money', 'cashflow', month], queryFn: () => listCashflow(6, month) })
}

export function useCategorySpending(month: YearMonth) {
  return useQuery({ queryKey: ['money', 'category-spending', month], queryFn: () => listCategorySpending(month) })
}

export function useBudgetUsage(month: YearMonth) {
  return useQuery({ queryKey: ['money', 'budgets', month], queryFn: () => listBudgetUsage(month) })
}

export function usePortfolio() {
  return useQuery({ queryKey: ['money', 'portfolio'], queryFn: getPortfolio })
}

export function useAlerts() {
  return useQuery({ queryKey: ['money', 'alerts'], queryFn: listAlerts })
}

export function useAlertKeyInfo() {
  return useQuery({ queryKey: ['alert-key'], queryFn: getAlertKeyInfo })
}

/** 최근 거래 200건. 자주 쓰는 조합과 가게를 고르는 데 씁니다. */
export function useRecentTransactions(kind: TransactionKind) {
  return useQuery({
    queryKey: ['money', 'recent', kind],
    queryFn: async () => (await listTransactions({ kind, limit: 200 })).rows,
  })
}

export function useCategories(kind: TransactionKind) {
  return useQuery({ queryKey: ['reference', 'categories', kind], queryFn: () => listCategories(kind), staleTime: 600_000 })
}

export function usePaymentMethods() {
  return useQuery({ queryKey: ['reference', 'payment-methods'], queryFn: listPaymentMethods, staleTime: 600_000 })
}

export function useAccounts() {
  return useQuery({ queryKey: ['money', 'accounts'], queryFn: listAccounts })
}

/* 설정 화면: 숨긴 것까지, 쓰는 곳 수와 함께 */
export function useCategoryTree(kind: CategoryKind) {
  return useQuery({ queryKey: ['settings', 'categories', kind], queryFn: () => listCategoryTree(kind) })
}

export function usePaymentMethodsAll() {
  return useQuery({ queryKey: ['settings', 'payment-methods'], queryFn: listPaymentMethodsAll })
}

/** 회고 태그 (숨긴 것 포함). 거래 상세의 태그 칩도 이걸 씁니다. */
export function useReviewTags() {
  return useQuery({ queryKey: ['settings', 'tags'], queryFn: listReviewTags, staleTime: 600_000 })
}

/** 지출 입력창이 바로 열리도록 앱을 켤 때 미리 불러옵니다. */
export function useWarmUp() {
  useCategories('expense')
  usePaymentMethods()
  useRecentTransactions('expense')
}

/* ── 저장 ─────────────────────────────────────────────── */

export interface SaveTransaction extends TransactionInput {
  id: string
  kind: TransactionKind
}

async function saveTransaction({ kind, ...input }: SaveTransaction): Promise<Transaction> {
  const saved = await (kind === 'expense' ? createExpense(input) : createIncome(input))
  // 저장은 됐는데 응답을 못 받아 값을 고쳐 다시 누른 경우: 처음 것을 지금 값으로 맞춤
  const same =
    saved.amount === input.amount &&
    saved.category_id === input.categoryId &&
    saved.title === input.title &&
    saved.occurred_on === input.occurredOn &&
    saved.payment_method_id === (input.paymentMethodId ?? null) &&
    saved.account_id === (input.accountId ?? null)
  return same ? saved : updateTransaction(input.id, input)
}

export function useSaveTransaction() {
  return useMutation({ mutationFn: saveTransaction, onSuccess: refreshMoney })
}

export type TransactionPatch = Parameters<typeof updateTransaction>[1]

export function useUpdateTransaction() {
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TransactionPatch }) => updateTransaction(id, patch),
    onSuccess: refreshMoney,
  })
}

export function useDeleteTransaction() {
  return useMutation({ mutationFn: deleteTransaction, onSuccess: refreshMoney })
}

export function useSetBalance() {
  return useMutation({ mutationFn: setAccountBalance, onSuccess: refreshMoney })
}

export function useRotateAlertKey() {
  return useMutation({
    mutationFn: rotateAlertKey,
    gcTime: 0, // 키를 메모리에 남기지 않음
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['alert-key'] }),
  })
}

export function useDismissAlert() {
  return useMutation({
    mutationFn: dismissAlert,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['money', 'alerts'] }),
  })
}

/** 설정을 바꾸면 입력 목록·이름표·합계를 모두 새로 불러옴 */
export function refreshSettings(): void {
  void queryClient.invalidateQueries({ queryKey: ['settings'] })
  void queryClient.invalidateQueries({ queryKey: ['reference'] })
  refreshMoney()
}

/** 설정 화면의 저장·합치기·순서 바꾸기. 끝나면 관련 목록을 새로 불러옵니다. */
export function useSettingsAction() {
  return useMutation({ mutationFn: (run: () => Promise<unknown>) => run(), onSuccess: refreshSettings })
}

export function useSetReviewTag() {
  return useMutation({
    mutationFn: ({ id, tagId }: { id: string; tagId: string | null }) => setReviewTag(id, tagId),
    onSuccess: () => {
      refreshMoney()
      void queryClient.invalidateQueries({ queryKey: ['settings', 'tags'] })
    },
  })
}

/* ── 되돌리기 ─────────────────────────────────────────── */

export async function undoTransaction(id: string): Promise<void> {
  await deleteTransaction(id)
  refreshMoney()
}

/** 수정하기 전 값으로 */
export async function undoUpdate(before: Transaction): Promise<void> {
  await updateTransaction(before.id, {
    occurredOn: before.occurred_on,
    occurredTime: before.occurred_time,
    amount: before.amount,
    categoryId: before.category_id,
    title: before.title,
    paymentMethodId: before.payment_method_id,
    accountId: before.account_id,
    memo: before.memo,
    needsReview: before.needs_review,
  })
  refreshMoney()
}

export async function undoBalance(entryId: string): Promise<void> {
  await undoSetBalance(entryId)
  refreshMoney()
}
