import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('.env.local 에 VITE_SUPABASE_URL 과 VITE_SUPABASE_PUBLISHABLE_KEY 를 넣고 개발 서버를 다시 켜 주세요.')
}
if (key.startsWith('sb_secret_')) {
  throw new Error('비밀 키(sb_secret_)는 브라우저에서 쓸 수 없습니다. publishable 키로 바꿔 주세요.')
}

/** 앱 전체에서 이 클라이언트 하나만 씁니다. */
export const supabase = createClient<Database>(url, key)
