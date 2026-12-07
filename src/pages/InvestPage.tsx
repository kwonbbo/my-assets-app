import { useSearchParams } from 'react-router'
import { Page } from '../layout/Page'
import { useDashboard, usePortfolio } from '../queries'
import type { Account, Holding, Portfolio } from '../services'
import type { AssetClass } from '../types/database.types'
import { Card, Row } from '../ui/Card'
import { Chip, Chips } from '../ui/Chips'
import { accountName, dayLabel, gainColor, percent, quantity, signed, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { Segmented } from '../ui/Segmented'
import { ShareBar } from '../ui/ShareBar'

const CLASS: Record<AssetClass, { label: string; color: string }> = {
  equity: { label: '주식', color: 'bg-asset-equity' },
  bond: { label: '채권', color: 'bg-asset-bond' },
  reit: { label: '리츠', color: 'bg-asset-reit' },
  gold: { label: '금', color: 'bg-asset-gold' },
  other: { label: '기타', color: 'bg-asset-other' },
}

export function InvestPage() {
  const portfolio = usePortfolio()
  const dashboard = useDashboard() // 계좌 이름
  return (
    <Page title="투자">
      {portfolio.data && dashboard.data ? (
        <Content portfolio={portfolio.data} accounts={dashboard.data.accounts} />
      ) : (
        <QueryState query={portfolio.data ? dashboard : portfolio} />
      )}
    </Page>
  )
}

function Content({ portfolio, accounts }: { portfolio: Portfolio; accounts: Account[] }) {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'share' ? 'share' : 'list'
  const priceDates = portfolio.holdings.flatMap((h) => h.price_date ?? []).sort()

  function update(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value === null) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return (
    <div className="grid grid-cols-1 gap-stack">
      <Card>
        <h2 className="text-sub text-t2">내 투자</h2>
        <p className="num text-display">{won(portfolio.value)}</p>
        <p className={`num text-sub font-semibold ${gainColor(portfolio.profit)}`}>
          {signed(portfolio.profit)}
          {portfolio.profitRate !== null && ` (${percent(Math.abs(portfolio.profitRate))})`}
        </p>
      </Card>
      <Segmented
        label="보기"
        options={[
          { value: 'list', label: '종목' },
          { value: 'share', label: '비중' },
        ]}
        value={view}
        onChange={(next) => update('view', next === 'list' ? null : next)}
      />
      {view === 'list' ? (
        <HoldingList portfolio={portfolio} accounts={accounts} accountId={params.get('account')} onAccount={(id) => update('account', id)} />
      ) : (
        <Shares portfolio={portfolio} accounts={accounts} />
      )}
      {priceDates.length > 0 && <p className="text-center text-caption text-t3">시세 {dayLabel(priceDates[priceDates.length - 1])} 기준</p>}
    </div>
  )
}

const nameOf = (accounts: Account[], id: string) => {
  const account = accounts.find((a) => a.account_id === id)
  return account ? accountName(account) : '계좌'
}

interface ListProps {
  portfolio: Portfolio
  accounts: Account[]
  accountId: string | null
  onAccount: (id: string | null) => void
}

function HoldingList({ portfolio, accounts, accountId, onAccount }: ListProps) {
  // 주소에 있는 계좌에 종목이 없으면 전체로
  const selected = portfolio.byAccount.find((group) => group.key === accountId)
  const holdings = portfolio.holdings.filter((h) => !selected || h.account_id === selected.key)
  return (
    <>
      <Chips label="계좌">
        <Chip on={!selected} onClick={() => onAccount(null)}>
          전체
        </Chip>
        {portfolio.byAccount.map((group) => (
          <Chip key={group.key} on={group === selected} onClick={() => onAccount(group.key)}>
            {nameOf(accounts, group.key)}
          </Chip>
        ))}
      </Chips>
      <section className="rounded-card bg-card px-card py-2">
        {selected && (
          <div className="border-b border-line">
            <Row
              label={nameOf(accounts, selected.key)}
              value={
                <span className="block text-right">
                  {won(selected.value)}
                  <span className={`block text-caption ${gainColor(selected.profit)}`}>{signed(selected.profit)}</span>
                </span>
              }
            />
          </div>
        )}
        {holdings.map((holding) => (
          <HoldingRow key={holding.holding_id} holding={holding} account={selected ? null : nameOf(accounts, holding.account_id)} />
        ))}
        {holdings.length === 0 && <p className="py-4 text-sub text-t2">보유한 종목이 없어요.</p>}
      </section>
    </>
  )
}

function HoldingRow({ holding, account }: { holding: Holding; account: string | null }) {
  const profit = holding.value_krw - holding.cost_krw
  const amount = `${quantity(holding.quantity)}${holding.market === 'GOLD' ? 'g' : '주'}`
  return (
    <Row
      to={`/invest/${holding.holding_id}`}
      label={holding.name}
      caption={[amount, account].filter(Boolean).join(' · ')}
      value={
        holding.price === null ? (
          <span className="font-medium text-t3">시세 없음</span>
        ) : (
          <span className="block text-right">
            {won(holding.value_krw)}
            <span className={`block text-caption ${gainColor(profit)}`}>
              {holding.cost_krw > 0 ? signed((profit / holding.cost_krw) * 100, percent) : signed(profit)}
            </span>
          </span>
        )
      }
    />
  )
}

function Shares({ portfolio, accounts }: { portfolio: Portfolio; accounts: Account[] }) {
  return (
    <div className="grid grid-cols-1 items-start gap-stack desk:grid-cols-2">
      <Card title="자산군">
        <ShareBar parts={portfolio.byClass.map((group) => ({ ...group, ...CLASS[group.key] }))} />
      </Card>
      <Card title="계좌">
        {portfolio.byAccount.map((group) => (
          <Row
            key={group.key}
            label={nameOf(accounts, group.key)}
            caption={won(group.value)}
            value={
              <span className="block text-right">
                {percent(group.share)}
                <span className={`block text-caption ${gainColor(group.profit)}`}>{signed(group.profit)}</span>
              </span>
            }
          />
        ))}
      </Card>
    </div>
  )
}
