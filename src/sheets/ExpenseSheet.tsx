import { useState } from 'react'
import { todayKst } from '../lib/date'
import { toAppError } from '../lib/errors'
import { newId } from '../lib/id'
import {
  undoTransaction,
  undoUpdate,
  useCategories,
  useDashboard,
  usePaymentMethods,
  useRecentTransactions,
  useSaveTransaction,
  useUpdateTransaction,
} from '../queries'
import type { Transaction } from '../services'
import type { TransactionKind } from '../types/database.types'
import { groupDigits, pressKey, type Key } from '../ui/amount'
import { accountName, dayLabel, daysAgo, nowKst, won } from '../ui/format'
import { AmountForm, Keypad } from '../ui/Keypad'
import { QueryState } from '../ui/QueryState'
import { Sheet, TrialNotice, useCloseOnce } from '../ui/Sheet'
import { showToast } from '../ui/toast-store'
import { sortByUse, suggestTitles, topCombos, usualAccount, usualMethod, type CategoryOption, type MethodOption } from './suggestions'

interface Draft {
  kind: TransactionKind
  amount: string
  categoryId: string | null
  methodId: string | null
  accountId: string | null // 이체일 때 돈이 나간 통장
  title: string
  memo: string
  date: string
}

type View = 'main' | 'category' | 'method' | 'account' | 'title' | 'memo' | 'date'

const VIEW_TITLE: Record<Exclude<View, 'main'>, string> = {
  category: '분류',
  method: '결제수단',
  account: '어느 통장에서 나갔나요?',
  title: '내용',
  memo: '메모',
  date: '날짜',
}

/** 목록에 없으면(지금은 안 쓰는 분류 등) 앞에 붙임 */
function withCurrent<T extends { id: string }>(items: T[], current: T | null | undefined): T[] {
  return current && !items.some((item) => item.id === current.id) ? [current, ...items] : items
}

interface Props {
  onClose: () => void
  /** 있으면 새 입력이 아니라 이 내역을 수정 */
  editing?: Transaction
}

