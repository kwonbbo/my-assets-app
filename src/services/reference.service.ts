import { unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { CategoryKind, Tables } from '../types/database.types'

export type Category = Tables<'categories'>
export type PaymentMethod = Tables<'payment_methods'>

/** 분류 목록 (입력 화면의 선택지) */
export async function listCategories(kind: CategoryKind): Promise<Category[]> {
  return unwrap(
    await supabase.from('categories').select('*').eq('kind', kind).eq('is_active', true).order('sort_order').order('name'),
  )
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
