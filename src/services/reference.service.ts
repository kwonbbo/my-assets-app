import { unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { CategoryKind, Tables, Views } from '../types/database.types'

export type Category = Tables<'categories'>
/** 입력할 때 고르는 분류: 소분류만, 이름은 '식비 · 배달' */
export type CategoryChoice = Pick<Views<'v_categories'>, 'id' | 'kind' | 'section' | 'group_name' | 'label'> & { name: string }
export type PaymentMethod = Tables<'payment_methods'>

/** 분류 목록 (입력 화면의 선택지). 거래는 소분류에만 붙으므로 대분류는 빼고, 숨긴 것도 뺍니다. */
export async function listCategories(kind: CategoryKind): Promise<CategoryChoice[]> {
  const rows = unwrap(
    await supabase
      .from('v_categories')
      .select('id,kind,section,group_name,label')
      .eq('kind', kind)
      .eq('is_leaf', true)
      .eq('is_usable', true)
      .order('section_order')
      .order('group_order')
      .order('item_order')
      .order('name'),
  )
  return rows.map((row) => ({ ...row, name: row.label }))
}

/** 결제수단 목록. 주로 쓰는 카드가 먼저 나옵니다. */
export async function listPaymentMethods(): Promise<PaymentMethod[]> {
  return unwrap(
    await supabase
      .from('payment_methods')
      .select('*')
      .eq('is_active', true)
      .order('is_primary', { ascending: false })
      .order('name'),
  )
}