/** 지출 · 수입 입력: 금액 → 자주 쓰는 조합 → 저장 */
export function ExpenseSheet({ onClose, editing }: Props) {
  const { close } = useCloseOnce(onClose)
  const [id] = useState(newId) // 이 입력창의 고유 번호. 저장을 여러 번 눌러도 1건만 저장됨
  const [view, setView] = useState<View>('main')
  const [touched, setTouched] = useState(false)
  const [draft, setDraft] = useState<Draft>(() => ({
    kind: editing?.kind ?? 'expense',
    amount: editing ? String(editing.amount) : '',
    categoryId: editing?.category_id ?? null,
    methodId: editing?.payment_method_id ?? null,
    accountId: editing?.account_id ?? null,
    title: editing?.title ?? '',
    memo: editing?.memo ?? '',
    date: editing?.occurred_on ?? todayKst(),
  }))
  const [retype, setRetype] = useState(Boolean(editing)) // 수정할 때 첫 숫자는 원래 금액을 지우고 새로 입력
  function change(patch: Partial<Draft>) {
    setTouched(true)
    setDraft((before) => ({ ...before, ...patch }))
  }

  const categoriesQuery = useCategories(draft.kind)
  const methodsQuery = usePaymentMethods()
  const recentQuery = useRecentTransactions(draft.kind)
  const accounts = useDashboard().data?.accounts ?? []
  const create = useSaveTransaction()
  const update = useUpdateTransaction()
  const saving = create.isPending || update.isPending
  const saveError = create.error ?? update.error

  const categories = withCurrent<CategoryOption>(categoriesQuery.data ?? [], editing?.category)
  const methods = withCurrent<MethodOption>(methodsQuery.data ?? [], editing?.payment_method)
  const recent = recentQuery.data ?? []
  const category = categories.find((c) => c.id === draft.categoryId)
  const method = methods.find((m) => m.id === draft.methodId)
  const account = accounts.find((a) => a.account_id === draft.accountId)
  const isTransfer = method?.kind === 'transfer'
  const amount = Number(draft.amount)

  /** 분류와 결제수단을 고르면 이체 통장까지 맞춥니다. */
  function pick(categoryId: string | null, methodId: string | null) {
    const picked = methods.find((m) => m.id === methodId)
    change({ categoryId, methodId, accountId: picked?.kind === 'transfer' ? usualAccount(recent, categoryId, methodId) : null })
    setView('main')
  }

  function type(key: Key) {
    const start = retype && key !== 'back' ? '' : draft.amount
    setRetype(false)
    change({ amount: pressKey(start, key, { digits: 9, decimals: 0 }) })
  }

  function switchKind(kind: TransactionKind) {
    if (kind !== draft.kind) change({ kind, categoryId: null, methodId: null, accountId: null })
  }

  const problem = !(amount > 0) ? '금액을 눌러 주세요' : !category ? '분류를 골라 주세요' : null

  async function submit() {
    if (problem || !category || saving) return
    const title = draft.title.trim() || category.name
    try {
      if (editing) {
        await update.mutateAsync({
          id: editing.id,
          patch: {
            occurredOn: draft.date,
            amount,
            categoryId: category.id,
            title,
            paymentMethodId: draft.methodId,
            accountId: draft.accountId,
            memo: draft.memo,
            needsReview: false, // 고쳤으면 확인한 것
          },
        })
        showToast('수정했어요', {
          label: '되돌리기',
          run: async () => {
            await undoUpdate(editing)
            showToast('되돌렸어요')
          },
        })
        return close()
      }
      const saved = await create.mutateAsync({
        id,
        kind: draft.kind,
        occurredOn: draft.date,
        occurredTime: draft.date === todayKst() ? nowKst() : null,
        amount,
        categoryId: category.id,
        title,
        paymentMethodId: draft.methodId,
        accountId: draft.accountId,
        memo: draft.memo,
      })
      showToast(`${title} ${won(saved.amount)} 저장했어요`, {
        label: '되돌리기',
        run: async () => {
          await undoTransaction(saved.id)
          showToast('되돌렸어요')
        },
      })
      close()
    } catch {
      // 오류는 saveError 로 저장 버튼 위에 보여 주고, 입력한 값은 그대로 둡니다.
    }
  }

  if (view !== 'main') {
    return (
      <Sheet title={VIEW_TITLE[view]} onClose={close} onBack={() => setView('main')} keepOpen history={false}>
        <div className="min-h-96 flex-1 overflow-y-auto p-card pt-2">
          {view === 'category' && (
            <Choices
              items={sortByUse(categories, recent, (row) => row.category_id).map((c) => ({ id: c.id, label: c.name }))}
              selected={draft.categoryId}
              onPick={(picked) => pick(picked, draft.methodId ?? usualMethod(recent, picked, methods))}
            />
          )}
          {view === 'method' && (
            <Choices
              items={sortByUse(methods, recent, (row) => row.payment_method_id).map((m) => ({ id: m.id, label: m.name }))}
              selected={draft.methodId}
              onPick={(picked) => pick(draft.categoryId, picked)}
            />
          )}
          {view === 'account' && (
            <Choices
              items={[
                { id: '', label: '선택 안 함' },
                ...accounts.filter((a) => a.kind === 'checking' || a.kind === 'cma').map((a) => ({ id: a.account_id, label: accountName(a) })),
              ]}
              selected={draft.accountId ?? ''}
              onPick={(picked) => {
                change({ accountId: picked || null })
                setView('main')
              }}
            />
          )}
          {view === 'title' && (
            <TitlePicker
              value={draft.title}
              suggestions={suggestTitles(recent, draft.title)}
              onType={(title) => change({ title })}
              onDone={() => setView('main')}
              onPick={({ title, latest }) => {
                // 비활성으로 바뀐 분류·결제수단은 따라가지 않음
                const known = categories.some((c) => c.id === latest.category_id)
                const knownMethod = methods.some((m) => m.id === latest.payment_method_id)
                change({
                  title,
                  ...(known ? { categoryId: latest.category_id } : {}),
                  ...(knownMethod ? { methodId: latest.payment_method_id, accountId: latest.account_id } : {}),
                })
                setView('main')
              }}
            />
          )}
          {view === 'memo' && <MemoEditor value={draft.memo} onType={(memo) => change({ memo })} onDone={() => setView('main')} />}
          {view === 'date' && (
            <DatePicker
              value={draft.date}
              onPick={(date) => {
                change({ date })
                setView('main')
              }}
            />
          )}
        </div>
      </Sheet>
    )
  }

  const loading = [categoriesQuery, methodsQuery].find((query) => !query.data)

  return (
    <Sheet title={editing ? '내역 수정' : <KindSwitch kind={draft.kind} onChange={switchKind} />} onClose={close} keepOpen={touched} history={false}>
      <AmountForm onKey={type} onSubmit={() => void submit()}>
        <div className="min-h-0 flex-1 overflow-y-auto px-card">
          <TrialNotice />
          <p aria-live="polite" className={`num py-2 text-display ${draft.amount ? '' : 'text-t3'}`}>
            {draft.amount ? `${groupDigits(draft.amount)}원` : draft.kind === 'expense' ? '얼마를 썼나요?' : '얼마가 들어왔나요?'}
          </p>
          {loading ? (
            <QueryState query={loading} />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Field label="분류" value={category?.name} onClick={() => setView('category')} />
              <Field label="결제수단" value={method?.name} onClick={() => setView('method')} />
              <Field label="내용" value={draft.title || undefined} placeholder={category?.name ?? '안 적어도 돼요'} onClick={() => setView('title')} />
              <Field label="날짜" value={dayLabel(draft.date)} onClick={() => setView('date')} />
              {editing && (
                <div className="col-span-2 grid">
                  <Field label="메모" value={draft.memo || undefined} placeholder="없음" onClick={() => setView('memo')} />
                </div>
              )}
              {isTransfer && (
                <div className="col-span-2 grid">
                  <Field label="나간 통장" value={account && accountName(account)} placeholder="선택 안 함" onClick={() => setView('account')} />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0 pb-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-card py-2">
            {topCombos(recent, categories, methods).map((combo) => {
              const on = combo.category.id === draft.categoryId && combo.method.id === draft.methodId
              return (
                <button
                  key={`${combo.category.id}|${combo.method.id}`}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(combo.category.id, combo.method.id)}
                  className="min-h-touch shrink-0 rounded-field bg-field px-4 text-sub text-t2 aria-pressed:bg-primary-weak aria-pressed:font-semibold aria-pressed:text-primary-text"
                >
                  {combo.category.name} · {combo.method.name}
                </button>
              )
            })}
          </div>
          <div className="px-card">
            <Keypad onKey={type} />
            {saveError && (
              <p role="alert" className="pb-2 text-sub text-rise">
                {toAppError(saveError).message}
              </p>
            )}
            <button
              type="button"
              data-primary
              onClick={() => void submit()}
              disabled={problem !== null || saving}
              className="mt-1 h-button w-full rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press disabled:bg-field disabled:text-t3"
            >
              {problem ?? (saving ? '저장 중…' : '저장')}
            </button>
          </div>
        </div>
      </AmountForm>
    </Sheet>
  )
}

/* ── 부품 ─────────────────────────────────────────────── */

function KindSwitch({ kind, onChange }: { kind: TransactionKind; onChange: (kind: TransactionKind) => void }) {
  return (
    <span className="flex gap-4">
      {(['expense', 'income'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={kind === option}
          onClick={() => onChange(option)}
          className="min-h-touch text-heading text-t3 aria-pressed:text-t1"
        >
          {option === 'expense' ? '지출' : '수입'}
        </button>
      ))}
    </span>
  )
}

function Field({ label, value, placeholder = '고르기', onClick }: { label: string; value?: string; placeholder?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="min-h-row min-w-0 rounded-field bg-field px-4 py-1.5 text-left">
      <span className="block text-caption text-t3">{label}</span>
      <span className={`block truncate text-sub ${value ? 'font-semibold' : 'text-t3'}`}>{value ?? placeholder}</span>
    </button>
  )
}

function Choices({ items, selected, onPick }: { items: { id: string; label: string }[]; selected: string | null; onPick: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 wide:grid-cols-3">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === selected}
          onClick={() => onPick(item.id)}
          className="min-h-row rounded-field bg-field px-3 aria-pressed:bg-primary-weak aria-pressed:font-semibold aria-pressed:text-primary-text"
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

interface TitlePickerProps {
  value: string
  suggestions: ReturnType<typeof suggestTitles>
  onType: (title: string) => void
  onPick: (suggestion: ReturnType<typeof suggestTitles>[number]) => void
  onDone: () => void
}

function TitlePicker({ value, suggestions, onType, onPick, onDone }: TitlePickerProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onDone()
      }}
    >
      <div className="flex gap-2">
        <input
          autoFocus
          aria-label="내용"
          placeholder="가게 이름이나 내용"
          enterKeyHint="done"
          autoComplete="off"
          maxLength={100}
          value={value}
          onChange={(event) => onType(event.target.value)}
          className="min-h-row min-w-0 flex-1 rounded-field bg-field px-4"
        />
        <button className="shrink-0 rounded-field bg-primary px-5 font-semibold text-on-primary">완료</button>
      </div>
      <ul className="mt-2">
        {suggestions.map((suggestion) => (
          <li key={suggestion.title}>
            <button type="button" onClick={() => onPick(suggestion)} className="min-h-row w-full py-1 text-left">
              <span className="block truncate">{suggestion.title}</span>
              <span className="block truncate text-caption text-t3">
                {[suggestion.latest.category.name, suggestion.latest.payment_method?.name].filter(Boolean).join(' · ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </form>
  )
}

function MemoEditor({ value, onType, onDone }: { value: string; onType: (memo: string) => void; onDone: () => void }) {
  return (
    <>
      <textarea
        autoFocus
        aria-label="메모"
        rows={4}
        maxLength={500}
        value={value}
        onChange={(event) => onType(event.target.value)}
        className="w-full rounded-field bg-field p-4"
      />
      <button type="button" onClick={onDone} className="mt-2 h-button w-full rounded-button bg-primary font-semibold text-on-primary">
        완료
      </button>
    </>
  )
}

function DatePicker({ value, onPick }: { value: string; onPick: (date: string) => void }) {
  const quick = [
    { id: todayKst(), label: '오늘' },
    { id: daysAgo(1), label: '어제' },
    { id: daysAgo(2), label: '그제' },
  ]
  const [typed, setTyped] = useState(value)
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(typed) && typed <= todayKst()
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {quick.map((day) => (
          <button
            key={day.id}
            type="button"
            aria-pressed={day.id === value}
            onClick={() => onPick(day.id)}
            className="min-h-row rounded-field bg-field aria-pressed:bg-primary-weak aria-pressed:font-semibold aria-pressed:text-primary-text"
          >
            {day.label}
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          type="date"
          aria-label="다른 날짜"
          max={todayKst()}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          className="min-h-row min-w-0 flex-1 rounded-field bg-field px-4"
        />
        <button
          type="button"
          disabled={!valid}
          onClick={() => onPick(typed)}
          className="shrink-0 rounded-field bg-primary px-5 font-semibold text-on-primary disabled:bg-field disabled:text-t3"
        >
          완료
        </button>
      </div>
    </>
  )
}
