import { Link } from 'react-router'
import type { Transaction } from '../services'
import { dayHeading, signed } from './format'

const effect = (row: Transaction) => (row.kind === 'income' ? row.amount : -row.amount)

/** 날짜별로 묶은 거래 목록. rows 는 최신순이어야 합니다. */
export function TransactionList({ rows, withMonth = false }: { rows: Transaction[]; withMonth?: boolean }) {
  const days = new Map<string, Transaction[]>()
  for (const row of rows) days.set(row.occurred_on, [...(days.get(row.occurred_on) ?? []), row])

  return (
    <div className="grid grid-cols-1 gap-stack">
      {[...days].map(([date, list]) => (
        <section key={date} className="rounded-card bg-card px-card py-2">
          <div className="flex min-h-10 items-center justify-between gap-3 text-sub text-t3">
            <h2>{dayHeading(date, withMonth)}</h2>
            <span className="num">{signed(list.reduce((sum, row) => sum + effect(row), 0))}</span>
          </div>
          {list.map((row) => (
            <TransactionRow key={row.id} row={row} />
          ))}
        </section>
      ))}
    </div>
  )
}

function TransactionRow({ row }: { row: Transaction }) {
  return (
    <Link to={`/ledger/${row.id}`} className="-mx-2 flex min-h-row items-center gap-3 rounded-field px-2 py-1 active:bg-field">
      <span className="min-w-0 flex-1">
        <span className="block truncate">{row.title}</span>
        <span className="block truncate text-caption text-t3">
          {row.needs_review && <span className="font-semibold text-warn">확인 필요 · </span>}
          {[row.category.name, row.payment_method?.name].filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className={`num font-semibold ${row.kind === 'income' ? 'text-income' : ''}`}>{signed(effect(row))}</span>
    </Link>
  )
}
