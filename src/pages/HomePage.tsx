import { Link } from 'react-router'
import { useSheet } from '../layout/navigation'
import { Page } from '../layout/Page'
import { currentMonth, todayKst } from '../lib/date'
import { useState } from 'react'
import { useAlertKeyInfo, useAlerts, useDashboard, useGoalProgress, useMonthChange, useMonthSavings, useNetWorthTrend, useReviewTransactions } from '../queries'
import type { Dashboard } from '../services'
import { accountsToCheck } from '../sheets/balance-order'
import { BudgetBar } from '../ui/BudgetBar'
import { Card, Row } from '../ui/Card'
import { accountName, isOlderThan, signed, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { Segmented } from '../ui/Segmented'
import { TrendChart, TrendTable, type TrendDatum } from '../ui/TrendChart'
import { showToast } from '../ui/toast-store'

export function HomePage() {
  const dashboard = useDashboard()
  return (
    <Page title="홈" layout="board">
      {dashboard.data ? <Content data={dashboard.data} /> : <QueryState query={dashboard} />}
    </Page>
  )
}

/*
 * 폰 1열 → 폴드·탭 세로 2열 → 탭 가로·PC 3열.
 * 맨 위는 늘 순자산(추이 포함), 그다음 이번 달 변동 이유와 저축 목표.
 */
function Content({ data }: { data: Dashboard }) {
  return (
    <div className="grid grid-cols-1 items-start gap-stack wide:grid-cols-2 desk:grid-cols-3">
      {data.jobProblems.length > 0 && (
        <p className="rounded-card bg-warn-weak p-card text-sub text-warn wide:col-span-2 desk:col-span-3">
          시세나 백업이 제때 되지 않았어요. 금액이 조금 다를 수 있어요.
        </p>
      )}
      <NetWorthCard data={data} />
      <ChangeCard />
      <GoalCard />
      <div className="grid grid-cols-1 gap-stack">
        <ReviewCard />
        <AlertCard />
        <SpendingCard data={data} />
      </div>
      <AccountsCard data={data} />
      <AssetsCard data={data} />
    </div>
  )
}

type Measure = 'net' | 'total'

function NetWorthCard({ data: { netWorth } }: { data: Dashboard }) {
  const [months, setMonths] = useState<6 | 12>(12)
  const [measure, setMeasure] = useState<Measure>('net')
  const [table, setTable] = useState(false)
  const trend = useNetWorthTrend(months)
  const change = useMonthChange().data
  const points: TrendDatum[] = (trend.data ?? []).map((p) => ({ month: p.month, basis: p.basis, value: measure === 'net' ? p.net_worth : p.total_assets }))
  const label = measure === 'net' ? '순자산' : '총자산'
  const rate = change?.change != null && change.prev_net_worth ? (change.change / Math.abs(change.prev_net_worth)) * 100 : null
  const bases = new Set(points.map((p) => p.basis))

  return (
    <Card className="wide:col-span-2">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="text-sub text-t2">순자산</h2>
          <p className="num text-display">{won(netWorth.net_worth)}</p>
          {change?.change != null && (
            <p className="num text-sub">
              <span className={`font-semibold ${change.change > 0 ? 'text-rise' : change.change < 0 ? 'text-fall' : ''}`}>
                {change.change > 0 ? '▲' : change.change < 0 ? '▼' : ''} {signed(change.change)}
                {rate !== null && ` (${rate > 0 ? '+' : ''}${rate.toFixed(1)}%)`}
              </span>{' '}
              <span className="text-t3">지난 월말보다</span>
            </p>
          )}
        </div>
        <dl className="num grid grid-cols-[auto_auto] gap-x-3 text-sub">
          <dt className="text-t3">총자산</dt>
          <dd className="text-right">{won(netWorth.total_assets)}</dd>
          <dt className="text-t3">부채</dt>
          <dd className="text-right">{won(-netWorth.total_debt)}</dd>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <div className="min-w-40 flex-1">
          <Segmented<Measure>
            label="보기"
            options={[
              { value: 'net', label: '순자산' },
              { value: 'total', label: '총자산' },
            ]}
            value={measure}
            onChange={setMeasure}
          />
        </div>
        <div className="min-w-40 flex-1">
          <Segmented<'6' | '12'>
            label="기간"
            options={[
              { value: '6', label: '6개월' },
              { value: '12', label: '12개월' },
            ]}
            value={String(months) as '6' | '12'}
            onChange={(value) => setMonths(Number(value) as 6 | 12)}
          />
        </div>
      </div>

      <div className="mt-3">
        {trend.data ? table ? <TrendTable data={points} label={label} /> : <TrendChart key={months} data={points} label={label} /> : <QueryState query={trend} />}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2 text-caption text-t3">
        <span className="flex flex-wrap gap-x-3">
          {bases.has('app') && <span>● 월말 기록</span>}
          {bases.has('sheet') && <span>○ 시트 기록</span>}
          {bases.has('estimate') && <span>┄ 추정</span>}
        </span>
        <button type="button" onClick={() => setTable(!table)} className="-mr-2 min-h-touch px-2 font-semibold text-primary-text">
          {table ? '그래프로 보기' : '표로 보기'}
        </button>
      </div>
      {(bases.has('sheet') || bases.has('estimate')) && (
        <p className="pt-1 text-caption text-t3">
          {bases.has('sheet') && '시트 기록은 아파트 시세 등 기준이 앱과 달라 이어지는 달에 차이가 날 수 있어요. '}
          {bases.has('estimate') && '추정은 앱의 첫 월말 기록에서 달마다 수입 − 지출 − 이자를 거꾸로 빼서 계산했어요(투자 평가손익은 빠짐).'}
        </p>
      )}
    </Card>
  )
}

/** 이번 달 순자산이 왜 변했나: 늘어난 이유(합 = 변화) + 남은 돈이 간 곳 */
function ChangeCard() {
  const change = useMonthChange()
  const c = change.data
  if (!c) return change.isPending || change.error ? <QueryState query={change} /> : null
  const month = Number(c.month.slice(5, 7))
  return (
    <Card>
      <h2 className="text-sub text-t2">{month}월 순자산 변화</h2>
      {c.change == null ? (
        <p className="pt-1 text-sub text-t3">지난 월말 기록이 없어 비교할 수 없어요.</p>
      ) : (
        <>
          <p className={`num text-display ${c.change > 0 ? 'text-rise' : c.change < 0 ? 'text-fall' : ''}`}>{signed(c.change)}</p>
          <h3 className="pt-3 text-caption font-semibold text-t3">늘어난 이유</h3>
          <Line label="수입 − 지출 − 대출 이자" caption={`수입 ${won(c.income)} · 지출 ${won(c.spending)} · 이자 ${won(c.interest)}`} value={c.flow} />
          {c.investment_change != null ? (
            <>
              <Line label="투자 평가손익" value={c.investment_change} />
              <Line label="부동산 시세" value={c.real_estate_change ?? 0} />
            </>
          ) : (
            <p className="py-2 text-caption text-t3">지난 월말이 {c.prev_basis === 'estimate' ? '추정' : '시트 기록'}이라 투자·부동산 변화는 기타에 포함돼요.</p>
          )}
          <Line label="기타" caption="잔액 맞춤, 아직 적지 않은 내역 등" value={c.other ?? 0} />
          <p className="pt-1 text-caption text-t3">네 줄을 더하면 변화와 같아요.</p>
        </>
      )}
      <h3 className="pt-4 text-caption font-semibold text-t3">남은 돈이 간 곳</h3>
      <Line label="저축 이체" value={c.saved_transfers} plain />
      <Line label="투자 (산 것 − 판 것)" value={c.invested} plain />
      <Line label="대출 원금" value={c.principal} plain />
      <Line label={c.kept >= 0 ? '통장에 남음' : '통장에서 꺼내 씀'} value={Math.abs(c.kept)} plain />
    </Card>
  )
}

function Line({ label, caption, value, plain }: { label: string; caption?: string; value: number; plain?: boolean }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-t border-line py-1.5 first-of-type:border-0">
      <span className="min-w-0">
        <span className="block text-sub">{label}</span>
        {caption && <span className="block text-caption text-t3">{caption}</span>}
      </span>
      <span className="num shrink-0 text-sub font-semibold">{plain ? won(value) : signed(value)}</span>
    </div>
  )
}

