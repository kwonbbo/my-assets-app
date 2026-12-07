import { ChevronLeft, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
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
  children: ReactNode
}

/** 폰은 아래에서, 넓은 화면은 가운데에 뜨는 입력창 */
export function Sheet({ title, onClose, onBack, keepOpen = false, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  // 안쪽 입력 영역이 초점을 가져가기 전에 먼저 열기
  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="sheet-title"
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
        {children}
      </div>
    </dialog>
  )
}

/** 최종 전환 전까지만 보이는 안내 */
export function TrialNotice() {
  return <p className="text-caption text-warn">시험 중 · 최종 전환 때 시트 내용으로 되돌아가요</p>
}
