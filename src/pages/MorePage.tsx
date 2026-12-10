import { useState } from 'react'
import { useAuth } from '../auth'
import { Page } from '../layout/Page'
import { toAppError } from '../lib/errors'
import { useAlerts, useReviewTransactions } from '../queries'
import { signOut } from '../services'
import { Card, Row } from '../ui/Card'

export function MorePage() {
  const { user } = useAuth()
  const reviewCount = useReviewTransactions().data?.length
  const unread = useAlerts().data?.unread.length
  const [error, setError] = useState('')

  async function handleSignOut() {
    setError('')
    try {
      await signOut()
    } catch (e) {
      setError(toAppError(e).message)
    }
  }

  return (
    <Page title="전체">
      <div className="grid grid-cols-1 items-start gap-stack desk:grid-cols-2">
        <Card title="관리">
          <Row to="/assets" label="자산 전체" caption="모든 계좌, 부동산, 대출" value="" />
          <Row to="/ledger?review=1" label="확인이 필요한 내역" value={reviewCount === undefined ? '' : `${reviewCount}건`} />
          <Row to="/ledger?view=analysis" label="지출 분석" value="" />
          <Row to="/invest?view=share" label="투자 비중" value="" />
        </Card>
        <Card title="설정">
          <Row to="/settings/categories" label="분류" caption="대분류·소분류 이름, 순서, 숨김" value="" />
          <Row to="/settings/payment-methods" label="결제수단" caption="카드·통장, 카드 알림 연결" value="" />
          <Row to="/settings/tags" label="회고 태그" caption="줄이기 가능, 만족, 흠..." value="" />
          <Row to="/alerts" label="카드 알림" caption="결제하면 자동으로 기록" value={unread ? `${unread}건` : ''} />
        </Card>
        <Card title="계정">
          <p className="min-h-touch truncate text-t2">{user?.email}</p>
          <button type="button" onClick={() => void handleSignOut()} className="min-h-row w-full text-left">
            로그아웃
          </button>
          {error && (
            <p role="alert" className="text-sub text-rise">
              {error}
            </p>
          )}
        </Card>
      </div>
    </Page>
  )
}
