import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { useIsSplit } from '../layout/navigation'
import { AsideEmpty, Page } from '../layout/Page'
import { currentMonth, shiftMonth, type YearMonth } from '../lib/date'
import { useCashflow, useMonthTransactions, useReviewTags, useReviewTransactions, useSearchTransactions } from '../queries'
import { Card } from '../ui/Card'
import { Chip, Chips } from '../ui/Chips'
import { monthLabel, won } from '../ui/format'
import { QueryState } from '../ui/QueryState'
import { Segmented } from '../ui/Segmented'
import { TransactionList } from '../ui/TransactionList'
import { LedgerAnalysis } from './LedgerAnalysis'
import { YearView } from './ledger/YearView'
import { TransactionPage, TransactionPane } from './TransactionPage'

/*
 * 보고 있는 상태를 주소에 둡니다. 상세 화면에 갔다 돌아와도 그대로입니다.
 *   ?month=2026-11  ?view=analysis|year  ?year=2026  ?kind=expense  ?category={id}  ?tag={id}|none  |  ?review=1  |  ?q=검색어
 */
/**
 * 가계부 (/ledger, /ledger/:id)
 * - 폰: 목록 화면과 상세 화면이 따로
 * - 넓은 화면(680~): 목록 + 오른쪽 상세 2단
 */
export function LedgerScreen() {
  const split = useIsSplit()
  const { transactionId } = useParams()
  if (!split) return transactionId ? <TransactionPage /> : <LedgerPage aside={undefined} />
  return <LedgerPage aside={transactionId ? <TransactionPane key={transactionId} id={transactionId} /> : <AsideEmpty text="내역을 누르면 여기에 자세히 보여요" />} />
}

function LedgerPage({ aside }: { aside: ReactNode | undefined }) {
  const [params, setParams] = useSearchParams()

  function update(patch: Record<string, string | null>, push = false) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key)
      else next.set(key, value)
    }
    setParams(next, { replace: !push, preventScrollReset: !push })
  }

  if (params.has('q')) return <SearchView initial={params.get('q') ?? ''} onSearch={(q) => update({ q })} onClose={() => update({ q: null })} aside={aside} />
  if (params.has('review')) return <ReviewView onClose={() => update({ review: null })} aside={aside} />
  return <MonthView params={params} update={update} aside={aside} />
}

type Update = (patch: Record<string, string | null>, push?: boolean) => void

/* ── 한 달 ────────────────────────────────────────────── */

function MonthView({ params, update, aside }: { params: URLSearchParams; update: Update; aside: ReactNode | undefined }) {
  const asked = params.get('month') ?? ''
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) && asked <= currentMonth() ? asked : currentMonth()
  const view = params.get('view') === 'analysis' ? 'analysis' : params.get('view') === 'year' ? 'year' : 'list'
  const thisYear = Number(currentMonth().slice(0, 4))
  const askedYear = Number(params.get('year'))
  const year = Number.isInteger(askedYear) && askedYear >= 2000 && askedYear <= thisYear ? askedYear : Number(month.slice(0, 4))
  const summary = useCashflow(month).data?.at(-1)

  const goMonth = (by: number) => update({ month: shiftMonth(month, by), category: null, tag: null })
  const goYear = (by: number) => update({ year: String(year + by) })

  return (
    <Page
      title={view === 'year' ? `${year}년` : monthLabel(month)}
      layout={view === 'list' ? 'page' : 'board'}
      aside={view === 'list' ? aside : undefined}
      actions={
        <>
          {view === 'year' ? (
            <>
              <HeaderButton label="이전 해" onClick={() => goYear(-1)}>
                <ChevronLeft aria-hidden size={24} />
              </HeaderButton>
              <HeaderButton label="다음 해" disabled={year >= thisYear} onClick={() => goYear(1)}>
                <ChevronRight aria-hidden size={24} />
              </HeaderButton>
            </>
          ) : (
            <>
              <HeaderButton label="이전 달" onClick={() => goMonth(-1)}>
                <ChevronLeft aria-hidden size={24} />
              </HeaderButton>
              <HeaderButton label="다음 달" disabled={month >= currentMonth()} onClick={() => goMonth(1)}>
                <ChevronRight aria-hidden size={24} />
              </HeaderButton>
            </>
          )}
          <HeaderButton label="검색" edge onClick={() => update({ q: '' }, true)}>
            <Search aria-hidden size={22} />
          </HeaderButton>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-stack">
        {view !== 'year' && (
          <Card>
            <h2 className="text-sub text-t2">쓴 돈</h2>
            <p className="num text-display">{summary ? won(summary.living) : '…'}</p>
            <p className="num text-sub text-t2">들어온 돈 {summary ? won(summary.income) : '…'}</p>
          </Card>
        )}
        <Segmented
          label="보기"
          options={[
            { value: 'list', label: '내역' },
            { value: 'analysis', label: '분석' },
            { value: 'year', label: '1년' },
          ]}
          value={view}
          onChange={(next) => update({ view: next === 'list' ? null : next, year: null })}
        />
        {view === 'list' ? (
          <MonthList month={month} params={params} update={update} />
        ) : view === 'analysis' ? (
          <LedgerAnalysis
            month={month}
            onMonth={(next) => update({ month: next, category: null })}
            onCategory={(category) => update({ view: null, kind: null, tag: null, category }, true)}
            onTag={(tag) => update({ view: null, kind: null, category: null, tag }, true)}
          />
        ) : (
          <YearView year={year} onOpen={(next, category) => update({ view: null, year: null, month: next, kind: null, tag: null, category }, true)} />
        )}
      </div>
    </Page>
  )
}

