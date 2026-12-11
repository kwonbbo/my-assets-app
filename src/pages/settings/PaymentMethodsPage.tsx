import { useState } from 'react'
import { useIsSplit } from '../../layout/navigation'
import { AsideEmpty, Page } from '../../layout/Page'
import { toAppError } from '../../lib/errors'
import { refreshSettings, useAccounts, usePaymentMethodsAll, useSettingsAction } from '../../queries'
import {
  addPaymentMethod,
  deletePaymentMethod,
  mergePaymentMethod,
  reorderPaymentMethods,
  updatePaymentMethod,
  type PaymentMethodItem,
} from '../../services'
import type { PaymentMethodKind } from '../../types/database.types'
import { Card } from '../../ui/Card'
import { Chip, Chips } from '../../ui/Chips'
import { ActionRow, Confirm, EditToggle, HiddenBadge, MoveButtons, PickList, PrimaryButton, TextField, moved } from '../../ui/Edit'
import { accountName, timeLabel, won } from '../../ui/format'
import { QueryState } from '../../ui/QueryState'
import { Panel, Sheet } from '../../ui/Sheet'
import { showToast } from '../../ui/toast-store'

type Run = (job: () => Promise<unknown>, done?: string) => Promise<boolean>

const GROUPS: { title: string; kinds: PaymentMethodKind[] }[] = [
  { title: '카드', kinds: ['credit', 'debit', 'prepaid'] },
  { title: '계좌·간편결제', kinds: ['transfer', 'pay'] },
  { title: '현금', kinds: ['cash'] },
]

const KIND_LABEL: Record<PaymentMethodKind, string> = {
  credit: '신용카드',
  debit: '체크카드',
  prepaid: '선불·지역화폐',
  transfer: '계좌이체',
  pay: '간편결제',
  cash: '현금',
}

const isCard = (kind: PaymentMethodKind) => kind === 'credit' || kind === 'debit' || kind === 'prepaid'

/** 설정 › 결제수단: 이름·순서·숨김·카드 알림 연결 정보 */
export function PaymentMethodsPage() {
  const list = usePaymentMethodsAll()
  const action = useSettingsAction()
  const [editing, setEditing] = useState(false)
  const [showHidden, setShowHidden] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const run: Run = async (job, done) => {
    try {
      await action.mutateAsync(job)
      if (done) showToast(done)
      return true
    } catch (error) {
      showToast(toAppError(error).message)
      return false
    }
  }

  const items = list.data ?? []
  const visible = items.filter((item) => showHidden || item.is_active)
  const hiddenCount = items.filter((item) => !item.is_active).length
  const open = items.find((item) => item.id === openId)
  const split = useIsSplit()
  const editor = open ? (
    <MethodSheet key={open.id} item={open} items={items} run={run} busy={action.isPending} onClose={() => setOpenId(null)} />
  ) : adding ? (
    <AddSheet run={run} busy={action.isPending} nextOrder={Math.max(0, ...items.map((i) => i.sort_order)) + 1} onClose={() => setAdding(false)} />
  ) : null

  /** 묶음 안에서 자리 바꾸기. 전체 순서는 카드 → 계좌 → 현금, 숨긴 것은 뒤로 */
  function move(title: string, index: number, by: -1 | 1) {
    const reordered = GROUPS.flatMap((group) => {
      const members = visible.filter((item) => group.kinds.includes(item.kind))
      return group.title === title ? moved(members, index, by) : members
    })
    const rest = items.filter((item) => !reordered.includes(item))
    void run(() => reorderPaymentMethods([...reordered, ...rest].map((item) => item.id)))
  }

  return (
    <Page
      title="결제수단"
      back="/more"
      actions={list.data ? <EditToggle on={editing} onToggle={() => setEditing(!editing)} /> : undefined}
      aside={split ? <Panel>{editor ?? <AsideEmpty text="결제수단을 누르면 여기서 고칠 수 있어요" />}</Panel> : undefined}
    >
      <div className="mx-auto grid max-w-page grid-cols-1 gap-stack">
        {!list.data && <QueryState query={list} />}
        {list.data &&
          GROUPS.map(({ title, kinds }) => {
            const members = visible.filter((item) => kinds.includes(item.kind))
            if (members.length === 0) return null
            return (
              <Card key={title} title={title}>
                {members.map((item, index) => (
                  <div key={item.id} className="flex min-h-row items-center gap-2 border-t border-line first:border-0">
                    <button
                      type="button"
                      disabled={editing}
                      onClick={() => {
                        setAdding(false)
                        setOpenId(item.id)
                      }}
                      aria-current={item.id === openId ? 'true' : undefined}
                      className="-mx-2 flex min-h-row min-w-0 flex-1 flex-col justify-center rounded-field px-2 text-left active:bg-field disabled:active:bg-transparent aria-[current=true]:bg-primary-weak"
                    >
                      <span className="flex items-center font-semibold">
                        <span className="truncate">{item.name}</span>
                        {!item.is_active && <HiddenBadge />}
                      </span>
                      <span className="truncate text-caption text-t3">{caption(item)}</span>
                    </button>
                    {editing && (
                      <MoveButtons
                        label={item.name}
                        busy={action.isPending}
                        onUp={index > 0 ? () => move(title, index, -1) : undefined}
                        onDown={index < members.length - 1 ? () => move(title, index, 1) : undefined}
                      />
                    )}
                  </div>
                ))}
              </Card>
            )
          })}
        {list.data && hiddenCount > 0 && (
          <button type="button" onClick={() => setShowHidden(!showHidden)} className="min-h-touch text-sub text-t2">
            {showHidden ? '숨긴 결제수단 감추기' : `숨긴 결제수단 ${hiddenCount}개 보기`}
          </button>
        )}
        {list.data && !editing && <PrimaryButton
            onClick={() => {
              setOpenId(null)
              setAdding(true)
            }}
          >
            결제수단 추가
          </PrimaryButton>}
      </div>
      {!split && editor}
    </Page>
  )
}

