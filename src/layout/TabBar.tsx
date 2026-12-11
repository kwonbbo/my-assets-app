import { Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { isTabActive, TABS, type Tab } from './navigation'

/** 폰·폴드·탭 세로의 하단 탭바(56). 제스처 바 높이만큼 아래를 비웁니다. */
export function TabBar({ onAdd }: { onAdd: () => void }) {
  return (
    <nav aria-label="주 메뉴" className="hide-while-typing pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card desk:hidden">
      <div className="grid h-tabbar grid-cols-5">
        {TABS.slice(0, 2).map((tab) => (
          <TabLink key={tab.path} tab={tab} />
        ))}
        <button type="button" onClick={onAdd} aria-label="지출 입력" className="grid place-items-center">
          <span className="grid h-11 w-12 place-items-center rounded-button bg-primary text-on-primary">
            <Plus aria-hidden size={26} strokeWidth={2.5} />
          </span>
        </button>
        {TABS.slice(2).map((tab) => (
          <TabLink key={tab.path} tab={tab} />
        ))}
      </div>
    </nav>
  )
}

function TabLink({ tab: { path, label, icon: Icon } }: { tab: Tab }) {
  const { pathname, search } = useLocation()
  return (
    <Link
      to={path}
      aria-current={isTabActive(path, pathname) ? 'page' : undefined}
      onClick={(event) => {
        if (pathname !== path || search) return
        event.preventDefault() // 보고 있는 탭을 다시 누르면 맨 위로
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
      className="flex flex-col items-center justify-center gap-0.5 text-tab text-t3 aria-[current=page]:text-t1"
    >
      <Icon aria-hidden size={24} />
      {label}
    </Link>
  )
}
