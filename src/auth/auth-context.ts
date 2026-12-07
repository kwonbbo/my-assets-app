import type { Session, User } from '@supabase/supabase-js'
import { createContext } from 'react'

export interface AuthState {
  /** loading: 저장된 로그인을 확인하는 중 */
  status: 'loading' | 'signedIn' | 'signedOut'
  session: Session | null
  user: User | null
  /** 비밀번호 재설정 메일의 링크로 들어온 상태. 새 비밀번호 화면을 보여 주세요. */
  isRecovering: boolean
}

export const AuthContext = createContext<AuthState | null>(null)
