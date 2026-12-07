import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { AuthContext, type AuthState } from './auth-context'

/** main.tsx 에서 앱 전체를 감쌉니다. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [isRecovering, setRecovering] = useState(false)

  useEffect(() => {
    // 처음 한 번(INITIAL_SESSION)과 로그인·로그아웃·갱신 때마다 불립니다.
    // 이 안에서 supabase 함수를 await 하면 멈출 수 있으므로 상태만 바꿉니다.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setReady(true)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'USER_UPDATED' || event === 'SIGNED_OUT') setRecovering(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      status: !ready ? 'loading' : session ? 'signedIn' : 'signedOut',
      session,
      user: session?.user ?? null,
      isRecovering,
    }),
    [ready, session, isRecovering],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
