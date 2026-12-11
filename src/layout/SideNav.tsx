import { Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { isTabActive, TABS } from './navigation'

/** 탭 가로·PC 의 왼쪽 메뉴(240). 그보다 좁으면 하단 탭바를 씁니다. 터치 기기도 있어 줄 높이는 44px 이상. */
export function SideNav({ onAdd }: { onAdd: () => void }) {
  const { pathname } = useLocation()
  return (
    <nav aria-label="주 메뉴" className="pl-safe sticky top-0 hidden h-dvh w-side shrink-0 overflow-y-auto desk:block">
      <div className="flex flex-col gap-1 px-4 py-6">
        <p className="px-4 pb-3 text-heading">내 자산</p>
        <button
          type="button"
          onClick={onAdd}
          aria-label="지출 입력"
          className="mb-3 flex min-h-touch w-full items-center justify-center gap-1 rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press"
        >
          <Plus aria-hidden size={22} strokeWidth={2.5} />
          지출 입력
        </button>
        {TABS.map(({ path, label, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            aria-current={isTabActive(path, pathname) ? 'page' : undefined}
            className="flex min-h-touch w-full items-center gap-3 rounded-field px-4 text-body text-t2 hover:bg-card hover:text-t1 aria-[current=page]:bg-card aria-[current=page]:font-semibold aria-[current=page]:text-t1"
          >
            <Icon aria-hidden size={22} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
