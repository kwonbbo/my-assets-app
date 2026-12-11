import { X } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useGoBack, useSheet } from '../layout/navigation'
import { Page } from '../layout/Page'
import { toAppError } from '../lib/errors'
import { undoUpdate, useDeleteTransaction, useReceiptUrl, useReviewTags, useSetReviewTag, useTransaction, useUpdateTransaction } from '../queries'
import type { Transaction } from '../services'
import { Card, Row } from '../ui/Card'
import { TagDot } from '../ui/Edit'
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
  sheet: '가계부 시트(1~7월)',
}

/** 거래 상세: 확인, 수정, 삭제 */
/** 폰: 내역 상세 화면 */
export function TransactionPage() {
  const { transactionId = '' } = useParams()
  const transaction = useTransaction(transactionId)
  const goBack = useGoBack('/ledger')
  return (
    <Page title="내역" back="/ledger">
      {transaction.data ? <Detail transaction={transaction.data} onLeave={goBack} /> : <QueryState query={transaction} />}
    </Page>
  )
}

/** 넓은 화면: 가계부 목록 오른쪽에 펼친 상세. 닫으면 목록만 남습니다. */
export function TransactionPane({ id }: { id: string }) {
  const transaction = useTransaction(id)
  const navigate = useNavigate()
  const { search } = useLocation()
  const close = () => void navigate({ pathname: '/ledger', search }, { replace: true })
  return (
    <section aria-label="내역 상세">
      <div className="flex min-h-touch items-center pb-2">
        <h2 className="min-w-0 flex-1 text-heading">내역</h2>
        <button type="button" onClick={close} aria-label="상세 닫기" className="-mr-2 grid size-touch place-items-center text-t2">
          <X aria-hidden size={22} />
        </button>
      </div>
      {transaction.data ? <Detail transaction={transaction.data} onLeave={close} /> : <QueryState query={transaction} />}
    </section>
  )
}

function Detail({ transaction, onLeave }: { transaction: Transaction; onLeave: () => void }) {
  const sheet = useSheet()
  const goBack = onLeave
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
    <div className="mx-auto grid w-full max-w-page grid-cols-1 gap-stack">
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

      {transaction.kind === 'expense' && <ReviewTags key={transaction.id} transaction={transaction} />}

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

/** 돌아보기: 회고 태그 하나. 다시 누르면 뗌 */
function ReviewTags({ transaction }: { transaction: Transaction }) {
  const tags = useReviewTags().data
  const setTag = useSetReviewTag()
  const [current, setCurrent] = useState(transaction.review_tag_id)
  if (!tags) return null
  const shown = tags.filter((tag) => tag.is_active || tag.id === current)
  if (shown.length === 0) return null

  async function pick(id: string) {
    const before = current
    const next = id === current ? null : id
    setCurrent(next) // 바로 표시하고, 실패하면 되돌림
    try {
      await setTag.mutateAsync({ id: transaction.id, tagId: next })
    } catch (error) {
      setCurrent(before)
      showToast(toAppError(error).message)
    }
  }

  return (
    <section className="rounded-card bg-card px-card py-3">
      <p className="pb-2 text-sub text-t2">돌아보기</p>
      <div role="group" aria-label="회고 태그" className="flex flex-wrap gap-2">
        {shown.map((tag) => (
          <button
            key={tag.id}
            type="button"
            aria-pressed={tag.id === current}
            onClick={() => void pick(tag.id)}
            className="flex min-h-touch items-center gap-2 rounded-field bg-field px-4 text-sub text-t2 aria-pressed:bg-primary-weak aria-pressed:font-semibold aria-pressed:text-primary-text"
          >
            <TagDot color={tag.color} />
            {tag.name}
          </button>
        ))}
      </div>
    </section>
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
