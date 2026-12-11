import { ChevronDown, ChevronRight } from 'lucide-react'
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { useIsDesk, useIsSplit } from '../../layout/navigation'
import type { YearMonth } from '../../lib/date'
import { useReviewTags, useTagReport, useYearReport } from '../../queries'
import { buildYear, monthsText, type Months, type YearLine, type YearModel } from '../../services'
import type { TagColor } from '../../types/database.types'
import { Card } from '../../ui/Card'
import { Chip, Chips } from '../../ui/Chips'
import { TagDot } from '../../ui/Edit'
import { won } from '../../ui/format'
import { QueryState } from '../../ui/QueryState'
import { Segmented } from '../../ui/Segmented'
import { Sheet } from '../../ui/Sheet'

interface Props {
  year: number
  /** 그 달 그 분류 내역으로 */
  onOpen: (month: YearMonth, categoryId: string) => void
}

/** 가계부 '1년': 시트 통합시트처럼 분류 × 1~12월 */
export function YearView({ year, onOpen }: Props) {
  const report = useYearReport(year)
  const model = useMemo(() => (report.data ? buildYear(report.data, year) : null), [report.data, year])
  if (!model) return <QueryState query={report} />
  return (
    <div className="grid grid-cols-1 gap-stack">
      <Summary model={model} />
      <Bars model={model} />
      <YearTable model={model} onOpen={onOpen} />
    </div>
  )
}

/* ── 요약 ─────────────────────────────────────────────── */

function Summary({ model }: { model: YearModel }) {
  const tiles: { label: string; value: string; caption?: string }[] = [
    { label: '총 수입', value: won(model.income.total) },
    { label: '총 저축', value: won(model.saving.total), caption: '대출 원금 포함' },
    { label: '총 지출', value: won(model.spending.total), caption: '대출 이자 포함' },
    { label: '저축률', value: model.savingsRate === null ? '–' : `${model.savingsRate}%`, caption: '저축 ÷ 수입' },
  ]
  return (
    <Card>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 desk:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label}>
            <dt className="text-sub text-t2">{tile.label}</dt>
            <dd className="num text-heading">{tile.value}</dd>
            {tile.caption && <dd className="text-caption text-t3">{tile.caption}</dd>}
          </div>
        ))}
      </dl>
      <p className="mt-3 border-t border-line pt-3 text-caption text-t3">
        {model.averageMonths.length > 0
          ? `월평균은 다 끝난, 가계부를 쓴 ${monthsText(model.averageMonths)} (${model.averageMonths.length}개월)로 나눠요.`
          : '다 끝난 달 기록이 쌓이면 월평균이 나와요.'}
      </p>
    </Card>
  )
}

/* ── 12개월 막대 ──────────────────────────────────────── */

function Bars({ model }: { model: YearModel }) {
  const recorded = new Set(model.recordedMonths)
  const max = Math.max(1, ...model.recordedMonths.flatMap((i) => [model.income.amounts[i], model.spending.amounts[i]]))
  const height = (value: number) => `${value > 0 ? Math.max(3, (value / max) * 100) : 0}%`
  return (
    <Card title="달마다 들어오고 나간 돈">
      <div className="flex gap-4 text-caption text-t2">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-full bg-income" />
          수입
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-full bg-primary" />
          지출
        </span>
      </div>
      <div aria-hidden className="mt-3 grid grid-cols-12 gap-0.5">
        {model.income.amounts.map((income, i) => (
          <div key={i} className="text-center text-caption text-t3">
            <div className="flex h-24 items-end justify-center gap-px">
              {recorded.has(i) && (
                <>
                  <span className="w-1.5 rounded-t-sm bg-income wide:w-2.5" style={{ height: height(income) }} />
                  <span className="w-1.5 rounded-t-sm bg-primary wide:w-2.5" style={{ height: height(model.spending.amounts[i]) }} />
                </>
              )}
            </div>
            <span className={i === model.current ? 'font-semibold text-t1' : ''}>{i + 1}</span>
          </div>
        ))}
      </div>
      <p className="sr-only">아래 표에 같은 금액이 달마다 있어요.</p>
    </Card>
  )
}

/* ── 표 ───────────────────────────────────────────────── */

