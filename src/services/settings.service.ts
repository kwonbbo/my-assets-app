import { AppError, assertOk, unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { CategoryKind, CategorySection, PaymentMethodKind, TablesUpdate, TagColor, Tables } from '../types/database.types'

/*
 * 설정: 분류 · 결제수단 · 회고 태그 편집.
 * 거래는 이름이 아니라 ID 로 연결돼 있어서, 이름을 바꾸거나 숨겨도 지난 내역과 합계는 그대로입니다.
 * 지킬 규칙(숨김 막기, 소분류에만 거래 등)은 DB 가 검사하고 안내 문구를 보냅니다.
 */

const NAME_MAX = 20

function cleanName(name: string): string {
  const value = name.trim()
  if (!value) throw new AppError('invalid', '이름을 적어 주세요.')
  if (value.length > NAME_MAX) throw new AppError('invalid', `이름은 ${NAME_MAX}자까지 적을 수 있어요.`)
  return value
}

/* ── 분류 ─────────────────────────────────────────────── */

export interface CategoryUsage {
  tx: number
  month: number // 이번 달 금액
  transfers: number
  recurring: number // 켜져 있는 반복 기록
  budget: number // 걸린 예산 금액
}

export interface CategoryNode {
  id: string
  kind: CategoryKind
  section: CategorySection
  name: string
  parentId: string | null
  isActive: boolean
  isDefault: boolean
  sortOrder: number
  usage: CategoryUsage
  children: CategoryNode[]
}

const NO_USAGE: CategoryUsage = { tx: 0, month: 0, transfers: 0, recurring: 0, budget: 0 }

/** 대분류 → 소분류 나무. 숨긴 것도 포함 (설정 화면용) */
export async function listCategoryTree(kind: CategoryKind): Promise<CategoryNode[]> {
  const [rows, usage] = await Promise.all([
    supabase
      .from('categories')
      .select('id,kind,section,name,parent_id,is_active,is_default,sort_order')
      .eq('kind', kind)
      .order('sort_order')
      .order('name'),
    supabase.from('v_category_usage').select('*'),
  ])
  const counts = new Map(
    unwrap(usage).map((u) => [
      u.category_id,
      { tx: u.tx_count, month: u.month_amount, transfers: u.transfer_count, recurring: u.recurring_count, budget: u.budget_amount },
    ]),
  )
  const nodes: CategoryNode[] = unwrap(rows).map((row) => ({
    id: row.id,
    kind: row.kind,
    section: row.section,
    name: row.name,
    parentId: row.parent_id,
    isActive: row.is_active,
    isDefault: row.is_default,
    sortOrder: row.sort_order,
    usage: counts.get(row.id) ?? NO_USAGE,
    children: [],
  }))
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const roots: CategoryNode[] = []
  for (const node of nodes) {
    const parent = node.parentId ? byId.get(node.parentId) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}

/** 대분류 추가 (맨 뒤에) */
export async function addCategoryGroup(kind: CategoryKind, section: CategorySection, name: string, sortOrder: number): Promise<void> {
  assertOk(await supabase.from('categories').insert({ kind, section, name: cleanName(name), sort_order: sortOrder }))
}

/** 소분류 추가. 대분류에 이미 내역이 있으면 새 소분류로 모두 옮겨집니다. */
export async function addSubcategory(parentId: string, name: string): Promise<string> {
  return unwrap(await supabase.rpc('add_subcategory', { p_parent: parentId, p_name: cleanName(name) }))
}

export interface CategoryPatch {
  name?: string
  isActive?: boolean
  section?: CategorySection
  parentId?: string
}

export async function updateCategory(id: string, patch: CategoryPatch): Promise<void> {
  const row: TablesUpdate<'categories'> = {}
  if (patch.name !== undefined) row.name = cleanName(patch.name)
  if (patch.isActive !== undefined) row.is_active = patch.isActive
  if (patch.section !== undefined) row.section = patch.section
  if (patch.parentId !== undefined) row.parent_id = patch.parentId
  assertOk(await supabase.from('categories').update(row).eq('id', id))
}

/** from 의 거래·반복·예산을 into 로 옮기고 from 을 지웁니다. 옮긴 거래 수를 돌려줍니다. */
export async function mergeCategory(fromId: string, intoId: string): Promise<number> {
  return unwrap(await supabase.rpc('merge_category', { p_from: fromId, p_into: intoId }))
}

export async function reorderCategories(ids: string[]): Promise<void> {
  assertOk(await supabase.rpc('reorder_categories', { p_ids: ids }))
}

/** 카드 알림이 처음 가는 가게를 넣는 분류 */
export async function setDefaultCategory(id: string): Promise<void> {
  assertOk(await supabase.rpc('set_default_category', { p_id: id }))
}

/** 쓴 적 없는 분류만 지워집니다. */
export async function deleteCategory(id: string): Promise<void> {
  assertOk(await supabase.from('categories').delete().eq('id', id))
}

/* ── 결제수단 ─────────────────────────────────────────── */

export interface PaymentMethodItem extends Tables<'payment_methods'> {
  usage: { tx: number; recurring: number; budget: number; lastAlertAt: string | null }
}

/** 숨긴 것까지 모두, 설정한 순서대로 */
export async function listPaymentMethodsAll(): Promise<PaymentMethodItem[]> {
  const [rows, usage] = await Promise.all([
    supabase.from('payment_methods').select('*').order('sort_order').order('name'),
    supabase.from('v_payment_method_usage').select('*'),
  ])
  const counts = new Map(
    unwrap(usage).map((u) => [
      u.payment_method_id,
      { tx: u.tx_count, recurring: u.recurring_count, budget: u.budget_amount, lastAlertAt: u.last_alert_at },
    ]),
  )
  return unwrap(rows).map((row) => ({ ...row, usage: counts.get(row.id) ?? { tx: 0, recurring: 0, budget: 0, lastAlertAt: null } }))
}

function cleanLast4(value: string | null | undefined): string | null {
  const digits = (value ?? '').trim()
  if (!digits) return null
  if (!/^\d{4}$/.test(digits)) throw new AppError('invalid', '끝자리는 숫자 4개로 적어 주세요.')
  return digits
}

export interface PaymentMethodInput {
  name: string
  kind: PaymentMethodKind
  issuer?: string | null
  last4?: string | null
}

export async function addPaymentMethod(input: PaymentMethodInput, sortOrder: number): Promise<void> {
  assertOk(
    await supabase.from('payment_methods').insert({
      name: cleanName(input.name),
      kind: input.kind,
      issuer: input.issuer?.trim() || null,
      last4: cleanLast4(input.last4),
      sort_order: sortOrder,
    }),
  )
}

export interface PaymentMethodPatch {
  name?: string
  isActive?: boolean
  issuer?: string | null
  last4?: string | null
  alertAliases?: string[]
  accountId?: string | null
  billingDay?: number | null
}

export async function updatePaymentMethod(id: string, patch: PaymentMethodPatch): Promise<void> {
  const row: TablesUpdate<'payment_methods'> = {}
  if (patch.name !== undefined) row.name = cleanName(patch.name)
  if (patch.isActive !== undefined) row.is_active = patch.isActive
  if (patch.issuer !== undefined) row.issuer = patch.issuer?.trim() || null
  if (patch.last4 !== undefined) row.last4 = cleanLast4(patch.last4)
  if (patch.alertAliases !== undefined) row.alert_aliases = patch.alertAliases.map((a) => a.trim()).filter(Boolean)
  if (patch.accountId !== undefined) row.account_id = patch.accountId
  if (patch.billingDay !== undefined) {
    if (patch.billingDay !== null && !(Number.isInteger(patch.billingDay) && patch.billingDay >= 1 && patch.billingDay <= 31)) {
      throw new AppError('invalid', '결제일은 1~31 사이로 적어 주세요.')
    }
    row.billing_day = patch.billingDay
  }
  assertOk(await supabase.from('payment_methods').update(row).eq('id', id))
}

export async function mergePaymentMethod(fromId: string, intoId: string): Promise<number> {
  return unwrap(await supabase.rpc('merge_payment_method', { p_from: fromId, p_into: intoId }))
}

export async function reorderPaymentMethods(ids: string[]): Promise<void> {
  assertOk(await supabase.rpc('reorder_payment_methods', { p_ids: ids }))
}

export async function deletePaymentMethod(id: string): Promise<void> {
  assertOk(await supabase.from('payment_methods').delete().eq('id', id))
}

/* ── 회고 태그 ─────────────────────────────────────────── */

export const TAG_COLORS: TagColor[] = ['gray', 'blue', 'green', 'orange', 'red', 'purple']

export interface ReviewTagItem extends Tables<'review_tags'> {
  usage: { tx: number; month: number }
}

/** 숨긴 것까지 모두, 정한 순서대로 */
export async function listReviewTags(): Promise<ReviewTagItem[]> {
  const [rows, usage] = await Promise.all([
    supabase.from('review_tags').select('*').order('sort_order').order('name'),
    supabase.from('v_review_tag_usage').select('*'),
  ])
  const counts = new Map(unwrap(usage).map((u) => [u.review_tag_id, { tx: u.tx_count, month: u.month_amount }]))
  return unwrap(rows).map((row) => ({ ...row, usage: counts.get(row.id) ?? { tx: 0, month: 0 } }))
}

export async function addReviewTag(name: string, color: TagColor, sortOrder: number): Promise<void> {
  assertOk(await supabase.from('review_tags').insert({ name: cleanName(name), color, sort_order: sortOrder }))
}

export async function updateReviewTag(id: string, patch: { name?: string; color?: TagColor; isActive?: boolean }): Promise<void> {
  const row: TablesUpdate<'review_tags'> = {}
  if (patch.name !== undefined) row.name = cleanName(patch.name)
  if (patch.color !== undefined) row.color = patch.color
  if (patch.isActive !== undefined) row.is_active = patch.isActive
  assertOk(await supabase.from('review_tags').update(row).eq('id', id))
}

export async function mergeReviewTag(fromId: string, intoId: string): Promise<number> {
  return unwrap(await supabase.rpc('merge_review_tag', { p_from: fromId, p_into: intoId }))
}

export async function reorderReviewTags(ids: string[]): Promise<void> {
  assertOk(await supabase.rpc('reorder_review_tags', { p_ids: ids }))
}

export async function deleteReviewTag(id: string): Promise<void> {
  assertOk(await supabase.from('review_tags').delete().eq('id', id))
}