function caption(item: PaymentMethodItem): string {
  const parts = [item.issuer && item.last4 ? `${item.issuer} ${item.last4}` : item.issuer ?? KIND_LABEL[item.kind]]
  if (item.usage.lastAlertAt) parts.push(`마지막 알림 ${timeLabel(item.usage.lastAlertAt)}`)
  else parts.push(item.usage.tx > 0 ? `거래 ${item.usage.tx}건` : '쓴 적 없음')
  return parts.join(' · ')
}

function usageText(item: PaymentMethodItem): string {
  const parts = [item.usage.tx > 0 ? `거래 ${item.usage.tx}건` : '쓴 적 없음']
  if (item.usage.recurring > 0) parts.push(`반복 ${item.usage.recurring}개`)
  if (item.usage.budget > 0) parts.push(`예산 ${won(item.usage.budget)}`)
  return parts.join(' · ')
}

type View = 'main' | 'alert' | 'account' | 'merge' | 'delete' | { into: string }

function MethodSheet({ item, items, run, busy, onClose }: { item: PaymentMethodItem; items: PaymentMethodItem[]; run: Run; busy: boolean; onClose: () => void }) {
  const accounts = useAccounts().data ?? []
  const [view, setView] = useState<View>('main')
  const [name, setName] = useState(item.name)
  const [billingDay, setBillingDay] = useState(item.billing_day?.toString() ?? '')
  const [issuer, setIssuer] = useState(item.issuer ?? '')
  const [last4, setLast4] = useState(item.last4 ?? '')
  const [aliases, setAliases] = useState(item.alert_aliases)
  const [alias, setAlias] = useState('')
  const card = isCard(item.kind)
  const used = item.usage.tx + item.usage.recurring + item.usage.budget > 0
  const account = accounts.find((a) => a.account_id === item.account_id)
  const alertChanged = issuer.trim() !== (item.issuer ?? '') || last4.trim() !== (item.last4 ?? '') || aliases.join('|') !== item.alert_aliases.join('|')

  async function rename() {
    const before = item.name
    if (await run(() => updatePaymentMethod(item.id, { name }))) {
      showToast('이름을 바꿨어요', {
        label: '되돌리기',
        run: async () => {
          await updatePaymentMethod(item.id, { name: before })
          refreshSettings()
          setName(before)
          showToast('되돌렸어요')
        },
      })
    }
  }

  async function toggleHidden() {
    const hide = item.is_active
    if (await run(() => updatePaymentMethod(item.id, { isActive: !hide }))) {
      showToast(hide ? '숨겼어요. 입력 목록에서 빠져요' : '다시 보이게 했어요', {
        label: '되돌리기',
        run: async () => {
          await updatePaymentMethod(item.id, { isActive: hide })
          refreshSettings()
          showToast('되돌렸어요')
        },
      })
    }
  }

  const title =
    view === 'alert' ? '카드 알림 연결'
    : view === 'account' ? '연결 통장'
    : view === 'merge' ? '어느 결제수단으로 합칠까요?'
    : view === 'delete' ? '이 결제수단을 지울까요?'
    : typeof view === 'object' ? '합칠까요?'
    : item.name

  return (
    <Sheet title={title} onClose={onClose} onBack={view === 'main' ? undefined : () => setView(typeof view === 'object' ? 'merge' : 'main')}>
      <div className="overflow-y-auto px-card pb-4">
        {view === 'main' && (
          <>
            <p className="pb-3 text-sub text-t2">
              {KIND_LABEL[item.kind]} · {usageText(item)}
            </p>
            <div className="grid gap-2 pb-4">
              <TextField label="이름" value={name} onChange={setName} />
              {name.trim() !== item.name && (
                <PrimaryButton disabled={busy} onClick={() => void rename()}>
                  이름 저장
                </PrimaryButton>
              )}
            </div>
            {card && (
              <ActionRow onClick={() => setView('alert')}>
                <span className="flex-1">카드 알림 연결</span>
                <span className="text-sub font-normal text-t2">
                  {[item.issuer, item.last4, ...item.alert_aliases].filter(Boolean).join(' · ') || '없음'}
                </span>
              </ActionRow>
            )}
            <ActionRow onClick={() => setView('account')}>
              <span className="flex-1">연결 통장</span>
              <span className="text-sub font-normal text-t2">{account ? accountName(account) : '없음'}</span>
            </ActionRow>
            {item.kind === 'credit' && (
              <div className="grid grid-cols-[1fr_auto] items-end gap-2 border-t border-line py-3">
                <TextField label="결제일 (1~31)" value={billingDay} onChange={setBillingDay} inputMode="numeric" maxLength={2} />
                <button
                  type="button"
                  disabled={busy || billingDay === (item.billing_day?.toString() ?? '')}
                  onClick={() => void run(() => updatePaymentMethod(item.id, { billingDay: billingDay.trim() ? Number(billingDay) : null }), '결제일을 바꿨어요')}
                  className="min-h-touch rounded-field bg-primary-weak px-4 font-semibold text-primary-text disabled:opacity-40"
                >
                  저장
                </button>
              </div>
            )}
            <ActionRow disabled={busy} onClick={() => void toggleHidden()}>
              {item.is_active ? '숨기기' : '다시 보이게 하기'}
            </ActionRow>
            <ActionRow onClick={() => setView('merge')}>다른 결제수단으로 합치기</ActionRow>
            {!used && (
              <ActionRow tone="danger" onClick={() => setView('delete')}>
                지우기
              </ActionRow>
            )}
          </>
        )}

        {view === 'alert' && (
          <div className="grid gap-3 pt-2">
            <p className="text-sub text-t2">카드 알림은 카드사와 끝자리(또는 알림 이름)로 이 카드를 찾아요. 이름은 바꿔도 상관없어요.</p>
            <TextField label="카드사 (예: 삼성카드)" value={issuer} onChange={setIssuer} />
            <TextField label="끝자리 4개" value={last4} onChange={setLast4} inputMode="numeric" maxLength={4} />
            <div>
              <p className="text-caption text-t3">알림 이름 · 알림에 끝자리 대신 나오는 이름이나 재발급 전 끝자리</p>
              <div className="flex flex-wrap gap-2 py-2">
                {aliases.map((a) => (
                  <button key={a} type="button" onClick={() => setAliases(aliases.filter((x) => x !== a))} aria-label={`${a} 빼기`} className="min-h-10 rounded-field bg-field px-3 text-sub">
                    {a} ✕
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                <TextField label="알림 이름 추가" value={alias} onChange={setAlias} maxLength={30} />
                <button
                  type="button"
                  disabled={!alias.trim() || aliases.includes(alias.trim())}
                  onClick={() => {
                    setAliases([...aliases, alias.trim()])
                    setAlias('')
                  }}
                  className="min-h-touch rounded-field bg-primary-weak px-4 font-semibold text-primary-text disabled:opacity-40"
                >
                  추가
                </button>
              </div>
            </div>
            {alertChanged && <p className="text-sub text-warn">저장하면 앞으로 오는 카드 알림이 이 정보로 매칭돼요. 이미 기록된 내역은 그대로예요.</p>}
            <PrimaryButton
              disabled={busy || !alertChanged}
              onClick={async () => {
                if (await run(() => updatePaymentMethod(item.id, { issuer, last4, alertAliases: aliases }), '카드 알림 연결을 바꿨어요')) setView('main')
              }}
            >
              저장
            </PrimaryButton>
          </div>
        )}

        {view === 'account' && (
          <PickList
            items={[{ id: '', label: '없음' }, ...accounts.map((a) => ({ id: a.account_id, label: accountName(a), caption: a.institution }))]}
            onPick={async (id) => {
              if (await run(() => updatePaymentMethod(item.id, { accountId: id || null }), '연결 통장을 바꿨어요')) setView('main')
            }}
          />
        )}

        {view === 'merge' && (
          <PickList
            items={items.filter((i) => i.id !== item.id && i.is_active).map((i) => ({ id: i.id, label: i.name, caption: caption(i) }))}
            onPick={(into) => setView({ into })}
          />
        )}

        {typeof view === 'object' && (
          <Confirm
            confirmLabel="합치기"
            busy={busy}
            onCancel={() => setView('merge')}
            onConfirm={async () => {
              let count = 0
              if (await run(async () => (count = await mergePaymentMethod(item.id, view.into)))) {
                showToast(`거래 ${count}건을 옮기고 합쳤어요`)
                onClose()
              }
            }}
          >
            <p className="font-semibold text-t1">
              ‘{item.name}’ → ‘{items.find((i) => i.id === view.into)?.name}’
            </p>
            <p className="pt-2">옮겨지는 것: {usageText(item)}</p>
            {card && <p className="pt-2">같은 카드사면 이 카드의 끝자리가 알림 이름으로 이어져서, 앞으로 오는 알림도 합친 쪽에 기록돼요.</p>}
            <p className="pt-2">지금 결제수단은 지워지고, 되돌릴 수 없어요.</p>
          </Confirm>
        )}

        {view === 'delete' && (
          <Confirm
            danger
            confirmLabel="지우기"
            busy={busy}
            onCancel={() => setView('main')}
            onConfirm={async () => {
              if (await run(() => deletePaymentMethod(item.id), '지웠어요')) onClose()
            }}
          >
            쓴 적이 없는 결제수단이라 지워도 내역에는 영향이 없어요.
          </Confirm>
        )}
      </div>
    </Sheet>
  )
}

function AddSheet({ run, busy, nextOrder, onClose }: { run: Run; busy: boolean; nextOrder: number; onClose: () => void }) {
  const [name, setName] = useState('')
  const [kind, setKind] = useState<PaymentMethodKind>('debit')
  const [issuer, setIssuer] = useState('')
  const [last4, setLast4] = useState('')
  return (
    <Sheet title="결제수단 추가" onClose={onClose} keepOpen={Boolean(name)}>
      <div className="grid gap-3 overflow-y-auto px-card pt-2 pb-4">
        <TextField label="이름" value={name} onChange={setName} autoFocus />
        <Chips label="종류">
          {(Object.keys(KIND_LABEL) as PaymentMethodKind[]).map((k) => (
            <Chip key={k} on={k === kind} onClick={() => setKind(k)}>
              {KIND_LABEL[k]}
            </Chip>
          ))}
        </Chips>
        {isCard(kind) && (
          <>
            <TextField label="카드사 (예: 신한카드)" value={issuer} onChange={setIssuer} />
            <TextField label="끝자리 4개 · 카드 알림을 받으려면 적어 주세요" value={last4} onChange={setLast4} inputMode="numeric" maxLength={4} />
          </>
        )}
        <PrimaryButton
          disabled={busy || !name.trim()}
          onClick={async () => {
            const card = isCard(kind)
            if (await run(() => addPaymentMethod({ name, kind, issuer: card ? issuer : null, last4: card ? last4 : null }, nextOrder), `‘${name.trim()}’ 추가했어요`)) onClose()
          }}
        >
          추가
        </PrimaryButton>
      </div>
    </Sheet>
  )
}
