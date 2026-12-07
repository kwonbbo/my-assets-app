import { todayKst } from '../lib/date'
import type { Account } from '../services'

/** 자주 움직이는 통장이 먼저, 예금·적금은 나중 */
const GROUP: Record<Account['kind'], number> = {
  checking: 0,
  cma: 0,
  prepaid: 0,
  brokerage: 1,
  deposit: 2,
  savings: 2,
  subscription: 2,
}

/** 잔액을 맞출 통장: 오늘 아직 안 맞춘 것 중 확인한 지 오래된 순서 */
export function accountsToCheck(accounts: Account[], done: string[] = []): Account[] {
  return accounts
    .filter((account) => account.krw_as_of !== todayKst() && !done.includes(account.account_id))
    .sort((a, b) => GROUP[a.kind] - GROUP[b.kind] || (a.krw_as_of ?? '').localeCompare(b.krw_as_of ?? ''))
}
