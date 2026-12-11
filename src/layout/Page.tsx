import type { ReactNode } from 'react'
import { Header, type HeaderProps } from './Header'

interface PageProps extends Omit<HeaderProps, 'width'> {
  children?: ReactNode
  /** page: 글·입력 위주(가운데 좁게) · board: 대시보드(넓게, 카드 2~3열) */
  layout?: 'page' | 'board'
  /**
   * 목록+상세 2단의 오른쪽. 넓은 화면(680~)에서만 보이고 양쪽이 따로 스크롤됩니다.
   * 폰에서는 안 보이므로, 폰에서는 상세를 따로 화면이나 시트로 엽니다.
   */
  aside?: ReactNode
}

const WIDTH = {
  page: 'max-w-page desk:max-w-desk',
  board: 'max-w-page wide:max-w-none desk:max-w-board',
}

/** 화면 하나: 헤더 + 가운데 정렬된 본문. 모든 화면은 이걸로 시작합니다. */
export function Page({ children, layout = 'page', aside, ...header }: PageProps) {
  if (aside === undefined) {
    return (
      <>
        <Header {...header} width={WIDTH[layout]} />
        <main className="pr-safe">
          <div className={`pb-page mx-auto px-gutter pt-2 ${WIDTH[layout]}`}>{children}</div>
        </main>
      </>
    )
  }
  return (
    <>
      <Header {...header} width={WIDTH.board} />
      <main className="pr-safe">
        <div className={`mx-auto px-gutter wide:grid wide:h-split wide:split-cols wide:gap-6 ${WIDTH.board}`}>
          <div className="pb-page pt-2 wide:min-h-0 wide:overflow-y-auto wide:overscroll-contain wide:pb-6">{children}</div>
          <div className="hidden min-h-0 pt-2 pb-6 wide:block wide:overflow-y-auto wide:overscroll-contain">{aside}</div>
        </div>
      </main>
    </>
  )
}

/** 2단 오른쪽이 비었을 때 */
export function AsideEmpty({ text }: { text: string }) {
  return <p className="grid h-40 place-items-center rounded-card bg-card px-card text-center text-sub text-t3">{text}</p>
}
