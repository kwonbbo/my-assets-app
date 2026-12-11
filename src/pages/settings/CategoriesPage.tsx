import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useIsSplit } from '../../layout/navigation'
import { AsideEmpty, Page } from '../../layout/Page'
import { toAppError } from '../../lib/errors'
import { refreshSettings, useCategoryTree, useSettingsAction } from '../../queries'
import {
  addCategoryGroup,
  addSubcategory,
  deleteCategory,
  mergeCategory,
  reorderCategories,
  setDefaultCategory,
  updateCategory,
  type CategoryNode,
} from '../../services'
import type { CategoryKind, CategorySection } from '../../types/database.types'
import { Card } from '../../ui/Card'
import { ActionRow, Confirm, EditToggle, HiddenBadge, MoveButtons, PickList, PrimaryButton, TextField, moved } from '../../ui/Edit'
import { won } from '../../ui/format'
import { QueryState } from '../../ui/QueryState'
import { Segmented } from '../../ui/Segmented'
import { Panel, Sheet } from '../../ui/Sheet'
import { showToast } from '../../ui/toast-store'

const KINDS: { value: CategoryKind; label: string }[] = [
  { value: 'expense', label: '지출' },
  { value: 'income', label: '수입' },
  { value: 'transfer', label: '저축' },
]

const SECTIONS: Record<CategoryKind, { section: CategorySection; title: string }[]> = {
  expense: [
    { section: 'fixed', title: '고정지출' },
    { section: 'variable', title: '비고정지출' },
  ],
  income: [{ section: 'income', title: '수입' }],
  transfer: [{ section: 'saving', title: '저축·상환' }],
}

type Run = (job: () => Promise<unknown>, done?: string) => Promise<boolean>
type SheetState = { type: 'node'; id: string } | { type: 'add-group'; section: CategorySection }

/** 설정 › 분류: 대분류·소분류 이름, 순서, 숨김, 합치기 */
export function CategoriesPage() {
  const [params, setParams] = useSearchParams()
  const kindParam = params.get('kind')
  const kind: CategoryKind = kindParam === 'income' || kindParam === 'transfer' ? kindParam : 'expense'
  const tree = useCategoryTree(kind)
  const action = useSettingsAction()
  const [editing, setEditing] = useState(false)
  const [showHidden, setShowHidden] = useState(false)
  const [sheet, setSheet] = useState<SheetState | null>(null)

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

  const roots = tree.data ?? []
  const all = roots.flatMap((group) => [group, ...group.children])
  const hiddenCount = all.filter((node) => !node.isActive).length
  const open = sheet?.type === 'node' ? all.find((node) => node.id === sheet.id) : undefined
  const split = useIsSplit()
  const editor = open ? (
    <CategorySheet key={open.id} node={open} roots={roots} run={run} busy={action.isPending} onClose={() => setSheet(null)} />
  ) : sheet?.type === 'add-group' ? (
    <AddGroupSheet
      key={sheet.section}
      kind={kind}
      section={sheet.section}
      nextOrder={Math.max(0, ...roots.map((group) => group.sortOrder)) + 1}
      run={run}
      busy={action.isPending}
      onClose={() => setSheet(null)}
    />
  ) : null

  /** 보이는 것끼리 자리를 바꾸고, 숨긴 것은 뒤에 그대로 */
  function move(list: CategoryNode[], index: number, by: -1 | 1) {
    const visible = list.filter((node) => showHidden || node.isActive)
    const rest = list.filter((node) => !visible.includes(node))
    void run(() => reorderCategories([...moved(visible, index, by), ...rest].map((node) => node.id)))
  }

  return (
    <Page
      title="분류"
      back="/more"
      actions={tree.data ? <EditToggle on={editing} onToggle={() => setEditing(!editing)} /> : undefined}
      aside={split ? <Panel>{editor ?? <AsideEmpty text="분류를 누르면 여기서 고칠 수 있어요" />}</Panel> : undefined}
    >
      <div className="mx-auto grid max-w-page grid-cols-1 gap-stack">
        <Segmented label="종류" options={KINDS} value={kind} onChange={(value) => setParams({ kind: value }, { replace: true })} />
        {!tree.data && <QueryState query={tree} />}
        {tree.data &&
          SECTIONS[kind].map(({ section, title }) => {
            const groups = roots.filter((group) => group.section === section)
            const visible = groups.filter((group) => showHidden || group.isActive)
            return (
              <Card
                key={section}
                title={title}
                action={
                  !editing && (
                    <button type="button" onClick={() => setSheet({ type: 'add-group', section })} className="-mr-2 min-h-touch px-2 text-sub font-semibold text-primary-text">
                      대분류 추가
                    </button>
                  )
                }
              >
                {visible.length === 0 && <p className="py-3 text-sub text-t3">분류가 없어요</p>}
                {visible.map((group, index) => (
                  <GroupBlock
                    key={group.id}
                    selected={sheet?.type === 'node' ? sheet.id : null}
                    group={group}
                    editing={editing}
                    showHidden={showHidden}
                    busy={action.isPending}
                    onOpen={(id) => setSheet({ type: 'node', id })}
                    onUp={index > 0 ? () => move(groups, index, -1) : undefined}
                    onDown={index < visible.length - 1 ? () => move(groups, index, 1) : undefined}
                    onMoveChild={(childIndex, by) => move(group.children, childIndex, by)}
                  />
                ))}
              </Card>
            )
          })}
        {tree.data && hiddenCount > 0 && (
          <button type="button" onClick={() => setShowHidden(!showHidden)} className="min-h-touch text-sub text-t2">
            {showHidden ? '숨긴 분류 감추기' : `숨긴 분류 ${hiddenCount}개 보기`}
          </button>
        )}
        {tree.data && !editing && (
          <p className="px-1 text-caption text-t3">이름을 바꾸거나 숨겨도 지난 내역과 합계는 그대로예요. 숨기면 입력 목록에서만 빠져요.</p>
        )}
      </div>
      {!split && editor}
    </Page>
  )
}

