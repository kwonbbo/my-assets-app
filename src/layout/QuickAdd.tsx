import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'

/** 지출 빠른 입력 창. 폰은 아래에서, 넓은 화면은 가운데에 뜹니다. 입력 항목은 Step 3 에서 넣습니다. */
export function QuickAdd({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closing = useRef(false)

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [])

  function close() {
    if (closing.current) return // 두 번 눌러도 뒤로가기는 한 번만
    closing.current = true
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="quick-add-title"
      onCancel={(event) => {
        event.preventDefault() // Esc, 안드로이드 뒤로가기
        close()
      }}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close() // 바깥을 누름
      }}
      className="mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-sheet bg-card text-t1 shadow-sheet backdrop:bg-scrim wide:my-auto wide:max-w-dialog wide:rounded-b-sheet wide:shadow-float"
    >
      <div className="pb-safe">
        <div className="p-card">
          <div className="flex items-center justify-between">
            <h2 id="quick-add-title" className="text-heading">
              지출 입력
            </h2>
            <button type="button" onClick={close} aria-label="닫기" className="-mr-3 grid size-touch place-items-center text-t2">
              <X aria-hidden size={24} />
            </button>
          </div>
          <p className="py-section text-sub text-t2">입력 항목은 다음 단계에서 들어와요.</p>
        </div>
      </div>
    </dialog>
  )
}
