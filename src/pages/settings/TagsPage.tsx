import { useState } from 'react'
import { useIsSplit } from '../../layout/navigation'
import { AsideEmpty, Page } from '../../layout/Page'
import { toAppError } from '../../lib/errors'
import { refreshSettings, useReviewTags, useSettingsAction } from '../../queries'
import { addReviewTag, deleteReviewTag, mergeReviewTag, reorderReviewTags, TAG_COLORS, updateReviewTag, type ReviewTagItem } from '../../services'
import type { TagColor } from '../../types/database.types'
import { Card } from '../../ui/Card'
import { ActionRow, Confirm, EditToggle, HiddenBadge, MoveButtons, PickList, PrimaryButton, TagDot, TAG_COLOR_NAME, TextField, moved } from '../../ui/Edit'
import { won } from '../../ui/format'
import { QueryState } from '../../ui/QueryState'
import { Panel, Sheet } from '../../ui/Sheet'
import { showToast } from '../../ui/toast-store'

type Run = (job: () => Promise<unknown>, done?: string) => Promise<boolean>

/** 설정 › 회고 태그: 지출을 돌아보며 붙이는 이름표 (거래 하나에 하나) */
export function TagsPage() {
  const tags = useReviewTags()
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

  const items = tags.data ?? []
  const visible = items.filter((tag) => showHidden || tag.is_active)
  const hiddenCount = items.length - items.filter((tag) => tag.is_active).length
  const open = items.find((tag) => tag.id === openId)
  const split = useIsSplit()
  const editor = open ? (
    <TagSheet key={open.id} tag={open} items={items} run={run} busy={action.isPending} onClose={() => setOpenId(null)} />
  ) : adding ? (
    <AddSheet run={run} busy={action.isPending} nextOrder={Math.max(0, ...items.map((t) => t.sort_order)) + 1} onClose={() => setAdding(false)} />
  ) : null

  function move(index: number, by: -1 | 1) {
    const order = moved(visible, index, by)
    void run(() => reorderReviewTags([...order, ...items.filter((tag) => !order.includes(tag))].map((tag) => tag.id)))
  }

  return (
    <Page
      title="회고 태그"
      back="/more"
      actions={tags.data ? <EditToggle on={editing} onToggle={() => setEditing(!editing)} /> : undefined}
      aside={split ? <Panel>{editor ?? <AsideEmpty text="태그를 누르면 여기서 고칠 수 있어요" />}</Panel> : undefined}
    >
      <div className="mx-auto grid max-w-page grid-cols-1 gap-stack">
        {!tags.data && <QueryState query={tags} />}
        {tags.data && (
          <Card>
            {visible.length === 0 && <p className="py-3 text-sub text-t3">태그가 없어요</p>}
            {visible.map((tag, index) => (
              <div key={tag.id} className="flex min-h-row items-center gap-2 border-t border-line first:border-0">
                <button
                  type="button"
                  disabled={editing}
                  onClick={() => {
                    setAdding(false)
                    setOpenId(tag.id)
                  }}
                  aria-current={tag.id === openId ? 'true' : undefined}
                  className="-mx-2 flex min-h-row min-w-0 flex-1 items-center gap-3 rounded-field px-2 text-left active:bg-field disabled:active:bg-transparent aria-[current=true]:bg-primary-weak"
                >
                  <TagDot color={tag.color} size={12} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center font-semibold">
                      <span className="truncate">{tag.name}</span>
                      {!tag.is_active && <HiddenBadge />}
                    </span>
                    <span className="block text-caption text-t3">{tag.usage.tx > 0 ? `거래 ${tag.usage.tx}건` : '아직 안 붙였어요'}</span>
                  </span>
                  {!editing && tag.usage.month > 0 && <span className="num text-sub text-t2">{won(tag.usage.month)}</span>}
                </button>
                {editing && (
                  <MoveButtons
                    label={tag.name}
                    busy={action.isPending}
                    onUp={index > 0 ? () => move(index, -1) : undefined}
                    onDown={index < visible.length - 1 ? () => move(index, 1) : undefined}
                  />
                )}
              </div>
            ))}
          </Card>
        )}
        {tags.data && hiddenCount > 0 && (
          <button type="button" onClick={() => setShowHidden(!showHidden)} className="min-h-touch text-sub text-t2">
            {showHidden ? '숨긴 태그 감추기' : `숨긴 태그 ${hiddenCount}개 보기`}
          </button>
        )}
        {tags.data && !editing && (
          <>
            <PrimaryButton
              onClick={() => {
                setOpenId(null)
                setAdding(true)
              }}
            >
              태그 추가
            </PrimaryButton>
            <p className="px-1 text-caption text-t3">거래 상세 화면에서 태그를 붙여요. 금액은 이번 달 합계예요.</p>
          </>
        )}
      </div>
      {!split && editor}
    </Page>
  )
}