/** 저축 목표 진행 + 이번 달 저축률 */
function GoalCard() {
  const goals = useGoalProgress().data
  const savings = useMonthSavings().data
  const goal = goals?.[0]
  if (!goal) return null
  const percent = goal.target_amount > 0 ? Math.min(100, (goal.saved / goal.target_amount) * 100) : 0
  const left = Math.max(0, goal.target_amount - goal.saved)
  const today = todayKst()
  const daysLeft = Math.max(0, Math.round((Date.parse(goal.end_on) - Date.parse(today)) / 86_400_000))
  const monthsLeft = Math.max(1, (Number(goal.end_on.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(goal.end_on.slice(5, 7)) - Number(today.slice(5, 7)) + 1)
  return (
    <Card>
      <h2 className="text-sub text-t2">{goal.name}</h2>
      <p className="num pt-1">
        <span className="text-display">{won(goal.saved)}</span> <span className="text-sub text-t3">/ {won(goal.target_amount)}</span>
      </p>
      <div
        role="progressbar"
        aria-label={`${goal.name} 진행`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="mt-3 h-3 overflow-hidden rounded-full bg-field"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <p className="num flex justify-between pt-2 text-sub text-t2">
        <span>{percent.toFixed(1)}% 모았어요</span>
        <span>{daysLeft > 0 ? `${daysLeft}일 남음` : '기간 끝'}</span>
      </p>
      {left > 0 && daysLeft > 0 && <p className="num pt-1 text-sub text-t2">남은 {won(left)} · 한 달에 {won(Math.ceil(left / monthsLeft))}씩</p>}
      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sub">
        <span className="text-t2">이번 달 저축률</span>
        <span className="num font-semibold">{savings?.savings_rate != null ? `${savings.savings_rate}%` : '수입이 들어오면 계산돼요'}</span>
      </div>
      <p className="pt-1 text-caption text-t3">저축 이체 + 대출 원금 ÷ 수입</p>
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
