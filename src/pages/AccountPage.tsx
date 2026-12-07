import { useState } from 'react'
import { useParams } from 'react-router'
import { useSheet } from '../layout/navigation'
import { Page } from '../layout/Page'
import { toAppError } from '../lib/errors'
import { undoBalance, useCashEntries, useDashboard } from '../queries'
import type { Account, CashEntry } from '../services'
import { Card } from '../ui/Card'
import { accountName, dayLabel, signed, usd, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { showToast } from '../ui/toast-store'

const ENTRY_LABEL: Record<CashEntry['entry_type'], string> = {
  set: '잔액 확인',
  deposit: '입금',
  withdraw: '출금',
  buy: '매수',
  sell: '매도',
  fx: '환전',
  interest: '이자',
  dividend: '배당',
  fee_tax: '수수료·세금',
}

/** 계좌 상세: 잔액, 잔액 수정, 장부 */
export function AccountPage() {
  const { accountId = '' } = useParams()
  const dashboard = useDashboard()
  const account = dashboard.data?.accounts.find((a) => a.account_id === accountId)
  return (
    <Page title={account ? accountName(account) : '계좌'} back="/">
      {account ? (
        <div className="grid grid-cols-1 items-start gap-stack desk:grid-cols-2">
          <BalanceCard account={account} />
          <LedgerCard accountId={accountId} />
        </div>
      ) : dashboard.data ? (
        <p className="py-4 text-t2">계좌를 찾을 수 없어요.</p>
      ) : (
        <QueryState query={dashboard} />
      )}
    </Page>
  )
}

function BalanceCard({ account }: { account: Account }) {
  const sheet = useSheet()
  return (
    <Card>
      <p className="text-sub text-t2">{account.institution}</p>
      <p className="num text-display">{won(account.total_krw)}</p>
      {account.usd_balance !== 0 && (
        <p className="num text-sub text-t2">
          {usd(account.usd_balance)} + {won(account.krw_balance)}
        </p>
      )}
      {account.krw_as_of && account.brokerage_type !== 'overseas' && <p className="text-sub text-t3">{dayLabel(account.krw_as_of)} 확인</p>}
      <button
        type="button"
        onClick={() => sheet.open({ balance: account.account_id })}
        className="mt-4 h-button w-full rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press"
      >
        잔액 수정
      </button>
    </Card>
  )
}

function LedgerCard({ accountId }: { accountId: string }) {
  const entries = useCashEntries(accountId)
  return (
    <Card title="기록">
      {entries.data ? (
        entries.data.map((entry, index) => {
          const money = entry.currency === 'KRW' ? won : usd
          // 이 앱에서 한 가장 최근 잔액 수정만 되돌릴 수 있음
          const canUndo = index === 0 && entry.entry_type === 'set' && entry.legacy_id === null && entries.data.length > 1
          return (
            <div key={entry.id} className="flex min-h-row items-center gap-3 py-1">
              <div className="min-w-0 flex-1">
                <p className="truncate">{ENTRY_LABEL[entry.entry_type]}</p>
                <p className="truncate text-caption text-t3">{[dayLabel(entry.entry_date), entry.memo].filter(Boolean).join(' · ')}</p>
              </div>
              {canUndo && <UndoButton entryId={entry.id} />}
              <span className="num font-semibold">{entry.entry_type === 'set' ? money(entry.amount) : signed(entry.amount, money)}</span>
            </div>
          )
        })
      ) : (
        <QueryState query={entries} />
      )}
    </Card>
  )
}

function UndoButton({ entryId }: { entryId: string }) {
  const [busy, setBusy] = useState(false)

  async function undo() {
    setBusy(true)
    try {
      await undoBalance(entryId)
      showToast('되돌렸어요')
    } catch (error) {
      showToast(toAppError(error).message)
      setBusy(false)
    }
  }

  return (
    <button type="button" disabled={busy} onClick={() => void undo()} className="min-h-touch shrink-0 px-2 text-sub font-semibold text-primary-text disabled:text-t3">
      되돌리기
    </button>
  )
}
