import { assertOk } from '../lib/errors'
import { supabase } from '../lib/supabase'

// 신규 가입은 Supabase 에서 꺼 두었으므로 가입 함수는 없습니다.

export async function signIn(email: string, password: string): Promise<void> {
  assertOk(await supabase.auth.signInWithPassword({ email: email.trim(), password }))
}

/** 이 기기에서만 로그아웃 */
export async function signOut(): Promise<void> {
  assertOk(await supabase.auth.signOut({ scope: 'local' }))
}

/** 비밀번호 재설정 메일. 링크를 누르면 앱이 열리고 useAuth().isRecovering 이 true 가 됩니다. */
export async function sendPasswordReset(email: string): Promise<void> {
  assertOk(await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin }))
}

export async function updatePassword(password: string): Promise<void> {
  assertOk(await supabase.auth.updateUser({ password }))
}
