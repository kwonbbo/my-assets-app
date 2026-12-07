import { ChevronLeft } from 'lucide-react'
import { useSyncExternalStore, type ReactNode } from 'react'
import { useNavigate } from 'react-router'

export interface HeaderProps {
  title: string
  /** 상세 화면이면 돌아갈 주소. 있으면 뒤로가기 버튼이 생깁니다. */
  back?: string
  /** 오른쪽 버튼 자리 */
  actions?: ReactNode
}

/** 위에 고정되는 제목 줄. 스크롤하면 아래에 얇은 선이 생깁니다. */
export function Header({ title, back, actions }: HeaderProps) {
  const navigate = useNavigate()
  const scrolled = useScrolled()

  function goBack() {
    // 이 화면으로 바로 들어와 돌아갈 곳이 없으면 back 주소로
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (index > 0) void navigate(-1)
    else if (back) void navigate(back, { replace: true })
  }

  return (
    <header
      className={`pt-safe pr-safe sticky top-0 z-10 border-b bg-page ${scrolled ? 'border-line' : 'border-transparent'}`}
    >
      <div className="mx-auto flex h-header max-w-page items-center px-gutter desk:max-w-desk">
        {back && (
          <button type="button" onClick={goBack} aria-label="뒤로" className="-ml-3 grid size-touch place-items-center">
            <ChevronLeft aria-hidden size={26} />
          </button>
        )}
        <h1 className={`min-w-0 flex-1 truncate ${back ? 'text-body font-semibold' : 'text-title'}`}>{title}</h1>
        {actions}
      </div>
    </header>
  )
}

function useScrolled(): boolean {
  return useSyncExternalStore(subscribeScroll, () => window.scrollY > 0)
}

function subscribeScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true })
  return () => window.removeEventListener('scroll', onChange)
}
