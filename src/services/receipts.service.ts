import { AppError, assertOk, unwrap } from '../lib/errors'
import { supabase } from '../lib/supabase'
import type { Tables } from '../types/database.types'

const BUCKET = 'receipts'
const MAX_BYTES = 10 * 1024 * 1024
const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
}

type ReceiptFields = Pick<Tables<'transactions'>, 'receipt_path' | 'receipt_legacy_url'>

/** 영수증 사진을 올리고 거래에 연결합니다. 저장 위치: {내 id}/{연도}/{거래 id}.jpg */
export async function uploadReceipt(
  transaction: Pick<Tables<'transactions'>, 'id' | 'occurred_on' | 'receipt_path'>,
  file: File,
): Promise<string> {
  const extension = EXTENSIONS[file.type]
  if (!extension) throw new AppError('invalid', 'JPG, PNG, WEBP, HEIC 사진만 올릴 수 있어요.')
  if (file.size > MAX_BYTES) throw new AppError('invalid', '사진은 10MB까지 올릴 수 있어요.')

  const { data } = await supabase.auth.getSession()
  const userId = data.session?.user.id
  if (!userId) throw new AppError('auth', '로그인이 만료됐어요. 다시 로그인해 주세요.')

  const path = `${userId}/${transaction.occurred_on.slice(0, 4)}/${transaction.id}.${extension}`
  assertOk(await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: true }))
  assertOk(await supabase.from('transactions').update({ receipt_path: path }).eq('id', transaction.id))
  // 확장자가 바뀌어 남은 예전 사진 정리 (실패해도 무시)
  if (transaction.receipt_path && transaction.receipt_path !== path) {
    await supabase.storage.from(BUCKET).remove([transaction.receipt_path])
  }
  return path
}

/** 영수증을 볼 수 있는 주소. 새 사진은 10분짜리 주소, 이관한 영수증은 구글 드라이브 링크 */
export async function getReceiptUrl(transaction: ReceiptFields): Promise<string | null> {
  if (!transaction.receipt_path) return transaction.receipt_legacy_url
  return unwrap(await supabase.storage.from(BUCKET).createSignedUrl(transaction.receipt_path, 600)).signedUrl
}
