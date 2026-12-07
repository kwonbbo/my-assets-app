import { useContext } from 'react'
import { AuthContext, type AuthState } from './auth-context'

/** const { status, user } = useAuth() */
export function useAuth(): AuthState {
  const state = useContext(AuthContext)
  if (!state) throw new Error('useAuth 는 <AuthProvider> 안에서만 쓸 수 있습니다.')
  return state
}
