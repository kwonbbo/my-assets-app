interface Props<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** 둘 중 하나를 고르는 넓은 스위치 (내역 | 분석) */
export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-field bg-track p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-touch flex-1 rounded-badge text-sub text-t2 aria-pressed:bg-thumb aria-pressed:font-semibold aria-pressed:text-t1"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
