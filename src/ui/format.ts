import { todayKst } from '../lib/date'
import type { Account } from '../services'

/** 1234 → 1,234원, 음수는 −1,234원 */
export function won(value: number): string {
  const n = Math.round(value)
  return `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('ko-KR')}원`
}

/** 1234.5 → $1,234.50 */
export function usd(value: number): string {
  const text = Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${value < 0 ? '−' : ''}$${text}`
}

/** 늘면 +, 줄면 − 를 붙인 금액 */
export function signed(value: number, format: (value: number) => string = won): string {
  return `${value > 0 ? '+' : ''}${format(value)}`
}

/** 2026-12-07 → 12월 7일 */
export function monthDay(date: string): string {
  return `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`
}

/** 오늘, 어제, 그 밖에는 12월 7일 */
export function dayLabel(date: string): string {
  if (date === todayKst()) return '오늘'
  if (date === daysAgo(1)) return '어제'
  return date.slice(0, 4) === todayKst().slice(0, 4) ? monthDay(date) : `${date.slice(0, 4)}년 ${monthDay(date)}`
}

export function daysAgo(days: number): string {
  const [year, month, day] = todayKst().split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day - days)).toISOString().slice(0, 10)
}

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' })

/** 한국 시각 'HH:MM' */
export function nowKst(): string {
  return clock.format(new Date())
}

export function accountName(account: Pick<Account, 'name' | 'nickname'>): string {
  return account.nickname ?? account.name
}
