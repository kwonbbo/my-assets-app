import { useRef, useState } from 'react'
import { toAppError } from '../lib/errors'
import { undoBalance, useDashboard, useSetBalance } from '../queries'
import type { Account } from '../services'
import type { Currency } from '../types/database.types'
import { groupDigits, pressKey, type Key } from '../ui/amount'
import { accountName, dayLabel, usd, won } from '../ui/format'
import { AmountForm, Keypad } from '../ui/Keypad'
import { QueryState } from '../ui/QueryState'
import { Sheet, TrialNotice, useCloseOnce } from '../ui/Sheet'
import { showToast } from '../ui/toast-store'
import { accountsToCheck } from './balance-order'

interface Props {
  accountId: string
  /** 여러 통장을 이어서 맞추는 중 */
  chain: boolean
  onNext: (accountId: string) => void
  onClose: () => void
}

/** 계좌 잔액 수정 */
export function BalanceSheet({ accountId, chain, onNext, onClose }: Props) {
  const { close, isClosed } = useCloseOnce(onClose)
  const dashboard = useDashboard()
  const [done, setDone] = useState<string[]>([])
  const [dirty, setDirty] = useState(false)

  const account = dashboard.data?.accounts.find((a) => a.account_id === accountId)
  const rest = chain ? accountsToCheck(dashboard.data?.accounts ?? [], [...done, accountId]) : []

  function goNext() {
    if (isClosed()) return // 저장하는 사이 뒤로가기로 닫았으면 다시 열지 않음
    const next = rest[0]
    if (!next) return close()
    setDone((before) => [...before, accountId])
    setDirty(false)
    onNext(next.account_id)
  }

  return (
    <Sheet title={account ? accountName(account) : '잔액 수정'} onClose={close} keepOpen={dirty} history={false}>
      {account ? (
        <BalanceForm key={account.account_id} account={account} rest={chain ? rest.length : null} onDirty={setDirty} onNext={goNext} onClose={close} />
      ) : (
        <div className="px-card pb-6">{dashboard.data ? <p className="py-4 text-t2">계좌를 찾을 수 없어요.</p> : <QueryState query={dashboard} />}</div>
      )}
    </Sheet>
  )
}

interface FormProps {
  account: Account
  rest: number | null // 이어서 맞출 통장 수. null 이면 이 통장만
  onDirty: (dirty: boolean) => void
  onNext: () => void
  onClose: () => void
}

function BalanceForm({ account, rest, onDirty, onNext, onClose }: FormProps) {
  const hasUsd = account.brokerage_type === 'overseas'
  const [currency, setCurrency] = useState<Currency>(hasUsd ? 'USD' : 'KRW')
  const [value, setValue] = useState('')
  const save = useSetBalance()
  const busy = useRef(false)

  const money = currency === 'KRW' ? won : usd
  const before = currency === 'KRW' ? account.krw_balance : account.usd_balance
  const ready = value !== '' && !value.endsWith('.')
  const diff = Number(value) - before
  const changed = Math.abs(diff) >= (currency === 'KRW' ? 1 : 0.01)

  function type(key: Key) {
    const next = pressKey(value, key, { digits: 12, decimals: currency === 'KRW' ? 0 : 2 })
    setValue(next)
    onDirty(next !== '')
  }

  async function submit(then: () => void) {
    if (!ready || busy.current) return
    busy.current = true
    try {
      const balance = Number(value)
      const { entryId } = await save.mutateAsync({ accountId: account.account_id, balance, currency })
      showToast(`${accountName(account)} ${money(balance)}`, {
        label: '되돌리기',
        run: async () => {
          await undoBalance(entryId)
          showToast('되돌렸어요')
        },
      })
      then()
    } catch {
      // 오류는 save.error 로 버튼 위에 보여 줍니다.
    } finally {
      busy.current = false
    }
  }

  const chained = rest !== null && rest > 0
  const submitMain = () => void submit(chained ? onNext : onClose)

  return (
    <AmountForm onKey={type} onSubmit={submitMain}>
      <div className="min-h-0 flex-1 overflow-y-auto px-card">
        <TrialNotice />
        {hasUsd && (
          <div className="flex gap-2 pt-2">
            {(['USD', 'KRW'] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={currency === option}
                onClick={() => {
                  setCurrency(option)
                  setValue('')
                }}
                className="min-h-touch rounded-field bg-field px-4 text-sub text-t2 aria-pressed:bg-primary-weak aria-pressed:font-semibold aria-pressed:text-primary-text"
              >
                {option === 'USD' ? '달러' : '원화'}
              </button>
            ))}
          </div>
        )}
        <p className="num pt-2 text-sub text-t2">
          지금 {money(before)}
          {currency === 'KRW' && account.krw_as_of && ` · ${dayLabel(account.krw_as_of)} 확인`}
        </p>
        <p aria-live="polite" className={`num pt-1 text-display ${value ? '' : 'text-t3'}`}>
          {value ? (currency === 'KRW' ? `${groupDigits(value)}원` : `$${groupDigits(value)}`) : '실제 잔액은요?'}
        </p>
        <p className="num min-h-6 text-sub text-t2">
          {ready && (changed ? `${money(Math.abs(diff))} ${diff > 0 ? '늘어나요' : '줄어들어요'}` : '지금과 같아요')}
        </p>
      </div>

      <div className="shrink-0 px-card pb-4">
        <Keypad decimal={currency === 'USD'} onKey={type} />
        {save.error && (
          <p role="alert" className="pb-2 text-sub text-rise">
            {toAppError(save.error).message}
          </p>
        )}
        <div className="mt-1 flex gap-2">
          {chained && (
            <button
              type="button"
              onClick={() => (value === '' ? onNext() : void submit(onClose))}
              disabled={save.isPending}
              className="h-button shrink-0 rounded-button bg-field px-5 font-semibold text-t2"
            >
              {value === '' ? '건너뛰기' : '저장'}
            </button>
          )}
          <button
            type="button"
            data-primary
            onClick={submitMain}
            disabled={!ready || save.isPending}
            className="h-button min-w-0 flex-1 rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press disabled:bg-field disabled:text-t3"
          >
            {save.isPending ? '저장 중…' : chained ? '저장하고 다음 통장' : '저장'}
          </button>
        </div>
        {chained && <p className="pt-2 text-center text-caption text-t3">다음 통장 {rest}개</p>}
      </div>
    </AmountForm>
  )
}
