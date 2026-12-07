import type { DateString, MonthString } from '../types/database.types'
import { AppError } from './errors'

/** 'YYYY-MM' */
export type YearMonth = string

const kst = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' })

/** 한국 기준 오늘 'YYYY-MM-DD'. toISOString() 은 UTC 라서 오전 9시 전에 하루 밀립니다. */
export function todayKst(): DateString {
  return kst.format(new Date())
}

export function currentMonth(): YearMonth {
  return todayKst().slice(0, 7)
}

/** 2026-12 → 2026-12-01 (DB 의 month 컬럼 값) */
export function monthStart(month: YearMonth): MonthString {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new AppError('invalid', '월 형식이 올바르지 않아요.')
  return `${month}-01`
}

/** shiftMonth('2026-12', 1) → '2027-01' */
export function shiftMonth(month: YearMonth, by: number): YearMonth {
  const [year, mon] = monthStart(month).split('-').map(Number)
  return new Date(Date.UTC(year, mon - 1 + by, 1)).toISOString().slice(0, 7)
}

/** 실제로 있는 날짜인지 (2026-02-30 은 거부) */
export function assertDate(value: string): DateString {
  const time = Date.parse(`${value}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    throw new AppError('invalid', '날짜를 확인해 주세요.')
  }
  return value
}
