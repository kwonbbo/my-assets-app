import { Outlet, ScrollRestoration } from 'react-router'
import { useWarmUp } from '../queries'
import { BalanceSheet } from '../sheets/BalanceSheet'
import { EditSheet } from '../sheets/EditSheet'
import { ExpenseSheet } from '../sheets/ExpenseSheet'
import { Toast } from '../ui/Toast'
import { useIsTabPage, useSheet } from './navigation'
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
  const sheet = useSheet()
  const openExpense = () => sheet.open({ add: 'expense' })
  useWarmUp()

  return (
    <>
      <div className="mx-auto wide:flex desk:max-w-shell">
        <SideNav onAdd={openExpense} />
        <div className="min-w-0 flex-1">
          <Outlet />
        </div>
      </div>
      {isTabPage && <TabBar onAdd={openExpense} />}
      {sheet.add ? (
        <ExpenseSheet onClose={sheet.close} />
      ) : sheet.edit ? (
        <EditSheet key={sheet.edit} id={sheet.edit} onClose={sheet.close} />
      ) : sheet.balance ? (
        <BalanceSheet
          accountId={sheet.balance}
          chain={sheet.chain}
          onNext={(balance) => sheet.swap({ balance, next: '1' })}
          onClose={sheet.close}
        />
      ) : (
        <Toast />
      )}
      {/* 탭을 오가도 보던 위치를 기억 */}
      <ScrollRestoration getKey={({ pathname, search }) => pathname + (/[?&](review|q)=/.exec(search)?.[1] ?? '')} />
    </>
  )
}
