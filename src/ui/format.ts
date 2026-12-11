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

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

/** 7일 월요일. 달이 섞인 목록에서는 12월 7일 월요일 */
export function dayHeading(date: string, withMonth: boolean): string {
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]
  return `${withMonth ? dayLabelFull(date) : `${Number(date.slice(8))}일`} ${weekday}요일`
}

function dayLabelFull(date: string): string {
  return date.slice(0, 4) === todayKst().slice(0, 4) ? monthDay(date) : `${date.slice(0, 4)}년 ${monthDay(date)}`
}

/** 2026-12 → 12월, 올해가 아니면 2025년 12월 */
export function monthLabel(month: string): string {
  const text = `${Number(month.slice(5, 7))}월`
  return month.slice(0, 4) === todayKst().slice(0, 4) ? text : `${month.slice(0, 4)}년 ${text}`
}

/** 12.34 → 12.3% */
export function percent(value: number): string {
  return `${value < 0 ? '−' : ''}${Math.abs(value).toFixed(1)}%`
}

/** 소수점은 있는 만큼만 (최대 6자리) */
export function quantity(value: number): string {
  return value.toLocaleString('ko-KR', { maximumFractionDigits: 6 })
}

/** 손익 글자색. 투자 손익과 순자산 증감에만 씁니다. */
export function gainColor(value: number): string {
  return value > 0 ? 'text-rise' : value < 0 ? 'text-fall' : 'text-t2'
}

const dateTime = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' })

/** 서버가 준 시각 → 오늘 18:54, 12월 7일 09:05 */
export function timeLabel(timestamp: string): string {
  const [date, time] = dateTime.format(new Date(timestamp)).split(' ')
  return `${dayLabel(date)} ${time}`
}

export function isOlderThan(timestamp: string, days: number): boolean {
  return Date.now() - Date.parse(timestamp) > days * 86_400_000
}

/** 그래프 눈금용 짧은 금액: 1.55억, 3,200만, −120만 */
export function compactWon(value: number): string {
  const sign = value < 0 ? '−' : ''
  const n = Math.abs(value)
  if (n >= 1e8) return `${sign}${(n / 1e8).toFixed(n >= 1e9 ? 1 : 2).replace(/\.?0+$/, '')}억`
  if (n >= 1e4) return `${sign}${Math.round(n / 1e4).toLocaleString('ko-KR')}만`
  return `${sign}${Math.round(n).toLocaleString('ko-KR')}`
}

/** 2026-07-01 → 7월, 해가 다르면 2025년 12월 */
export function shortMonth(month: string): string {
  const label = `${Number(month.slice(5, 7))}월`
  return month.slice(0, 4) === todayKst().slice(0, 4) ? label : `${month.slice(2, 4)}년 ${label}`
}