function ColorPicker({ value, onChange }: { value: TagColor; onChange: (color: TagColor) => void }) {
  return (
    <div role="radiogroup" aria-label="색" className="flex gap-1">
      {TAG_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={color === value}
          aria-label={TAG_COLOR_NAME[color]}
          onClick={() => onChange(color)}
          className="grid size-touch place-items-center rounded-full aria-checked:bg-field"
        >
          <TagDot color={color} size={color === value ? 22 : 16} />
        </button>
      ))}
    </div>
  )
}

type View = 'main' | 'merge' | 'delete' | { into: string }

function TagSheet({ tag, items, run, busy, onClose }: { tag: ReviewTagItem; items: ReviewTagItem[]; run: Run; busy: boolean; onClose: () => void }) {
  const [view, setView] = useState<View>('main')
  const [name, setName] = useState(tag.name)

  async function rename() {
    const before = tag.name
    if (await run(() => updateReviewTag(tag.id, { name }))) {
      showToast('이름을 바꿨어요', {
        label: '되돌리기',
        run: async () => {
          await updateReviewTag(tag.id, { name: before })
          refreshSettings()
          setName(before)
          showToast('되돌렸어요')
        },
      })
    }
  }

  const title = view === 'merge' ? '어느 태그로 합칠까요?' : view === 'delete' ? '이 태그를 지울까요?' : typeof view === 'object' ? '합칠까요?' : tag.name

  return (
    <Sheet title={title} onClose={onClose} onBack={view === 'main' ? undefined : () => setView(typeof view === 'object' ? 'merge' : 'main')}>
      <div className="overflow-y-auto px-card pb-4">
        {view === 'main' && (
          <>
            <p className="pb-3 text-sub text-t2">
              {tag.usage.tx > 0 ? `거래 ${tag.usage.tx}건` : '아직 안 붙였어요'}
              {tag.usage.month > 0 && ` · 이번 달 ${won(tag.usage.month)}`}
            </p>
            <div className="grid gap-2 pb-3">
              <TextField label="이름" value={name} onChange={setName} />
              {name.trim() !== tag.name && (
                <PrimaryButton disabled={busy} onClick={() => void rename()}>
                  이름 저장
                </PrimaryButton>
              )}
            </div>
            <p className="text-caption text-t3">색</p>
            <div className="pb-3">
              <ColorPicker value={tag.color} onChange={(color) => void run(() => updateReviewTag(tag.id, { color }))} />
            </div>
            <ActionRow disabled={busy} onClick={() => void run(() => updateReviewTag(tag.id, { isActive: !tag.is_active }), tag.is_active ? '숨겼어요. 고르는 목록에서 빠져요' : '다시 보이게 했어요')}>
              {tag.is_active ? '숨기기' : '다시 보이게 하기'}
            </ActionRow>
            <ActionRow onClick={() => setView('merge')}>다른 태그로 합치기</ActionRow>
            {tag.usage.tx === 0 && (
              <ActionRow tone="danger" onClick={() => setView('delete')}>
                지우기
              </ActionRow>
            )}
          </>
        )}
        {view === 'merge' && (
          <PickList
            items={items.filter((t) => t.id !== tag.id && t.is_active).map((t) => ({ id: t.id, label: t.name, caption: `거래 ${t.usage.tx}건` }))}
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
              if (await run(async () => (count = await mergeReviewTag(tag.id, view.into)))) {
                showToast(`거래 ${count}건을 옮기고 합쳤어요`)
                onClose()
              }
            }}
          >
            <p className="font-semibold text-t1">
              ‘{tag.name}’ → ‘{items.find((t) => t.id === view.into)?.name}’
            </p>
            <p className="pt-2">옮겨지는 것: 거래 {tag.usage.tx}건</p>
            <p className="pt-2">지금 태그는 지워지고, 되돌릴 수 없어요.</p>
          </Confirm>
        )}
        {view === 'delete' && (
          <Confirm
            danger
            confirmLabel="지우기"
            busy={busy}
            onCancel={() => setView('main')}
            onConfirm={async () => {
              if (await run(() => deleteReviewTag(tag.id), '지웠어요')) onClose()
            }}
          >
            아직 붙인 거래가 없어서 지워도 영향이 없어요.
          </Confirm>
        )}
      </div>
    </Sheet>
  )
}

function AddSheet({ run, busy, nextOrder, onClose }: { run: Run; busy: boolean; nextOrder: number; onClose: () => void }) {
  const [name, setName] = useState('')
  const [color, setColor] = useState<TagColor>('blue')
  return (
    <Sheet title="태그 추가" onClose={onClose}>
      <div className="grid gap-3 px-card pt-2 pb-4">
        <TextField label="이름" value={name} onChange={setName} autoFocus />
        <ColorPicker value={color} onChange={setColor} />
        <PrimaryButton
          disabled={busy || !name.trim()}
          onClick={async () => {
            if (await run(() => addReviewTag(name, color, nextOrder), `‘${name.trim()}’ 추가했어요`)) onClose()
          }}
        >
          추가
        </PrimaryButton>
      </div>
    </Sheet>
  )
}
