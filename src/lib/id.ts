/**
 * 새 내역의 id. 입력 화면이 열릴 때 한 번 만들어 두면 저장 버튼을 두 번 눌러도 1건만 저장됩니다.
 * crypto.randomUUID 는 https 와 localhost 에서만 되므로, 폰에서 http://192.168.x.x 로 볼 때를 대비합니다.
 */
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
