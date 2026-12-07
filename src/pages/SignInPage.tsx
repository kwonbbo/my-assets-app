import { useState, type FormEvent } from 'react'
import { toAppError } from '../lib/errors'
import { signIn } from '../services'

export function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(email, password)
    } catch (e) {
      setError(toAppError(e).message)
      setBusy(false)
    }
  }

  return (
    <main className="pt-safe pb-safe mx-auto max-w-dialog">
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-stack px-gutter py-section">
        <h1 className="mb-4 text-title">내 자산</h1>
        <input
          className="min-h-row rounded-field bg-card px-4"
          type="email"
          aria-label="이메일"
          placeholder="이메일"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <input
          className="min-h-row rounded-field bg-card px-4"
          type="password"
          aria-label="비밀번호"
          placeholder="비밀번호"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button
          disabled={busy}
          className="h-button rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press"
        >
          {busy ? '로그인 중…' : '로그인'}
        </button>
        {error && (
          <p role="alert" className="text-rise">
            {error}
          </p>
        )}
      </form>
    </main>
  )
}