interface Detail {
  line: YearLine
  amounts: Months
}

/**
 * 폰·폴드 접음: 분류 · 고른 달 · 합계 · 월평균 (4열)
 * 폴드 펼침·탭 세로: 분류 + 반기 6개월 + 합계 + 평균 (9열)
 * 탭 가로·PC: 분류 + 12개월 + 합계 + 평균 (15열, 분류 칸 고정)
 */
function YearTable({ model, onOpen }: { model: YearModel; onOpen: Props['onOpen'] }) {
  const split = useIsSplit()
  const desk = useIsDesk()
  // 처음 보여줄 달: 다 끝난 마지막 기록 달 (없으면 이번 달, 다른 해면 12월)
  const start = model.averageMonths.at(-1) ?? model.current ?? 11
  const [pick, setPick] = useState(start)
  const [half, setHalf] = useState<'1' | '2'>(start < 6 ? '1' : '2')
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [detail, setDetail] = useState<Detail | null>(null)
  const tags = useTagRows(model.year)

  const cols = desk ? range(0, 12) : split ? range(half === '1' ? 0 : 6, 6) : [pick]
  const allGroups = model.sections.flatMap((s) => s.groups.filter((g) => g.children.length > 0).map((g) => g.key))
  const allOpen = allGroups.length > 0 && allGroups.every((key) => open.has(key))
  const missing = range(0, model.current === null ? 12 : model.current + 1).filter((i) => !model.recordedMonths.includes(i) && !model.future[i])

  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  return (
    <Card
      title="분류별 1년"
      action={
        allGroups.length > 0 && (
          <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(allGroups))} className="-mr-2 min-h-touch px-2 text-sub font-semibold text-primary-text">
            {allOpen ? '모두 접기' : '모두 펼치기'}
          </button>
        )
      }
    >
      {!split && (
        <div className="mb-3">
          <Chips label="볼 달">
            {range(0, 12).map((i) => (
              <Chip key={i} on={i === pick} onClick={() => setPick(i)}>
                <span className={model.future[i] ? 'text-t3' : ''}>{i + 1}월</span>
              </Chip>
            ))}
          </Chips>
        </div>
      )}
      {split && !desk && (
        <div className="mb-3 max-w-80">
          <Segmented<'1' | '2'>
            label="반기"
            options={[
              { value: '1', label: '1~6월' },
              { value: '2', label: '7~12월' },
            ]}
            value={half}
            onChange={setHalf}
          />
        </div>
      )}

      <div className="relative -mx-card overflow-x-auto px-card">
        {/* 탭 가로·PC: 칸 폭을 내용에 맞추고, 모자라면 분류 칸만 고정한 채 옆으로 밀림. 폰·폴드: 고정 폭 */}
        <table className={`num w-full border-separate border-spacing-0 ${desk ? '' : 'table-fixed'} ${split ? 'text-[0.75rem]' : 'text-caption'}`}>
          <caption className="sr-only">
            {model.year}년 분류별 금액, 단위 원. {desk ? '1~12월' : split ? (half === '1' ? '1~6월' : '7~12월') : `${pick + 1}월`}, 합계, 월평균
          </caption>
          {!desk && (
            <colgroup>
              <col className={split ? 'w-[16%]' : 'w-[22%]'} />
              {cols.map((i) => (
                <col key={i} />
              ))}
              <col className={split ? 'w-[11%]' : ''} />
              <col className={split ? 'w-[10%]' : ''} />
            </colgroup>
          )}
          <thead>
            <tr className="text-t3">
              <th scope="col" className={`sticky left-0 z-10 bg-card py-2 pr-2 text-left font-medium ${desk ? 'w-28 max-w-28' : ''}`}>
                분류
              </th>
              {cols.map((i) => (
                <th key={i} scope="col" className={`py-2 text-right font-medium ${split ? 'pl-1.5' : 'pl-1'} ${desk ? 'min-w-16' : ''} ${i === model.current ? 'text-primary-text' : ''}`}>
                  {i + 1}월{i === model.current && <span className="sr-only"> (진행 중)</span>}
                </th>
              ))}
              <th scope="col" className={`py-2 text-right font-medium text-t2 ${split ? 'pl-1.5' : 'pl-1'}`}>
                합계
              </th>
              <th scope="col" className={`py-2 text-right font-medium text-t2 ${split ? 'pl-1.5' : 'pl-1'}`}>
                월평균
              </th>
            </tr>
          </thead>
          <tbody>
            {model.sections
              .filter((section) => section.groups.length > 0)
              .map((section) => (
                <Fragment key={section.key}>
                  <Row line={section} cols={cols} model={model} tone="section" />
                  {section.groups.map((group) => (
                    <Fragment key={group.key}>
                      <Row
                        line={group}
                        cols={cols}
                        model={model}
                        tone="group"
                        expanded={group.children.length > 0 ? open.has(group.key) : undefined}
                        onLabel={() => (group.children.length > 0 ? toggle(group.key) : setDetail({ line: group, amounts: group.amounts }))}
                      />
                      {open.has(group.key) &&
                        group.children.map((child) => (
                          <Row key={child.key} line={child} cols={cols} model={model} tone="child" onLabel={() => setDetail({ line: child, amounts: child.amounts })} />
                        ))}
                    </Fragment>
                  ))}
                </Fragment>
              ))}
            <Row line={model.spending} cols={cols} model={model} tone="total" label="지출 합계" />
            <Row line={model.left} cols={cols} model={model} tone="total" label="남은 돈" signed />
            {tags.length > 0 && (
              <>
                <tr>
                  <th colSpan={cols.length + 3} scope="colgroup" className="sticky left-0 bg-card pt-4 pb-1 text-left text-caption font-semibold text-t3">
                    회고 태그 (지출, 합계에 따로 더하지 않음)
                  </th>
                </tr>
                {tags.map((tag) => (
                  <Row
                    key={tag.line.key}
                    line={withAverage(tag.line, model)}
                    cols={cols}
                    model={model}
                    tone="child"
                    icon={<TagDot color={tag.color} size={8} />}
                  />
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 grid gap-1 text-caption text-t3">
        {missing.length > 0 && <p>{monthsText(missing)}은 가계부 기록이 없어 대출 상환만 보여요.</p>}
        {model.current !== null && <p>{model.current + 1}월은 진행 중이라 월평균에서 빼요.</p>}
        <p>대출 원금은 저축, 대출 이자는 고정 지출, 카드 할부는 변동 지출에 넣었어요.</p>
      </div>

      {detail && (
        <DetailSheet
          detail={detail}
          model={model}
          onClose={() => setDetail(null)}
          onOpen={(i) => {
            const id = detail.line.categoryId
            setDetail(null)
            if (id) onOpen(`${model.year}-${String(i + 1).padStart(2, '0')}`, id)
          }}
        />
      )}
    </Card>
  )
}

type Tone = 'section' | 'group' | 'child' | 'total'

interface RowProps {
  line: YearLine
  cols: number[]
  model: YearModel
  tone: Tone
  label?: string
  expanded?: boolean
  signed?: boolean
  icon?: ReactNode
  onLabel?: () => void
}

function Row({ line, cols, model, tone, label, expanded, signed, icon, onLabel }: RowProps) {
  const split = useIsSplit()
  const strong = tone === 'section' || tone === 'total'
  const bg = tone === 'section' ? 'bg-field' : 'bg-card'
  const cell = `border-t border-line py-0 text-right whitespace-nowrap ${split ? 'pl-1.5' : 'pl-1'} ${strong ? 'font-semibold text-t1' : 'text-t1'}`
  const name = label ?? line.label
  const text = (
    <span className={`flex min-w-0 items-center gap-1 ${tone === 'child' ? 'pl-3 text-t2' : ''}`}>
      {expanded !== undefined && (expanded ? <ChevronDown aria-hidden size={14} className="shrink-0 text-t3" /> : <ChevronRight aria-hidden size={14} className="shrink-0 text-t3" />)}
      {icon}
      <span className={split ? 'truncate' : 'line-clamp-2'}>{name}</span>
    </span>
  )
  return (
    <tr className={strong ? 'font-semibold' : ''}>
      <th scope="row" className={`sticky left-0 z-10 h-11 max-w-28 border-t border-line pr-2 text-left font-[inherit] ${bg} ${tone === 'section' ? 'rounded-l-field' : ''}`}>
        {onLabel ? (
          <button type="button" onClick={onLabel} aria-expanded={expanded} className="flex h-11 w-full items-center text-left">
            {text}
          </button>
        ) : (
          text
        )}
      </th>
      {cols.map((i) => (
        <td key={i} className={`${cell} ${bg}`}>
          {model.future[i] ? '' : <Amount value={line.amounts[i]} signed={signed} />}
        </td>
      ))}
      <td className={`${cell} ${bg}`}>
        <Amount value={line.total} signed={signed} />
      </td>
      <td className={`${cell} ${bg} ${tone === 'section' ? 'rounded-r-field' : ''}`}>
        {line.average === null ? <span className="text-t3">–</span> : <Amount value={line.average} signed={signed} />}
      </td>
    </tr>
  )
}

function Amount({ value, signed }: { value: number; signed?: boolean }) {
  if (value === 0) return <span className="text-t3">–</span>
  const text = Math.abs(value).toLocaleString('ko-KR')
  if (!signed) return <>{value < 0 ? `−${text}` : text}</>
  return <span className={value < 0 ? 'text-fall' : ''}>{value < 0 ? `−${text}` : text}</span>
}

/* ── 한 줄 자세히 (12개월) ─────────────────────────────── */

function DetailSheet({ detail, model, onClose, onOpen }: { detail: Detail; model: YearModel; onClose: () => void; onOpen: (month: number) => void }) {
  const { line } = detail
  const max = Math.max(1, ...line.amounts)
  return (
    <Sheet title={line.label} onClose={onClose}>
      <dl className="num grid grid-cols-2 gap-3 pb-3">
        <div>
          <dt className="text-sub text-t2">합계</dt>
          <dd className="text-heading">{won(line.total)}</dd>
        </div>
        <div>
          <dt className="text-sub text-t2">월평균</dt>
          <dd className="text-heading">{line.average === null ? '–' : won(line.average)}</dd>
        </div>
      </dl>
      <ul className="border-t border-line">
        {line.amounts.map((value, i) => {
          if (model.future[i]) return null
          const content = (
            <>
              <span className="w-9 shrink-0 text-sub text-t2">{i + 1}월</span>
              <span aria-hidden className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-field">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${value > 0 ? Math.max(2, (value / max) * 100) : 0}%` }} />
              </span>
              <span className="num w-28 shrink-0 text-right text-sub">{value === 0 ? '–' : won(value)}</span>
            </>
          )
          return (
            <li key={i} className="border-b border-line">
              {line.categoryId && value > 0 ? (
                <button type="button" onClick={() => onOpen(i)} aria-label={`${i + 1}월 ${won(value)}, 내역 보기`} className="flex min-h-touch w-full items-center gap-3 text-left active:bg-field">
                  {content}
                  <ChevronRight aria-hidden size={16} className="shrink-0 text-t3" />
                </button>
              ) : (
                <div className="flex min-h-touch items-center gap-3 pr-7">{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

/* ── 부품 ─────────────────────────────────────────────── */

function useTagRows(year: number): { line: YearLine; color: TagColor }[] {
  const report = useTagReport(`${year}-01`, `${year}-12`).data
  const tags = useReviewTags().data
  if (!report || !tags) return []
  return tags
    .filter((tag) => report.some((row) => row.review_tag_id === tag.id && row.kind === 'expense'))
    .map((tag) => {
      const amounts = range(0, 12).map(() => 0)
      for (const row of report) if (row.review_tag_id === tag.id && row.kind === 'expense') amounts[Number(row.month.slice(5, 7)) - 1] += row.amount
      return { line: { key: `tag-${tag.id}`, label: tag.name, categoryId: null, amounts, total: amounts.reduce((a, b) => a + b, 0), average: null }, color: tag.color as TagColor }
    })
}

function withAverage(line: YearLine, model: YearModel): YearLine {
  const months = model.averageMonths
  return { ...line, average: months.length > 0 ? Math.round(months.reduce((sum, i) => sum + line.amounts[i], 0) / months.length) : null }
}

function range(start: number, length: number): number[] {
  return Array.from({ length }, (_, i) => start + i)
}
