import { Outlet, ScrollRestoration } from 'react-router'
import { useIsTabPage, useQuickAdd } from './navigation'
import { QuickAdd } from './QuickAdd'
import { SideNav } from './SideNav'
import { TabBar } from './TabBar'

/**
 * 모든 화면을 감싸는 뼈대
 * - 폰: 하단 탭바
 * - wide(600px~): 왼쪽 아이콘 메뉴
 * - desk(1024px~): 왼쪽 글자 메뉴. 메뉴와 본문을 묶어 가운데 정렬
 */
export function AppShell() {
  const isTabPage = useIsTabPage()
  const quickAdd = useQuickAdd()

  return (
    <>
      <div className="mx-auto wide:flex desk:max-w-shell">
        <SideNav onAdd={quickAdd.open} />
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
      {isTabPage && <TabBar onAdd={quickAdd.open} />}
      {quickAdd.isOpen && <QuickAdd onClose={quickAdd.close} />}
      {/* 탭을 오가도 보던 위치를 기억 */}
      <ScrollRestoration getKey={(location) => location.pathname} />
    </>
  )
}
