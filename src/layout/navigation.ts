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

/** 앞 화면으로. 이 화면으로 바로 들어와 돌아갈 곳이 없으면 fallback 으로 */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate()
  return () => {
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (index > 0) void navigate(-1)
    else void navigate(fallback, { replace: true })
  }
}

const SHEET_KEYS = ['add', 'edit', 'balance', 'next'] as const
type SheetParams = Partial<Record<(typeof SHEET_KEYS)[number], string>>

function withSheet(search: string, sheet: SheetParams): string {
  const params = new URLSearchParams(search)
  for (const key of SHEET_KEYS) params.delete(key)
  for (const [key, value] of Object.entries(sheet)) params.set(key, value)
  const text = params.toString()
  return text && `?${text}`
}

/**
 * 입력창(시트). 열림 상태를 주소에 두어서 뒤로가기로 닫히고, 홈 화면 아이콘의 바로가기로도 열립니다.
 * - ?add=expense            지출 입력
 * - ?edit={거래 id}          내역 수정
 * - ?balance={계좌 id}       잔액 수정. &next=1 이면 여러 통장을 이어서
 */
export function useSheet() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(search)

  function open(sheet: SheetParams) {
    // 빠르게 두 번 눌러도 한 번만 열기. 화면보다 먼저 바뀌는 실제 주소로 확인합니다.
    const now = new URLSearchParams(window.location.search)
    if (SHEET_KEYS.some((key) => now.has(key))) return
    void navigate({ pathname, search: withSheet(search, sheet) }, { preventScrollReset: true, state: { sheet: true } })
  }

  /** 열린 채로 내용만 바꾸기 (다음 통장). 뒤로가기 한 번이면 닫히도록 기록을 더 쌓지 않습니다. */
  function swap(sheet: SheetParams) {
    void navigate({ pathname, search: withSheet(search, sheet) }, { replace: true, preventScrollReset: true, state })
  }

  function close() {
    if ((state as { sheet?: boolean } | null)?.sheet) {
      void navigate(-1) // 앱 안에서 열었으면 뒤로가기와 같음
    } else {
      void navigate({ pathname, search: withSheet(search, {}) }, { replace: true, preventScrollReset: true }) // 바로가기로 들어왔으면 닫기만
    }
  }

  return { add: params.get('add'), edit: params.get('edit'), balance: params.get('balance'), chain: params.has('next'), open, swap, close }
}
