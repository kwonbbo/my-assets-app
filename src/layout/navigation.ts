import { ChartLine, House, Menu, ReceiptText, type LucideIcon } from 'lucide-react'
import { useEffect, useSyncExternalStore } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { showToast } from '../ui/toast-store'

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

/** 메뉴의 이 탭을 켜 둘지: 탭 화면이거나 그 탭에 속한 상세 화면 */
export function isTabActive(tabPath: string, pathname: string): boolean {
  const path = pathname.replace(/(.)\/+$/, '$1')
  return path === tabPath || parentOf(path) === tabPath
}

/** 지금이 탭 화면인지. 폰의 상세 화면에서는 하단 탭바를 숨깁니다. */
export function useIsTabPage(): boolean {
  const { pathname } = useLocation()
  const path = pathname.replace(/(.)\/+$/, '$1')
  return TABS.some((tab) => tab.path === path)
}

/** 앞 화면으로. 이 화면으로 바로 들어와 돌아갈 곳이 없으면 fallback 으로 */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate()
  return () => {
    const state = window.history.state as { idx?: number; usr?: { overlay?: string } } | null
    const index = state?.idx ?? 0
    const overlay = state?.usr?.overlay ? 1 : 0 // 열려 있는 시트가 쌓은 기록까지 함께 빼기
    if (index - overlay > 0) void navigate(-(1 + overlay))
    else void navigate(fallback, { replace: true })
  }
}

const SPLIT_QUERY = '(min-width: 42.5rem)' // tokens.css 의 wide

/** 목록+상세 2단으로 보이는 폭인지 (폴드 펼침·탭·PC) */
export function useIsSplit(): boolean {
  return useSyncExternalStore(subscribeSplit, () => window.matchMedia(SPLIT_QUERY).matches)
}

function subscribeSplit(onChange: () => void) {
  const query = window.matchMedia(SPLIT_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const DESK_QUERY = '(min-width: 64rem)' // tokens.css 의 desk

/** 탭 가로·PC 폭인지 (왼쪽 메뉴가 보이는 폭) */
export function useIsDesk(): boolean {
  return useSyncExternalStore(subscribeDesk, () => window.matchMedia(DESK_QUERY).matches)
}

function subscribeDesk(onChange: () => void) {
  const query = window.matchMedia(DESK_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** 상세 화면이 속한 탭 (바로 들어왔을 때 뒤로가기가 갈 곳, 메뉴에서 켜 둘 탭) */
export function parentOf(pathname: string): string | null {
  const path = pathname.replace(/(.)\/+$/, '$1')
  if (TABS.some((tab) => tab.path === path)) return null
  if (path.startsWith('/ledger/')) return '/ledger'
  if (path.startsWith('/invest/')) return '/invest'
  if (path.startsWith('/accounts/')) return '/'
  return '/more'
}

let entryChecked = false

/**
 * 홈 화면 바로가기로 시트나 상세 화면에 곧장 들어오면, 그 아래에 탭 화면 기록을 깔아 둡니다.
 * 그래야 첫 뒤로가기가 앱 종료가 아니라 시트 닫기·목록으로 돌아가기가 됩니다.
 */
export function useEntryHistory() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  useEffect(() => {
    if (entryChecked) return
    entryChecked = true
    if (((window.history.state as { idx?: number } | null)?.idx ?? 0) !== 0) return
    const params = new URLSearchParams(search)
    const hasSheet = SHEET_KEYS.some((key) => params.has(key))
    const parent = parentOf(pathname)
    if (!hasSheet && !parent) return
    void navigate({ pathname: parent ?? pathname, search: withSheet(search, {}) }, { replace: true })
    void navigate({ pathname, search }, { state: hasSheet ? { sheet: true } : null })
    // 앱을 열 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

let exitArmed = false

/**
 * 터치 기기에서 처음 연 탭 화면에서 뒤로가기를 하면 바로 닫지 않고 "한 번 더 누르면 종료돼요".
 * 2초 안에 한 번 더 누르면 닫히고, 지나면 다시 막아 둡니다.
 */
export function useExitGuard() {
  const navigate = useNavigate()
  const location = useLocation()
  const isTab = useIsTabPage()
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    if (!isTab || ((window.history.state as { idx?: number } | null)?.idx ?? 0) !== 0) return
    const arm = () => {
      if (((window.history.state as { idx?: number } | null)?.idx ?? 0) !== 0) return
      exitArmed = true
      void navigate({ pathname: location.pathname, search: location.search }, { state: { guard: true }, preventScrollReset: true })
    }
    if (!exitArmed) {
      arm()
      return
    }
    exitArmed = false // 막아 둔 기록이 빠짐 = 뒤로가기를 누름
    showToast('한 번 더 누르면 종료돼요')
    const timer = window.setTimeout(arm, 2000)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key])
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
