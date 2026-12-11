import { ChevronDown, ChevronUp } from 'lucide-react'
import type { ReactNode } from 'react'
import type { TagColor } from '../types/database.types'

/* 설정 화면에서 같이 쓰는 입력 부품 */

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
  inputMode?: 'text' | 'numeric'
  autoFocus?: boolean
}

/** 이름 같은 한 줄 입력 */
export function TextField({ label, value, onChange, placeholder, maxLength = 20, inputMode = 'text', autoFocus }: TextFieldProps) {
  return (
    <label className="block">
      <span className="text-caption text-t3">{label}</span>
      <input
        aria-label={label}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        autoFocus={autoFocus}
        enterKeyHint="done"
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 min-h-touch w-full rounded-field bg-field px-4 text-body"
      />
    </label>
  )
}

/** 편집 모드에서 한 칸 위·아래로 */
export function MoveButtons({ label, onUp, onDown, busy }: { label: string; onUp?: () => void; onDown?: () => void; busy: boolean }) {
  const style = 'grid size-touch place-items-center rounded-field text-t2 active:bg-field disabled:opacity-30'
  return (
    <span className="-mr-2 flex shrink-0">
      <button type="button" aria-label={`${label} 위로`} disabled={!onUp || busy} onClick={onUp} className={style}>
        <ChevronUp aria-hidden size={22} />
      </button>
      <button type="button" aria-label={`${label} 아래로`} disabled={!onDown || busy} onClick={onDown} className={style}>
        <ChevronDown aria-hidden size={22} />
      </button>
    </span>
  )
}

/** 시트 안의 동작 한 줄 (숨기기, 합치기 …) */
export function ActionRow({ children, onClick, tone = 'normal', disabled }: { children: ReactNode; onClick: () => void; tone?: 'normal' | 'danger' | 'primary'; disabled?: boolean }) {
  const color = tone === 'danger' ? 'text-rise' : tone === 'primary' ? 'text-primary-text' : 'text-t1'
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`flex min-h-row w-full items-center border-t border-line text-left font-semibold disabled:opacity-40 ${color}`}>
      {children}
    </button>
  )
}

/** 고르기 목록 (합칠 곳, 옮길 대분류 …) */
export function PickList({ items, onPick }: { items: { id: string; label: string; caption?: string }[]; onPick: (id: string) => void }) {
  if (items.length === 0) return <p className="py-6 text-center text-sub text-t3">고를 수 있는 항목이 없어요</p>
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => onPick(item.id)} className="flex min-h-row w-full flex-col justify-center border-t border-line text-left first:border-0">
            <span>{item.label}</span>
            {item.caption && <span className="text-caption text-t3">{item.caption}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

/** 되돌릴 수 없는 일 확인 */
export function Confirm({ children, confirmLabel, busy, danger, onConfirm, onCancel }: {
  children: ReactNode
  confirmLabel: string
  busy: boolean
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <>
      <div className="py-4 text-t2">{children}</div>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="h-button flex-1 rounded-button bg-field font-semibold text-t2">
          취소
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={`h-button flex-1 rounded-button font-semibold ${danger ? 'bg-rise-weak text-rise' : 'bg-primary text-on-primary active:bg-primary-press'}`}
        >
          {busy ? '처리 중…' : confirmLabel}
        </button>
      </div>
    </>
  )
}

export function PrimaryButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" data-primary disabled={disabled} onClick={onClick} className="h-button w-full rounded-button bg-primary font-semibold text-on-primary active:bg-primary-press disabled:opacity-40">
      {children}
    </button>
  )
}

/** 편집 ↔ 완료 (헤더 오른쪽) */
export function EditToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} className="-mr-2 min-h-touch px-2 text-sub font-semibold text-primary-text">
      {on ? '완료' : '편집'}
    </button>
  )
}

/** 숨김 표시 */
export function HiddenBadge() {
  return <span className="ml-2 rounded-badge bg-field px-1.5 py-0.5 text-caption text-t3">숨김</span>
}

const TAG_DOT: Record<TagColor, string> = {
  gray: 'bg-t3',
  blue: 'bg-primary',
  green: 'bg-income',
  orange: 'bg-warn',
  red: 'bg-rise',
  purple: 'bg-asset-property',
}

/** 회고 태그 색 점. 색만으로 구분하지 않도록 항상 이름과 함께 씁니다. */
export function TagDot({ color, size = 10 }: { color: TagColor; size?: number }) {
  return <span aria-hidden className={`inline-block shrink-0 rounded-full ${TAG_DOT[color]}`} style={{ width: size, height: size }} />
}

export const TAG_COLOR_NAME: Record<TagColor, string> = {
  gray: '회색',
  blue: '파랑',
  green: '초록',
  orange: '주황',
  red: '빨강',
  purple: '보라',
}

/** '위로' = 앞 칸과 자리 바꾸기. 새 순서를 돌려줍니다. */
export function moved<T>(list: T[], index: number, by: -1 | 1): T[] {
  const next = [...list]
  const target = index + by
  if (target < 0 || target >= next.length) return next
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}
