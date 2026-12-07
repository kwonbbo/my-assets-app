import type { ReactNode } from 'react'
import { Header, type HeaderProps } from './Header'

/** 화면 하나: 헤더 + 가운데 정렬된 본문. 모든 화면은 이걸로 시작합니다. */
export function Page({ children, ...header }: HeaderProps & { children?: ReactNode }) {
  return (
    <>
      <Header {...header} />
      <main className="pr-safe">
        <div className="pb-page mx-auto max-w-page px-gutter pt-2 desk:max-w-desk">{children}</div>
      </main>
    </>
  )
}
