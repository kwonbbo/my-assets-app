import { useParams } from 'react-router'
import { Page } from '../layout/Page'
import { useDashboard, usePortfolio } from '../queries'
import type { Holding } from '../services'
import { Card, Row } from '../ui/Card'
import { accountName, dayLabel, gainColor, percent, quantity, signed, usd, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'

/** 종목 상세 */
export function HoldingPage() {
  const { holdingId } = useParams()
  const portfolio = usePortfolio()
  const holding = portfolio.data?.holdings.find((h) => h.holding_id === holdingId)
  return (
    <Page title={holding?.name ?? '종목'} back="/invest">
      {holding ? <Detail holding={holding} /> : portfolio.data ? <p className="py-4 text-t2">보유하지 않은 종목이에요.</p> : <QueryState query={portfolio} />}
    </Page>
  )
}

function Detail({ holding }: { holding: Holding }) {
  const account = useDashboard().data?.accounts.find((a) => a.account_id === holding.account_id)
  const money = holding.currency === 'USD' ? usd : won
  const profit = holding.value_krw - holding.cost_krw
  const unit = holding.market === 'GOLD' ? 'g' : '주'
  return (
    <div className="grid grid-cols-1 items-start gap-stack desk:grid-cols-2">
      <Card>
        <p className="text-sub text-t2">평가액</p>
        <p className="num text-display">{won(holding.value_krw)}</p>
        <p className={`num text-sub font-semibold ${gainColor(profit)}`}>
          {signed(profit)}
          {holding.cost_krw > 0 && ` (${percent(Math.abs((profit / holding.cost_krw) * 100))})`}
        </p>
      </Card>
      <section className="rounded-card bg-card px-card py-2">
        <Row label="수량" value={`${quantity(holding.quantity)}${unit}`} />
        <Row label="평균 단가" value={money(holding.avg_price)} />
        <Row
          label="현재가"
          caption={holding.price_date && `${dayLabel(holding.price_date)} 기준`}
          value={holding.price === null ? '시세 없음' : money(holding.price)}
        />
        <Row label="산 금액" value={won(holding.cost_krw)} />
        {holding.currency === 'USD' && (
          <>
            <Row label="주가로 번 돈" value={<span className={gainColor(holding.price_gain_krw)}>{signed(holding.price_gain_krw)}</span>} />
            <Row
              label="환율로 번 돈"
              caption={`평균 ${won(holding.avg_fx)} → 지금 ${won(holding.fx)}`}
              value={<span className={gainColor(holding.fx_gain_krw)}>{signed(holding.fx_gain_krw)}</span>}
            />
          </>
        )}
        {Math.round(holding.realized_krw) !== 0 && (
          <Row label="팔아서 번 돈" value={<span className={gainColor(holding.realized_krw)}>{signed(holding.realized_krw)}</span>} />
        )}
        {account && <Row to={`/accounts/${account.account_id}`} label="계좌" value={accountName(account)} />}
      </section>
    </div>
  )
}
