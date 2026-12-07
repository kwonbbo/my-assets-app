import { useEffect, useState } from 'react'
import { Page } from '../layout/Page'
import { toAppError } from '../lib/errors'
import { getDashboard, getPortfolio, listTransactions, type Dashboard, type Portfolio } from '../services'

interface Data {
  home: Dashboard
  portfolio: Portfolio
  transactions: number
}

const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`

/** 임시 홈: 연결 확인용 숫자만 있습니다. Step 3 에서 제대로 만듭니다. */
export function HomePage() {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    Promise.all([getDashboard(), getPortfolio(), listTransactions({ limit: 1 })])
      .then(([home, portfolio, list]) => {
        if (alive) setData({ home, portfolio, transactions: list.total })
      })
      .catch((e: unknown) => {
        if (alive) setError(toAppError(e).message)
      })
    return () => {
      alive = false
    }
  }, [])

  return (
    <Page title="홈">
      {error ? (
        <p role="alert" className="text-rise">
          {error}
        </p>
      ) : data ? (
        <Summary {...data} />
      ) : (
        <p className="text-t2">불러오는 중…</p>
      )}
    </Page>
  )
}

function Summary({ home, portfolio, transactions }: Data) {
  const { netWorth, change, cashflow } = home
  const rows: [string, string][] = [
    ['현금성', won(netWorth.cash)],
    ['투자', won(portfolio.value)],
    ['부채', won(netWorth.total_debt)],
    ['계좌', `${home.accounts.length}개`],
    ['거래', `${transactions}건`],
    ['이번 달 수입', won(cashflow.income)],
    ['이번 달 생활비', won(cashflow.living)],
    ['자동 작업', home.jobProblems.length ? '확인 필요' : '정상'],
  ]
  return (
    <div className="grid items-start gap-stack desk:grid-cols-[3fr_2fr]">
      <section className="rounded-card bg-card p-card">
        <h2 className="text-sub text-t2">순자산</h2>
        <p className="num text-display">{won(netWorth.net_worth)}</p>
        {change && change.amount !== 0 && (
          <p className={`num text-sub font-semibold ${change.amount > 0 ? 'text-rise' : 'text-fall'}`}>
            {change.amount > 0 ? '+' : '−'}
            {won(Math.abs(change.amount))} <span className="font-medium text-t3">지난 월말보다</span>
          </p>
        )}
      </section>
      <section className="rounded-card bg-card px-card py-2">
        <dl>
          {rows.map(([label, value]) => (
            <div key={label} className="flex min-h-touch items-center justify-between gap-4">
              <dt className="text-t2">{label}</dt>
              <dd className="num font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
