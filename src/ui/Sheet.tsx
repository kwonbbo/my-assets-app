import { ChevronLeft, X } from 'lucide-react'
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Toast } from './Toast'

/**
 * 시트 닫기를 딱 한 번만 실행합니다. 닫기는 뒤로가기라서 두 번 실행되면 보던 화면까지 나가 버립니다.
 * 저장하는 사이 이미 닫힌 경우도 막습니다.
 */
export function useCloseOnce(onClose: () => void): { close: () => void; isClosed: () => boolean } {
  const done = useRef(false)
  useEffect(() => {
    done.current = false
    return () => {
      done.current = true
    }
  }, [])
  function close() {
    if (done.current) return
    done.current = true
    onClose()
  }
  return { close, isClosed: () => done.current }
}

interface SheetProps {
  title: ReactNode
  onClose: () => void
  /** 시트 안에서 한 단계 들어간 상태. 뒤로가기가 시트를 닫지 않고 이걸 부릅니다. */
  onBack?: () => void
  /** 입력하던 값이 있으면 바깥을 눌러도 닫지 않음 */
  keepOpen?: boolean
  /**
   * 열 때 방문 기록을 하나 쌓아 안드로이드 뒤로가기로 닫히게 합니다 (기본).
   * 주소로 여닫는 시트(지출 입력·수정·잔액)는 이미 기록이 있으므로 false.
   */
  history?: boolean
  children: ReactNode
}

/** 이 안의 시트는 창으로 뜨지 않고 그 자리에 펼쳐집니다 (넓은 화면의 목록+상세 오른쪽). */
const PanelContext = createContext(false)

export function Panel({ children }: { children: ReactNode }) {
  return <PanelContext.Provider value>{children}</PanelContext.Provider>
}

/** 폰은 아래에서, 넓은 화면은 가운데에 뜨는 입력창. Panel 안에서는 그 자리에 펼쳐집니다. */
export function Sheet(props: SheetProps) {
  return useContext(PanelContext) ? <PanelSheet {...props} /> : <ModalSheet {...props} />
}

/** Ctrl/⌘+Enter = 저장. 저장 버튼에 data-primary 를 붙여 둡니다. */
function saveShortcut(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.repeat) return
  const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-primary]:not(:disabled)')
  const button = buttons[buttons.length - 1]
  if (button) {
    event.preventDefault()
    button.click()
  }
}

function ModalSheet({ title, onClose, onBack, keepOpen = false, history = true, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useOverlayHistory(history, onClose, onBack)

  // 안쪽 입력 영역이 초점을 가져가기 전에 먼저 열기
  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="sheet-title"
      onKeyDown={saveShortcut}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return // 안쪽 파일·날짜 선택창을 취소한 것
        event.preventDefault() // Esc, 안드로이드 뒤로가기
        if (onBack) onBack()
        else onClose()
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget && !keepOpen) onClose() // 바깥을 누름
      }}
      className="mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-none flex-col overflow-hidden rounded-t-sheet bg-card text-t1 shadow-sheet backdrop:bg-scrim open:flex wide:my-auto wide:max-w-dialog short:max-w-page wide:rounded-b-sheet wide:shadow-float"
    >
      <div className="pb-safe flex min-h-0 flex-1 flex-col">
        <Toast inSheet />
        <SheetHead title={title} onClose={onClose} onBack={onBack} />
        {children}
      </div>
    </dialog>
  )
}

function SheetHead({ title, onClose, onBack }: Pick<SheetProps, 'title' | 'onClose' | 'onBack'>) {
  return (
    <div className="flex shrink-0 items-center px-card pt-2">
      {onBack && (
        <button type="button" onClick={onBack} aria-label="뒤로" className="-ml-3 grid size-touch place-items-center">
          <ChevronLeft aria-hidden size={26} />
        </button>
      )}
      <h2 id="sheet-title" className="min-w-0 flex-1 truncate text-heading">
        {title}
      </h2>
      <button type="button" onClick={onClose} aria-label="닫기" className="-mr-3 grid size-touch place-items-center text-t2">
        <X aria-hidden size={24} />
      </button>
    </div>
  )
}

/** 2단 오른쪽에 펼친 시트. Esc 는 한 단계씩 닫기 */
function PanelSheet({ title, onClose, onBack, children }: SheetProps) {
  return (
    <section
      aria-labelledby="sheet-title"
      onKeyDown={(event) => {
        saveShortcut(event)
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          if (onBack) onBack()
          else onClose()
        }
      }}
      className="flex flex-col rounded-card bg-card pt-2"
    >
      <SheetHead title={title} onClose={onClose} onBack={onBack} />
      {children}
    </section>
  )
}

/** 지금 맨 위 방문 기록이 이 시트가 쌓은 것인지 */
function overlayOnTop(id: string): boolean {
  return (window.history.state as { usr?: { overlay?: string } } | null)?.usr?.overlay === id
}

/**
 * 시트를 열면 같은 주소로 기록을 하나 쌓고, 뒤로가기로 그 기록이 빠지면 닫습니다(한 단계 들어간 상태면 한 단계만 뒤로).
 * 크롬처럼 안드로이드 뒤로가기가 창(dialog)을 직접 닫는 브라우저는 기록을 쌓지 않아도 되므로 그대로 둡니다.
 */
function useOverlayHistory(enabled: boolean, onClose: () => void, onBack?: () => void) {
  const navigate = useNavigate()
  const location = useLocation()
  const id = useId()
  const handlers = useRef({ onClose, onBack })
  handlers.current = { onClose, onBack }
  const active = enabled && !('CloseWatcher' in window)
  const pushed = useRef(false)

  useEffect(() => {
    if (!active) return
    const state = (location.state as Record<string, unknown> | null) ?? {}
    void navigate({ pathname: location.pathname, search: location.search }, { state: { ...state, overlay: id }, preventScrollReset: true })
    return () => {
      if (overlayOnTop(id)) window.history.back() // 닫기 버튼으로 닫음: 쌓은 기록도 치움
    }
    // 열 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!active) return
    if ((location.state as { overlay?: string } | null)?.overlay === id) {
      pushed.current = true
      return
    }
    if (!pushed.current) return
    // 뒤로가기로 기록이 빠짐
    if (handlers.current.onBack) {
      handlers.current.onBack()
      void navigate({ pathname: location.pathname, search: location.search }, { state: { ...((location.state as object | null) ?? {}), overlay: id }, preventScrollReset: true })
    } else {
      pushed.current = false
      handlers.current.onClose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key])
}

/** 최종 전환 전까지만 보이는 안내 */
export function TrialNotice() {
  return <p className="text-caption text-warn">시험 중 · 최종 전환 때 시트 내용으로 되돌아가요</p>
}
