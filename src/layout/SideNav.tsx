import { Plus } from 'lucide-react'
import { NavLink } from 'react-router'
import { TABS } from './navigation'

/** 넓은 화면의 왼쪽 메뉴. 폴더블·태블릿은 아이콘, PC 는 글자 */
export function SideNav({ onAdd }: { onAdd: () => void }) {
  return (
    <nav
      aria-label="주 메뉴"
      className="pl-safe sticky top-0 hidden h-dvh shrink-0 overflow-y-auto border-r border-line bg-card wide:block desk:border-0 desk:bg-transparent"
    >
      <div className="flex w-rail flex-col items-center gap-2 py-4 desk:w-side desk:items-stretch desk:px-4 desk:py-6">
        <p className="hidden px-4 pb-2 text-heading desk:block">내 자산</p>
        <button
          type="button"
          onClick={onAdd}
          aria-label="지출 입력"
          className="mb-2 flex size-touch items-center justify-center gap-1 rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press desk:w-full"
        >
          <Plus aria-hidden size={24} strokeWidth={2.5} />
          <span className="hidden desk:inline">지출 입력</span>
        </button>
        {TABS.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            className="flex min-h-row w-16 flex-col items-center justify-center gap-0.5 rounded-field text-tab text-t3 hover:text-t1 aria-[current=page]:text-t1 desk:min-h-touch desk:w-full desk:flex-row desk:justify-start desk:gap-3 desk:px-4 desk:text-body desk:text-t2 desk:aria-[current=page]:bg-card desk:aria-[current=page]:font-semibold desk:aria-[current=page]:text-t1"
          >
            <Icon aria-hidden size={24} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
