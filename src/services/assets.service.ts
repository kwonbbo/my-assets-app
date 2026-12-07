import { unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { Views } from '../types/database.types'

export type Loan = Views<'v_loans'>
export type Property = Views<'v_properties'>

/** 대출·할부와 남은 잔액 (잔액이 큰 순서) */
export async function listLoans(): Promise<Loan[]> {
  return unwrap(await supabase.from('v_loans').select('*').order('balance', { ascending: false }))
}

/** 부동산과 현재 시세 */
export async function listProperties(): Promise<Property[]> {
  return unwrap(await supabase.from('v_properties').select('*').eq('is_active', true).order('name'))
}
