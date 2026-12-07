import { percent, won } from './format'

export interface SharePart {
  key: string
  label: string
  color: string // bg-asset-equity 같은 클래스
  value: number
  share: number // %
}

/** 비중 막대 + 이름표. 색만으로 구분하지 않도록 이름과 숫자를 항상 함께 보여 줍니다. */
export function ShareBar({ parts }: { parts: SharePart[] }) {
  return (
    <>
      <div aria-hidden className="mb-2 flex h-3 gap-0.5 overflow-hidden rounded-full">
        {parts.map((part) => (
          <div key={part.key} className={`min-w-1 ${part.color}`} style={{ flexGrow: part.share, flexBasis: 0 }} />
        ))}
      </div>
      <dl>
        {parts.map((part) => (
          <div key={part.key} className="flex min-h-row items-center gap-3">
            <dt className="flex min-w-0 flex-1 items-center gap-2">
              <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${part.color}`} />
              <span className="truncate">{part.label}</span>
            </dt>
            <dd className="num text-right">
              <span className="block font-semibold">{percent(part.share)}</span>
              <span className="block text-caption text-t3">{won(part.value)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
