import { Page } from '../layout/Page'
import { useDashboard, useProperties } from '../queries'
import type { Account } from '../services'
import { Card, Row } from '../ui/Card'
import { accountName, dayLabel, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'

const GROUPS: { title: string; kinds: Account['kind'][] }[] = [
  { title: '입출금', kinds: ['checking', 'cma', 'prepaid'] },
  { title: '예금·적금', kinds: ['deposit', 'savings', 'subscription'] },
  { title: '투자 계좌의 현금', kinds: ['brokerage'] },
]

/** 자산 전체: 모든 계좌, 부동산, 대출 */
export function AssetsPage() {
  const dashboard = useDashboard()
  const properties = useProperties()
  return (
    <Page title="자산 전체" back="/">
      {dashboard.data ? (
        <div className="grid grid-cols-1 items-start gap-stack desk:grid-cols-2">
          {GROUPS.map(({ title, kinds }) => (
            <Card key={title} title={title}>
              {dashboard.data.accounts
                .filter((account) => kinds.includes(account.kind))
                .map((account) => (
                  <Row
                    key={account.account_id}
                    to={`/accounts/${account.account_id}`}
                    label={accountName(account)}
                    caption={account.institution}
                    value={won(account.total_krw)}
                  />
                ))}
            </Card>
          ))}
          <Card title="부동산">
            {properties.data ? (
              properties.data.map((property) => (
                <Row
                  key={property.property_id}
                  label={property.name}
                  caption={property.priced_on && `${dayLabel(property.priced_on)} 시세`}
                  value={property.price === null ? '시세 없음' : won(property.price)}
                />
              ))
            ) : (
              <QueryState query={properties} />
            )}
          </Card>
          <Card title="대출">
            {dashboard.data.loans.map((loan) => (
              <Row key={loan.loan_id} label={loan.name} caption={loan.lender} value={won(-loan.balance)} />
            ))}
          </Card>
        </div>
      ) : (
        <QueryState query={dashboard} />
      )}
    </Page>
  )
}
