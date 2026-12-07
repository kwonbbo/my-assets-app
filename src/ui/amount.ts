export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00' | '.' | 'back'

interface Limits {
  digits: number // 정수 자릿수
  decimals: number // 소수 자릿수. 원화는 0
}

/** 키패드를 하나 누른 뒤의 값. 빈 문자열은 아직 안 누른 상태 */
export function pressKey(value: string, key: Key, { digits, decimals }: Limits): string {
  if (key === 'back') return value.slice(0, -1)
  if (key === '.') return decimals === 0 || value.includes('.') ? value : `${value || '0'}.`

  const next = `${value}${key}`
  const [whole, fraction] = next.split('.')
  if (fraction !== undefined) return fraction.length > decimals ? value : next
  const trimmed = whole.replace(/^0+(?=\d)/, '')
  return trimmed.length > digits ? value : trimmed
}

/** '1234.5' → '1,234.5' */
export function groupDigits(value: string): string {
  const [whole, fraction] = value.split('.')
  const grouped = Number(whole).toLocaleString('en-US')
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}
