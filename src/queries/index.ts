import { QueryClient, useMutation, useQuery } from '@tanstack/react-query'
import { toAppError } from '../lib/errors'
import {
  createExpense,
  createIncome,
  deleteTransaction,
  getDashboard,
  listCashEntries,
  listCategories,
  listPaymentMethods,
  listProperties,
  listTransactions,
  setAccountBalance,
  undoSetBalance,
  updateTransaction,
  type Transaction,
  type TransactionInput,
} from '../services'
import type { TransactionKind } from '../types/database.types'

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

export function useDashboard() {
  return useQuery({ queryKey: ['money', 'dashboard'], queryFn: getDashboard })
}

export function useProperties() {
  return useQuery({ queryKey: ['money', 'properties'], queryFn: listProperties })
}

export function useCashEntries(accountId: string) {
  return useQuery({ queryKey: ['money', 'cash-entries', accountId], queryFn: () => listCashEntries(accountId) })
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

export function useSetBalance() {
  return useMutation({ mutationFn: setAccountBalance, onSuccess: refreshMoney })
}

/* ── 되돌리기 ─────────────────────────────────────────── */

export async function undoTransaction(id: string): Promise<void> {
  await deleteTransaction(id)
  refreshMoney()
}

export async function undoBalance(entryId: string): Promise<void> {
  await undoSetBalance(entryId)
  refreshMoney()
}
