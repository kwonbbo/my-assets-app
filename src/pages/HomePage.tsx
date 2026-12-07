import { Link } from 'react-router'
import { useSheet } from '../layout/navigation'
import { Page } from '../layout/Page'
import { currentMonth } from '../lib/date'
import { useAlertKeyInfo, useAlerts, useDashboard, useReviewTransactions } from '../queries'
import type { Dashboard } from '../services'
import { accountsToCheck } from '../sheets/balance-order'
import { BudgetBar } from '../ui/BudgetBar'
import { Card, Row } from '../ui/Card'
import { accountName, isOlderThan, signed, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { showToast } from '../ui/toast-store'

export function HomePage() {
  const dashboard = useDashboard()
  return <Page title="홈">{dashboard.data ? <Content data={dashboard.data} /> : <QueryState query={dashboard} />}</Page>
}

function Content({ data }: { data: Dashboard }) {
  return (
    <div className="grid grid-cols-1 items-start gap-stack desk:grid-cols-2">
      <div className="grid grid-cols-1 gap-stack">
        {data.jobProblems.length > 0 && (
          <p className="rounded-card bg-warn-weak p-card text-sub text-warn">시세나 백업이 제때 되지 않았어요. 금액이 조금 다를 수 있어요.</p>
        )}
        <NetWorthCard data={data} />
        <ReviewCard />
        <AlertCard />
        <SpendingCard data={data} />
      </div>
      <div className="grid grid-cols-1 gap-stack">
        <AccountsCard data={data} />
        <AssetsCard data={data} />
      </div>
    </div>
  )
}

function NetWorthCard({ data: { netWorth, change } }: { data: Dashboard }) {
  return (
    <Card>
      <h2 className="text-sub text-t2">순자산</h2>
      <p className="num text-display">{won(netWorth.net_worth)}</p>
      {change && (
        <>
          <p className="num text-sub">
            <span className={`font-semibold ${change.amount > 0 ? 'text-rise' : change.amount < 0 ? 'text-fall' : ''}`}>{signed(change.amount)}</span>{' '}
            <span className="text-t3">지난 월말보다</span>
          </p>
          {change.note && <p className="pt-1 text-caption text-t3">지난 월말 기록 참고: {change.note}</p>}
        </>
      )}
    </Card>
  )
}

function SpendingCard({ data: { cashflow, budgets } }: { data: Dashboard }) {
  const pockets = budgets.filter((b) => b.scope === 'payment_method').sort((a, b) => b.monthly_amount - a.monthly_amount)
  return (
    <Link to="/ledger" className="block rounded-card active:opacity-80">
      <Card>
        <h2 className="text-sub text-t2">{Number(currentMonth().slice(5))}월에 쓴 돈</h2>
        <p className="num text-display">{won(cashflow.living)}</p>
        {pockets.map((budget) => (
          <BudgetBar key={budget.budget_id} budget={budget} />
        ))}
      </Card>
    </Link>
  )
}

function ReviewCard() {
  const count = useReviewTransactions().data?.length ?? 0
  if (count === 0) return null
  return (
    <section className="rounded-card bg-card px-card py-1">
      <Row to="/ledger?review=1" label="확인이 필요한 내역" value={<span className="text-warn">{count}건</span>} />
    </section>
  )
}

/** 카드 알림을 연결했는데 손볼 것이 있을 때만 */
function AlertCard() {
  const key = useAlertKeyInfo().data
  const unread = useAlerts().data?.unread.length ?? 0
  const silent = key ? isOlderThan(key.lastUsedAt ?? key.createdAt, 3) : false
  if (!silent && unread === 0) return null
  return (
    <section className="rounded-card bg-card px-card py-1">
      {unread > 0 && <Row to="/alerts" label="읽지 못한 카드 알림" value={<span className="text-warn">{unread}건</span>} />}
      {silent && <Row to="/alerts" label="카드 알림이 3일째 없어요" caption="MacroDroid가 켜져 있는지 확인해 주세요" value="" />}
    </section>
  )
}

function AccountsCard({ data: { accounts } }: { data: Dashboard }) {
  const sheet = useSheet()

  function checkBalances() {
    const first = accountsToCheck(accounts)[0]
    if (first) sheet.open({ balance: first.account_id, next: '1' })
    else showToast('오늘은 모든 통장을 확인했어요')
  }

  return (
    <Card
      title="통장"
      action={
        <button type="button" onClick={checkBalances} className="-mr-2 min-h-touch px-2 text-sub font-semibold text-primary-text">
          잔액 맞추기
        </button>
      }
    >
      {accounts
        .filter((account) => account.kind === 'checking')
        .map((account) => (
          <Row key={account.account_id} to={`/accounts/${account.account_id}`} label={accountName(account)} value={won(account.total_krw)} />
        ))}
    </Card>
  )
}

function AssetsCard({ data: { netWorth } }: { data: Dashboard }) {
  return (
    <Card title="자산">
      <Row to="/assets" label="현금" caption="통장, 예금, 적금" value={won(netWorth.cash)} />
      <Row to="/invest" label="투자" value={won(netWorth.investment)} />
      <Row to="/assets" label="부동산" value={won(netWorth.real_estate)} />
      <Row to="/assets" label="대출" value={won(-netWorth.total_debt)} />
    </Card>
  )
}