function usageText(node: CategoryNode): string {
  const kids = node.children
  const month = node.usage.month + kids.reduce((sum, child) => sum + child.usage.month, 0)
  const parts = kids.length > 0 ? [`소분류 ${kids.length}개`] : [node.usage.tx > 0 ? `거래 ${node.usage.tx}건` : '쓴 적 없음']
  if (month > 0) parts.push(`이번 달 ${won(month)}`)
  if (node.usage.transfers > 0) parts.push(`이체 ${node.usage.transfers}건`)
  if (node.usage.recurring > 0) parts.push(`반복 ${node.usage.recurring}개`)
  if (node.usage.budget > 0) parts.push(`예산 ${won(node.usage.budget)}`)
  return parts.join(' · ')
}

function Line({ label, caption, right, onClick, indent, current }: { label: ReactNode; caption: string; right?: ReactNode; onClick?: () => void; indent?: boolean; current?: boolean }) {
  const body = (
    <span className={`min-w-0 flex-1 ${indent ? 'pl-4' : ''}`}>
      <span className={`flex items-center truncate ${indent ? '' : 'font-semibold'}`}>{label}</span>
      <span className="block truncate text-caption text-t3">{caption}</span>
    </span>
  )
  return (
    <div className="flex min-h-row items-center gap-2 border-t border-line first:border-0">
      {onClick ? (
        <button type="button" onClick={onClick} aria-current={current ? 'true' : undefined} className="-mx-2 flex min-h-row min-w-0 flex-1 items-center rounded-field px-2 text-left active:bg-field aria-[current=true]:bg-primary-weak">
          {body}
        </button>
      ) : (
        body
      )}
      {right}
    </div>
  )
}

function GroupBlock({ group, selected, editing, showHidden, busy, onOpen, onUp, onDown, onMoveChild }: {
  group: CategoryNode
  selected: string | null
  editing: boolean
  showHidden: boolean
  busy: boolean
  onOpen: (id: string) => void
  onUp?: () => void
  onDown?: () => void
  onMoveChild: (index: number, by: -1 | 1) => void
}) {
  const children = group.children.filter((child) => showHidden || child.isActive)
  return (
    <div className="border-t border-line first:border-0">
      <Line
        label={
          <>
            <span className="truncate">{group.name}</span>
            {!group.isActive && <HiddenBadge />}
          </>
        }
        caption={usageText(group)}
        current={selected === group.id}
        onClick={editing ? undefined : () => onOpen(group.id)}
        right={editing && <MoveButtons label={group.name} onUp={onUp} onDown={onDown} busy={busy} />}
      />
      {children.map((child, index) => (
        <Line
          key={child.id}
          indent
          label={
            <>
              <span className="truncate">{child.name}</span>
              {!child.isActive && <HiddenBadge />}
            </>
          }
          caption={usageText(child) + (child.isDefault ? ' · 카드 알림 기본' : '')}
          current={selected === child.id}
          onClick={editing ? undefined : () => onOpen(child.id)}
          right={
            editing ? (
              <MoveButtons
                label={child.name}
                busy={busy}
                onUp={index > 0 ? () => onMoveChild(index, -1) : undefined}
                onDown={index < children.length - 1 ? () => onMoveChild(index, 1) : undefined}
              />
            ) : (
              child.usage.month > 0 && <span className="num shrink-0 text-sub text-t2">{won(child.usage.month)}</span>
            )
          }
        />
      ))}
    </div>
  )
}