function MonthList({ month, params, update }: { month: YearMonth; params: URLSearchParams; update: Update }) {
  const transactions = useMonthTransactions(month)
  const reviewCount = useReviewTransactions().data?.length ?? 0
  const tags = useReviewTags().data
  const kind = params.get('kind')
  const categoryId = params.get('category')
  const tag = params.get('tag')

  const rows = transactions.data?.filter(
    (row) =>
      (!kind || row.kind === kind) &&
      (!categoryId || row.category_id === categoryId) &&
      (!tag || (tag === 'none' ? row.kind === 'expense' && row.review_tag_id === null : row.review_tag_id === tag)),
  )
  const categoryName = transactions.data?.find((row) => row.category_id === categoryId)?.category.name
  const tagName = tag === 'none' ? '태그 안 단 지출' : (tags?.find((item) => item.id === tag)?.name ?? '태그')

  return (
    <>
      <Chips label="거르기">
        {categoryId || tag ? (
          <Chip on onClick={() => update({ category: null, tag: null })}>
            <span className="flex items-center gap-1">
              {categoryId ? (categoryName ?? '분류') : tagName} <X aria-label="거르기 해제" size={16} />
            </span>
          </Chip>
        ) : (
          [
            { value: null, label: '전체' },
            { value: 'expense', label: '지출' },
            { value: 'income', label: '수입' },
          ].map((option) => (
            <Chip key={option.label} on={kind === option.value} onClick={() => update({ kind: option.value })}>
              {option.label}
            </Chip>
          ))
        )}
        {reviewCount > 0 && (
          <Chip on={false} onClick={() => update({ review: '1' }, true)}>
            <span className="font-semibold text-warn">확인 필요 {reviewCount}</span>
          </Chip>
        )}
      </Chips>
      {!rows ? (
        <QueryState query={transactions} />
      ) : rows.length > 0 ? (
        <TransactionList rows={rows} />
      ) : (
        <Empty text={`${monthLabel(month)} 내역이 없어요`}>
          <button
            type="button"
            onClick={() => update({ month: shiftMonth(month, -1), kind: null, category: null, tag: null })}
            className="mt-3 min-h-touch rounded-button bg-primary-weak px-5 font-semibold text-primary-text"
          >
            {monthLabel(shiftMonth(month, -1))} 보기
          </button>
        </Empty>
      )}
    </>
  )
}

/* ── 확인 필요 ────────────────────────────────────────── */

function ReviewView({ onClose, aside }: { onClose: () => void; aside: ReactNode | undefined }) {
  const transactions = useReviewTransactions()
  return (
    <Page
      aside={aside}
      title="확인 필요"
      actions={
        <HeaderButton label="닫기" edge onClick={onClose}>
          <X aria-hidden size={24} />
        </HeaderButton>
      }
    >
      {!transactions.data ? (
        <QueryState query={transactions} />
      ) : transactions.data.length > 0 ? (
        <>
          <p className="pb-3 text-sub text-t2">내용이 맞는지 보고 '확인했어요'를 눌러 주세요. 모두 {transactions.data.length}건이에요.</p>
          <TransactionList rows={transactions.data} withMonth />
        </>
      ) : (
        <Empty text="확인할 내역이 없어요" />
      )}
    </Page>
  )
}

/* ── 검색 ─────────────────────────────────────────────── */

function SearchView({ initial, onSearch, onClose, aside }: { initial: string; onSearch: (q: string) => void; onClose: () => void; aside: ReactNode | undefined }) {
  const [typed, setTyped] = useState(initial)
  const word = initial.trim()
  const result = useSearchTransactions(word)

  // 글자를 다 치고 0.3초 뒤에 찾기
  useEffect(() => {
    if (typed === initial) return
    const timer = setTimeout(() => onSearch(typed), 300)
    return () => clearTimeout(timer)
  })

  return (
    <Page
      aside={aside}
      title="검색"
      actions={
        <HeaderButton label="닫기" edge onClick={onClose}>
          <X aria-hidden size={24} />
        </HeaderButton>
      }
    >
      <input
        autoFocus={initial === ''}
        type="search"
        aria-label="내용 검색"
        placeholder="가게 이름이나 내용"
        enterKeyHint="search"
        autoComplete="off"
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        className="mb-3 min-h-row w-full rounded-field bg-card px-4"
      />
      {word === '' ? null : !result.data ? (
        <QueryState query={result} />
      ) : result.data.rows.length > 0 ? (
        <>
          <p className="pb-3 text-sub text-t2">
            {result.data.total}건{result.data.total > result.data.rows.length && ` 중 최근 ${result.data.rows.length}건`}
          </p>
          <TransactionList rows={result.data.rows} withMonth />
        </>
      ) : (
        <Empty text="찾는 내역이 없어요" />
      )}
    </Page>
  )
}

/* ── 부품 ─────────────────────────────────────────────── */

interface HeaderButtonProps {
  label: string
  onClick: () => void
  disabled?: boolean
  edge?: boolean // 맨 오른쪽 버튼
  children: ReactNode
}

function HeaderButton({ label, onClick, disabled, edge, children }: HeaderButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-touch shrink-0 place-items-center text-t2 disabled:opacity-30 ${edge ? '-mr-3' : ''}`}
    >
      {children}
    </button>
  )
}

function Empty({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="py-section text-center">
      <p className="text-t2">{text}</p>
      {children}
    </div>
  )
}
