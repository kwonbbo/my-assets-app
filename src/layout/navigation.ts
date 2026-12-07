import { ChartLine, House, Menu, ReceiptText, type LucideIcon } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'

export interface Tab {
  path: string
  label: string
  icon: LucideIcon
}

/** 탭 순서. 하단 탭바는 가운데(앞 2개와 뒤 2개 사이)에 ＋ 버튼을 넣습니다. */
export const TABS: Tab[] = [
  { path: '/', label: '홈', icon: House },
  { path: '/ledger', label: '가계부', icon: ReceiptText },
  { path: '/invest', label: '투자', icon: ChartLine },
  { path: '/more', label: '전체', icon: Menu },
]

/** 지금이 탭 화면인지. 상세 화면에서는 하단 탭바를 숨깁니다. */
export function useIsTabPage(): boolean {
  const { pathname } = useLocation()
  const path = pathname.replace(/(.)\/+$/, '$1')
  return TABS.some((tab) => tab.path === path)
}

/**
 * 지출 빠른 입력. 열림 상태를 주소(?add=expense)에 두어서
 * 뒤로가기로 닫히고, 홈 화면 아이콘의 바로가기로도 열립니다.
 */
export function useQuickAdd() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(search)

  function open() {
    // 빠르게 두 번 눌러도 한 번만 열기. 화면보다 먼저 바뀌는 실제 주소로 확인합니다.
    if (new URLSearchParams(window.location.search).get('add') === 'expense') return
    params.set('add', 'expense')
    void navigate({ pathname, search: `?${params}` }, { preventScrollReset: true, state: { quickAdd: true } })
  }

  function close() {
    if ((state as { quickAdd?: boolean } | null)?.quickAdd) {
      void navigate(-1) // 앱 안에서 열었으면 뒤로가기와 같음
    } else {
      params.delete('add') // 바로가기로 들어왔으면 앱을 나가지 않고 닫기만
      void navigate({ pathname, search: params.size ? `?${params}` : '' }, { replace: true, preventScrollReset: true })
    }
  }

  return { isOpen: params.get('add') === 'expense', open, close }
}
