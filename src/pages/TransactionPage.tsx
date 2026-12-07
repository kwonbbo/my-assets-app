import { useState } from 'react'
import { useParams } from 'react-router'
import { useGoBack, useSheet } from '../layout/navigation'
import { Page } from '../layout/Page'
import { toAppError } from '../lib/errors'
import { undoUpdate, useDeleteTransaction, useReceiptUrl, useTransaction, useUpdateTransaction } from '../queries'
import type { Transaction } from '../services'
import { Card, Row } from '../ui/Card'
import { accountName, dayLabel, signed } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { Sheet, TrialNotice } from '../ui/Sheet'
import { showToast } from '../ui/toast-store'

const SOURCE_LABEL: Record<Transaction['source'], string> = {
  manual: '직접 입력',
  import: '가져온 내역',
  receipt: '영수증',
  card_alert: '카드 알림',
  salary: '급여 자동 기록',
  recurring: '반복 자동 기록',
}

/** 거래 상세: 확인, 수정, 삭제 */
export function TransactionPage() {
  const { transactionId = '' } = useParams()
  const transaction = useTransaction(transactionId)
  return (
    <Page title="내역" back="/ledger">
      {transaction.data ? <Detail transaction={transaction.data} /> : <QueryState query={transaction} />}
    </Page>
  )
}

function Detail({ transaction }: { transaction: Transaction }) {
  const sheet = useSheet()
  const goBack = useGoBack('/ledger')
  const update = useUpdateTransaction()
  const [asking, setAsking] = useState(false)
  const receipt = useReceiptUrl(transaction).data

  const when = [dayLabel(transaction.occurred_on), transaction.occurred_time?.slice(0, 5)].filter(Boolean).join(' ')

  async function confirm() {
    try {
      await update.mutateAsync({ id: transaction.id, patch: { needsReview: false } })
      showToast('확인했어요', {
        label: '되돌리기',
        run: async () => {
          await undoUpdate(transaction)
          showToast('되돌렸어요')
        },
      })
      goBack()
    } catch (error) {
      showToast(toAppError(error).message)
    }
  }

  return (
    <div className="mx-auto grid max-w-page grid-cols-1 gap-stack">
      <Card>
        {transaction.needs_review && (
          <p className="mb-2 w-fit rounded-badge bg-warn-weak px-2 py-0.5 text-caption font-semibold text-warn">확인 필요</p>
        )}
        <p className="text-t2">{transaction.title}</p>
        <p className={`num text-display ${transaction.kind === 'income' ? 'text-income' : ''}`}>
          {signed(transaction.kind === 'income' ? transaction.amount : -transaction.amount)}
        </p>
        <p className="text-sub text-t3">{when}</p>
      </Card>

      <section className="rounded-card bg-card px-card py-2">
        <Row label={<Muted>분류</Muted>} value={transaction.category.name} />
        <Row label={<Muted>결제수단</Muted>} value={transaction.payment_method?.name ?? '없음'} />
        {transaction.account && <Row label={<Muted>통장</Muted>} value={accountName(transaction.account)} />}
        <Row label={<Muted>기록 방법</Muted>} value={SOURCE_LABEL[transaction.source]} />
        {transaction.memo && (
          <div className="py-3">
            <Muted>메모</Muted>
            <p className="pt-1 whitespace-pre-line">{transaction.memo}</p>
          </div>
        )}
        {receipt?.startsWith('https://') && (
          <a href={receipt} target="_blank" rel="noreferrer" className="flex min-h-row items-center font-semibold text-primary-text">
            영수증 보기
          </a>
        )}
      </section>

      <div className="grid gap-2">
        {transaction.needs_review && (
          <button
            type="button"
            disabled={update.isPending}
            onClick={() => void confirm()}
            className="h-button rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press"
          >
            확인했어요
          </button>
        )}
        <button
          type="button"
          onClick={() => sheet.open({ edit: transaction.id })}
          className={`h-button rounded-button font-semibold ${transaction.needs_review ? 'bg-card text-t2' : 'bg-primary text-on-primary active:bg-primary-press'}`}
        >
          수정
        </button>
        <button type="button" onClick={() => setAsking(true)} className="h-button rounded-button font-semibold text-rise">
          지우기
        </button>
      </div>

      {asking && <DeleteSheet transaction={transaction} onCancel={() => setAsking(false)} onDone={goBack} />}
    </div>
  )
}

function Muted({ children }: { children: string }) {
  return <span className="text-t2">{children}</span>
}

function DeleteSheet({ transaction, onCancel, onDone }: { transaction: Transaction; onCancel: () => void; onDone: () => void }) {
  const remove = useDeleteTransaction()

  async function submit() {
    try {
      await remove.mutateAsync(transaction.id)
      showToast(`${transaction.title} 내역을 지웠어요`)
      onDone()
    } catch {
      // 오류는 remove.error 로 보여 줍니다.
    }
  }

  return (
    <Sheet title="이 내역을 지울까요?" onClose={onCancel}>
      <div className="px-card pb-4">
        <TrialNotice />
        <p className="py-4 text-t2">
          {transaction.title} {signed(transaction.kind === 'income' ? transaction.amount : -transaction.amount)}
          <br />
          지우면 되돌릴 수 없어요.
        </p>
        {remove.error && (
          <p role="alert" className="pb-2 text-sub text-rise">
            {toAppError(remove.error).message}
          </p>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="h-button flex-1 rounded-button bg-field font-semibold text-t2">
            취소
          </button>
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => void submit()}
            className="h-button flex-1 rounded-button bg-rise-weak font-semibold text-rise"
          >
            {remove.isPending ? '지우는 중…' : '지우기'}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
