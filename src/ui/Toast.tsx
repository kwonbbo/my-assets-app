import { runToastAction, useToast } from './toast-store'

/** 알림이 보이는 자리. 시트가 떠 있으면 시트 안에, 아니면 화면 아래에 둡니다. */
export function Toast({ inSheet = false }: { inSheet?: boolean }) {
  const toast = useToast()
  return (
    <div role="status" className={inSheet ? 'shrink-0' : 'bottom-toast pointer-events-none fixed inset-x-0 z-30 px-gutter'}>
      {toast && (
        <div
          className={`pointer-events-auto mx-auto flex min-h-touch max-w-dialog items-center justify-between gap-3 bg-toast pl-4 text-sub text-on-toast ${inSheet ? '' : 'rounded-button shadow-float'}`}
        >
          <span className="py-2">{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => void runToastAction()}
              className="min-h-touch shrink-0 px-4 font-semibold text-toast-action"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