type View = 'main' | 'add-sub' | 'move' | 'merge' | 'delete' | { into: string }

function CategorySheet({ node, roots, run, busy, onClose }: { node: CategoryNode; roots: CategoryNode[]; run: Run; busy: boolean; onClose: () => void }) {
  const [view, setView] = useState<View>('main')
  const [name, setName] = useState(node.name)
  const [subName, setSubName] = useState('')
  const parent = roots.find((group) => group.id === node.parentId)
  const isGroup = !node.parentId
  const isLeaf = node.children.length === 0
  const label = (n: CategoryNode) => {
    const p = roots.find((group) => group.id === n.parentId)
    return p ? `${p.name} · ${n.name}` : n.name
  }
  const used = node.usage.tx + node.usage.transfers + node.usage.recurring + node.usage.budget > 0

  async function rename() {
    const before = node.name
    if (await run(() => updateCategory(node.id, { name }))) {
      showToast('이름을 바꿨어요', {
        label: '되돌리기',
        run: async () => {
          await updateCategory(node.id, { name: before })
          refreshSettings()
          setName(before)
          showToast('되돌렸어요')
        },
      })
    }
  }

  async function toggleHidden() {
    const hide = node.isActive
    if (await run(() => updateCategory(node.id, { isActive: !hide }))) {
      showToast(hide ? '숨겼어요. 입력 목록에서 빠져요' : '다시 보이게 했어요', {
        label: '되돌리기',
        run: async () => {
          await updateCategory(node.id, { isActive: hide })
          refreshSettings()
          showToast('되돌렸어요')
        },
      })
    }
  }

  const leaves = roots
    .flatMap((group) => (group.children.length > 0 ? group.children.filter(() => group.isActive) : [group]))
    .filter((n) => n.id !== node.id && n.isActive)
  const moveTargets = roots.filter((group) => group.id !== node.parentId && !group.isDefault && (group.children.length > 0 || group.usage.tx + group.usage.transfers + group.usage.recurring === 0))

  const title =
    view === 'add-sub' ? '소분류 추가'
    : view === 'move' ? '어느 대분류로 옮길까요?'
    : view === 'merge' ? '어느 분류로 합칠까요?'
    : view === 'delete' ? '이 분류를 지울까요?'
    : typeof view === 'object' ? '합칠까요?'
    : label(node)

  return (
    <Sheet title={title} onClose={onClose} onBack={view === 'main' ? undefined : () => setView(typeof view === 'object' ? 'merge' : 'main')}>
      <div className="overflow-y-auto px-card pb-4">
        {view === 'main' && (
          <>
            <p className="pb-3 text-sub text-t2">{usageText(node)}</p>
            <div className="grid gap-2 pb-4">
              <TextField label="이름" value={name} onChange={setName} />
              {name.trim() !== node.name && (
                <PrimaryButton disabled={busy} onClick={() => void rename()}>
                  이름 저장
                </PrimaryButton>
              )}
            </div>
            {isGroup && node.kind === 'expense' && (
              <div className="pb-4">
                <p className="pb-1 text-caption text-t3">구역 · 바꾸면 지난 통계도 새 구역으로 모여요</p>
                <Segmented<CategorySection>
                  label="구역"
                  options={[
                    { value: 'fixed', label: '고정지출' },
                    { value: 'variable', label: '비고정지출' },
                  ]}
                  value={node.section}
                  onChange={(section) => void run(() => updateCategory(node.id, { section }), '구역을 바꿨어요')}
                />
              </div>
            )}
            {node.isDefault && <p className="pb-3 text-sub text-primary-text">카드 알림 기본 분류 · 처음 가는 가게가 여기에 기록돼요</p>}
            {isGroup && !node.isDefault && <ActionRow onClick={() => setView('add-sub')}>소분류 추가</ActionRow>}
            {!isGroup && <ActionRow onClick={() => setView('move')}>다른 대분류로 옮기기</ActionRow>}
            {node.kind === 'expense' && isLeaf && node.isActive && !node.isDefault && (
              <ActionRow disabled={busy} onClick={() => void run(() => setDefaultCategory(node.id), '카드 알림 기본 분류로 정했어요')}>
                카드 알림 기본 분류로 정하기
              </ActionRow>
            )}
            <ActionRow disabled={busy} onClick={() => void toggleHidden()}>
              {node.isActive ? '숨기기' : '다시 보이게 하기'}
            </ActionRow>
            {isLeaf && <ActionRow onClick={() => setView('merge')}>다른 분류로 합치기</ActionRow>}
            {isLeaf && !used && (
              <ActionRow tone="danger" onClick={() => setView('delete')}>
                지우기
              </ActionRow>
            )}
          </>
        )}

        {view === 'add-sub' && (
          <div className="grid gap-3 pt-2">
            <TextField label="소분류 이름" value={subName} onChange={setSubName} autoFocus />
            {isLeaf && node.usage.tx + node.usage.transfers + node.usage.recurring > 0 && (
              <p className="text-sub text-warn">
                새 소분류로 모두 옮겨져요: 거래 {node.usage.tx}건{node.usage.recurring > 0 && `, 반복 기록 ${node.usage.recurring}개`}
              </p>
            )}
            <PrimaryButton
              disabled={busy || !subName.trim()}
              onClick={async () => {
                if (await run(() => addSubcategory(node.id, subName), `‘${subName.trim()}’ 추가했어요`)) {
                  setSubName('')
                  setView('main')
                }
              }}
            >
              추가
            </PrimaryButton>
          </div>
        )}

        {view === 'move' && (
          <PickList
            items={moveTargets.map((group) => ({ id: group.id, label: group.name, caption: usageText(group) }))}
            onPick={async (id) => {
              if (await run(() => updateCategory(node.id, { parentId: id }), '옮겼어요')) setView('main')
            }}
          />
        )}

        {view === 'merge' && (
          <PickList items={leaves.map((n) => ({ id: n.id, label: label(n), caption: usageText(n) }))} onPick={(into) => setView({ into })} />
        )}

        {typeof view === 'object' && (
          <Confirm
            confirmLabel="합치기"
            busy={busy}
            onCancel={() => setView('merge')}
            onConfirm={async () => {
              let count = 0
              if (await run(async () => (count = await mergeCategory(node.id, view.into)))) {
                showToast(`거래 ${count}건을 옮기고 합쳤어요`)
                onClose()
              }
            }}
          >
            <p className="font-semibold text-t1">
              ‘{label(node)}’ → ‘{label(leaves.find((n) => n.id === view.into) ?? node)}’
            </p>
            <p className="pt-2">
              옮겨지는 것: 거래 {node.usage.tx}건{node.usage.recurring > 0 && `, 반복 기록 ${node.usage.recurring}개`}
              {node.usage.budget > 0 && `, 예산 ${won(node.usage.budget)}`}
            </p>
            <p className="pt-2">지금 분류는 지워지고, 되돌릴 수 없어요.</p>
          </Confirm>
        )}

        {view === 'delete' && (
          <Confirm
            danger
            confirmLabel="지우기"
            busy={busy}
            onCancel={() => setView('main')}
            onConfirm={async () => {
              if (await run(() => deleteCategory(node.id), '지웠어요')) onClose()
            }}
          >
            ‘{label(node)}’ 분류를 지울까요? 쓴 적이 없는 분류라 지워도 내역에는 영향이 없어요.
          </Confirm>
        )}
        {parent && !parent.isActive && view === 'main' && <p className="pt-3 text-caption text-t3">대분류가 숨겨져 있어서 입력 목록에 나오지 않아요.</p>}
      </div>
    </Sheet>
  )
}

function AddGroupSheet({ kind, section, nextOrder, run, busy, onClose }: {
  kind: CategoryKind
  section: CategorySection
  nextOrder: number
  run: Run
  busy: boolean
  onClose: () => void
}) {
  const [name, setName] = useState('')
  return (
    <Sheet title="대분류 추가" onClose={onClose}>
      <div className="grid gap-3 px-card pt-2 pb-4">
        <TextField label="대분류 이름" value={name} onChange={setName} autoFocus />
        <p className="text-caption text-t3">소분류가 없으면 대분류에 바로 기록돼요. 나중에 소분류를 만들면 그때 내역을 옮겨 드려요.</p>
        <PrimaryButton
          disabled={busy || !name.trim()}
          onClick={async () => {
            if (await run(() => addCategoryGroup(kind, section, name, nextOrder), `‘${name.trim()}’ 추가했어요`)) onClose()
          }}
        >
          추가
        </PrimaryButton>
      </div>
    </Sheet>
  )
}
