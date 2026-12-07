import type { ReactNode } from 'react'
import { useAuth } from './useAuth'

interface Props {
  children: ReactNode
  /** 로그인 화면 */
  signIn: ReactNode
  /** 확인하는 동안 보여 줄 것 (스플래시 등) */
  loading?: ReactNode
  /** 비밀번호 재설정 화면 */
  recover?: ReactNode
}

/** 로그인한 사람에게만 children 을 보여 줍니다. */
export function RequireAuth({ children, signIn, loading = null, recover }: Props) {
  const { status, isRecovering } = useAuth()
  if (status === 'loading') return loading
  if (status === 'signedOut') return signIn
  if (isRecovering && recover) return recover
  return children
}
