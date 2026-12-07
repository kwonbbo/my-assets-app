import { useState } from 'react'
import { useAuth } from '../auth'
import { Page } from '../layout/Page'
import { toAppError } from '../lib/errors'
import { signOut } from '../services'

export function MorePage() {
  const { user } = useAuth()
  const [error, setError] = useState('')

  async function handleSignOut() {
    setError('')
    try {
      await signOut()
    } catch (e) {
      setError(toAppError(e).message)
    }
  }

  return (
    <Page title="전체">
      <section className="rounded-card bg-card px-card py-2">
        <div className="flex min-h-row items-center justify-between gap-4">
          <span className="shrink-0 text-t2">로그인 계정</span>
          <span className="min-w-0 truncate">{user?.email}</span>
        </div>
        <button type="button" onClick={() => void handleSignOut()} className="min-h-row w-full text-left">
          로그아웃
        </button>
      </section>
      {error && (
        <p role="alert" className="mt-3 text-rise">
          {error}
        </p>
      )}
    </Page>
  )
}
