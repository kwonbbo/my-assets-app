// 연결 확인용 임시 화면입니다. 토스 스타일 UI 를 만들 때 통째로 바꿉니다. (읽기만 하고 저장하지 않음)
import { useEffect, useState, type FormEvent } from 'react'
import { RequireAuth } from './auth'
import { toAppError } from './lib/errors'
import { getDashboard, getPortfolio, listTransactions, signIn, signOut, type Dashboard, type Portfolio } from './services'

const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`

export default function App() {
  return (
    <main className="mx-auto max-w-md px-gutter py-section">
      <div className="rounded-card bg-card p-card">
        <RequireAuth loading={<p>확인 중…</p>} signIn={<SignInForm />}>
          <ConnectionCheck />
        </RequireAuth>
      </div>
    </main>
  )
}

function SignInForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    try {
      await signIn(email, password)
    } catch (e) {
      setError(toAppError(e).message)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-stack">
      <input className="min-h-touch rounded-field bg-field px-4" type="email" placeholder="이메일" autoComplete="username" required
        value={email} onChange={(e) => setEmail(e.target.value)} />
      <input className="min-h-touch rounded-field bg-field px-4" type="password" placeholder="비밀번호" autoComplete="current-password" required
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="h-button rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press">로그인</button>
      {error && <p role="alert" className="text-rise">{error}</p>}
    </form>
  )
}

interface Result {
  home: Dashboard
  portfolio: Portfolio
  transactions: number
}

function ConnectionCheck() {
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    Promise.all([getDashboard(), getPortfolio(), listTransactions({ limit: 1 })])
      .then(([home, portfolio, list]) => alive && setResult({ home, portfolio, transactions: list.total }))
      .catch((e) => alive && setError(toAppError(e).message))
    return () => {
      alive = false
    }
  }, [])

  if (error) return <p role="alert" className="text-rise">{error}</p>
  if (!result) return <p>불러오는 중…</p>

  const { home, portfolio, transactions } = result
  const lines: [string, string][] = [
    ['순자산', won(home.netWorth.net_worth)],
    ['현금성', won(home.netWorth.cash)],
    ['투자', `${won(portfolio.value)} · ${portfolio.holdings.length}종목`],
    ['부채', won(home.netWorth.total_debt)],
    ['계좌', `${home.accounts.length}개`],
    ['거래', `${transactions}건`],
    [`${home.cashflow.month} 수입 / 생활비`, `${won(home.cashflow.income)} / ${won(home.cashflow.living)}`],
    ['자동 작업', home.jobProblems.length ? home.jobProblems.map((j) => j.job).join(', ') + ' 확인 필요' : '정상'],
  ]
  return (
    <>
      <h1 className="mb-4 text-heading">연결 성공</h1>
      <dl className="space-y-2">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-t2">{label}</dt>
            <dd className="num font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <button className="mt-4 min-h-touch text-sub text-t3 underline" onClick={() => void signOut()}>로그아웃</button>
    </>
  )
}
