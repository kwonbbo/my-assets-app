import { assertOk, unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { Tables } from '../types/database.types'

const COLUMNS = 'id,received_at,app,title,body,status,kind,amount,occurred_on,occurred_time,merchant,transaction_id'

export type CardAlert = Pick<
  Tables<'card_alerts'>,
  'id' | 'received_at' | 'app' | 'title' | 'body' | 'status' | 'kind' | 'amount' | 'occurred_on' | 'occurred_time' | 'merchant' | 'transaction_id'
>

export interface AlertKeyInfo {
  createdAt: string
  lastUsedAt: string | null
}

/** 폰의 MacroDroid 가 카드 알림을 보낼 주소. 주소만으로는 아무것도 할 수 없고 키가 있어야 합니다. */
export const ALERT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/card-alert`

/** 읽지 못한 알림은 전부, 나머지는 최근 30건 */
export async function listAlerts(): Promise<{ unread: CardAlert[]; recent: CardAlert[] }> {
  const [unread, recent] = await Promise.all([
    supabase.from('card_alerts').select(COLUMNS).eq('status', 'unread').order('received_at', { ascending: false }).limit(100),
    supabase.from('card_alerts').select(COLUMNS).neq('status', 'unread').order('received_at', { ascending: false }).limit(30),
  ])
  return { unread: unwrap(unread), recent: unwrap(recent) }
}

/** 연결 키를 언제 만들었고 언제 마지막으로 썼는지. 키 자체는 다시 볼 수 없습니다. */
export async function getAlertKeyInfo(): Promise<AlertKeyInfo | null> {
  const row = unwrap(await supabase.rpc('alert_key_info')).at(0)
  return row ? { createdAt: row.created_at, lastUsedAt: row.last_used_at } : null
}

/** 새 연결 키. 이때 한 번만 볼 수 있고, 전에 만든 키는 바로 못 쓰게 됩니다. */
export async function rotateAlertKey(): Promise<string> {
  return unwrap(await supabase.rpc('rotate_alert_key'))
}

export async function dismissAlert(id: string): Promise<void> {
  assertOk(await supabase.from('card_alerts').update({ status: 'dismissed' }).eq('id', id))
}
