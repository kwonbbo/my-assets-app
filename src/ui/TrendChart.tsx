import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import type { TrendBasis } from '../types/database.types'
import { compactWon, shortMonth, won } from './format'

export interface TrendDatum {
  month: string
  value: number
  basis: TrendBasis
}

export const BASIS_LABEL: Record<TrendBasis, string> = {
  app: '월말 기록',
  sheet: '시트 기록',
  estimate: '추정',
  live: '지금',
}

const HEIGHT = 176
const TOP = 14
const BOTTOM = 26 // 아래 달 이름
const RIGHT = 46 // 오른쪽 금액 눈금
const LEFT = 7 // 첫 점이 잘리지 않게

/**
 * 한 줄짜리 추이 그래프 (순자산 또는 총자산).
 * - 점 모양으로 출처를 구분: ● 월말 기록 · ○ 시트 기록 · 점선 = 추정 · 굵은 점 = 지금
 * - 누르거나(터치) 마우스를 올리면 그 달 값, ←→ 키로도 옮겨 다님
 */
export function TrendChart({ data, label }: { data: TrendDatum[]; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const width = useWidth(box)
  const [picked, setPicked] = useState<number | null>(null)
  const index = picked !== null && picked < data.length ? picked : data.length - 1

  if (data.length < 2) return <div ref={box} className="grid h-44 place-items-center text-sub text-t3">기록이 쌓이면 추이가 보여요</div>

  const values = data.map((d) => d.value)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.02 || 1
  const [yMin, yMax] = [lo - pad, hi + pad]
  const plotW = Math.max(1, width - RIGHT)
  const plotH = HEIGHT - TOP - BOTTOM
  const x = (i: number) => LEFT + (i * (plotW - LEFT)) / (data.length - 1)
  const y = (v: number) => TOP + ((yMax - v) / (yMax - yMin)) * plotH
  const ticks = [yMin + (yMax - yMin) * 0.15, (yMin + yMax) / 2, yMax - (yMax - yMin) * 0.15]
  const every = Math.max(1, Math.ceil((data.length * 34) / plotW))

  function pick(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const at = ((event.clientX - rect.left - LEFT) / (plotW - LEFT)) * (data.length - 1)
    setPicked(Math.max(0, Math.min(data.length - 1, Math.round(at))))
  }

  function key(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === 'ArrowLeft') setPicked(Math.max(0, index - 1))
    else if (event.key === 'ArrowRight') setPicked(Math.min(data.length - 1, index + 1))
    else return
    event.preventDefault()
  }

  const current = data[index]
  const tipLeft = Math.min(Math.max(x(index) - 70, 0), Math.max(0, plotW - 140))
  const first = data[0]
  const last = data[data.length - 1]

  return (
    <div ref={box} className="relative select-none">
      <p aria-live="polite" className="pointer-events-none absolute top-0 z-10 w-[140px] rounded-field bg-card/95 text-center" style={{ left: tipLeft }}>
        <span className="block text-caption text-t3">
          {shortMonth(current.month)} · {BASIS_LABEL[current.basis]}
        </span>
        <span className="num block text-sub font-semibold">{won(current.value)}</span>
      </p>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT + 30}
          viewBox={`0 -30 ${width} ${HEIGHT + 30}`}
          role="img"
          tabIndex={0}
          aria-label={`${label} 추이. ${shortMonth(first.month)} ${won(first.value)}에서 ${shortMonth(last.month)} ${won(last.value)}. 좌우 화살표로 달을 옮겨 볼 수 있어요`}
          onPointerDown={pick}
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse' || event.buttons) pick(event)
          }}
          onKeyDown={key}
          className="block touch-pan-y rounded-field outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={0} x2={plotW} y1={y(tick)} y2={y(tick)} stroke="var(--color-line)" strokeWidth={1} />
              <text x={width - 2} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="var(--color-t3)" className="num">
                {compactWon(tick)}
              </text>
            </g>
          ))}
          {/* 고른 달 세로선 */}
          <line x1={x(index)} x2={x(index)} y1={TOP - 6} y2={TOP + plotH} stroke="var(--color-t3)" strokeWidth={1} opacity={0.5} />
          {data.slice(1).map((d, i) => {
            const estimated = d.basis === 'estimate' || data[i].basis === 'estimate'
            return (
              <line
                key={d.month}
                x1={x(i)}
                y1={y(data[i].value)}
                x2={x(i + 1)}
                y2={y(d.value)}
                stroke="var(--color-primary)"
                strokeWidth={2}
                strokeLinecap="round"
                strokeDasharray={estimated ? '4 5' : undefined}
              />
            )
          })}
          {data.map((d, i) => {
            const on = i === index
            if (d.basis === 'estimate' && !on) return null
            const hollow = d.basis === 'sheet' || d.basis === 'estimate'
            return (
              <circle
                key={d.month}
                cx={x(i)}
                cy={y(d.value)}
                r={on ? 6 : d.basis === 'live' ? 5 : 4}
                fill={hollow ? 'var(--color-card)' : 'var(--color-primary)'}
                stroke={on && !hollow ? 'var(--color-card)' : 'var(--color-primary)'}
                strokeWidth={2}
              />
            )
          })}
          {data.map((d, i) =>
            i % every === (data.length - 1) % every ? (
              <text key={d.month} x={Math.min(Math.max(x(i), 12), plotW - 12)} y={HEIGHT - 6} textAnchor="middle" fontSize={11} fill={i === index ? 'var(--color-t1)' : 'var(--color-t3)'}>
                {shortMonth(d.month)}
              </text>
            ) : null,
          )}
        </svg>
      )}
    </div>
  )
}

/** 표로 보기 (그래프를 읽기 어려울 때) */
export function TrendTable({ data, label }: { data: TrendDatum[]; label: string }) {
  return (
    <table className="w-full text-sub">
      <caption className="sr-only">{label} 월별</caption>
      <thead>
        <tr className="text-caption text-t3">
          <th className="py-2 text-left font-normal">달</th>
          <th className="py-2 text-left font-normal">출처</th>
          <th className="py-2 text-right font-normal">{label}</th>
        </tr>
      </thead>
      <tbody>
        {[...data].reverse().map((d) => (
          <tr key={d.month} className="border-t border-line">
            <td className="py-2">{shortMonth(d.month)}</td>
            <td className="py-2 text-t2">{BASIS_LABEL[d.basis]}</td>
            <td className="num py-2 text-right">{won(d.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function useWidth(ref: RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(node)
    setWidth(Math.floor(node.getBoundingClientRect().width))
    return () => observer.disconnect()
  }, [ref])
  return width
}
