import { useRef, useState } from 'react'

type Props = {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (n: number) => void
  className?: string
  /** For numbers with their own notation, such as a grinder's dial. */
  /** Report only once typing is finished, for numbers that move others with them. */
  late?: boolean
  notation?: { show: (n: number) => string; parse: (s: string) => number }
}

const decimal = {
  show: (n: number) => String(Math.round(n * 10) / 10),
  parse: (s: string) => (s.trim() ? Number(s.replace(',', '.')) : NaN),
}

/** A number you can tap and type over, without it turning into a different-looking field. */
export function NumberBox({ label, value, min, max, unit = 'g', onChange, className = '', notation = decimal, late = false }: Props) {
  const { show, parse } = notation
  const [draft, setDraft] = useState<string | null>(null)
  const [hint, setHint] = useState(false)
  const before = useRef(value)
  const text = draft ?? show(value)
  const lo = Math.ceil(min * 10) / 10
  const hi = Math.floor(max * 10) / 10
  const fits = (n: number) => n >= lo && n <= hi

  return (
    <span className={`relative inline-flex items-baseline ${text.includes('+') ? 'plus' : ''}`}>
      <span className="inline-grid">
      {/* Same text, unseen, so the box is exactly as wide as the number. */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-pre border-b-2 leading-[1.1]">{text || '0'}</span>
      <input
        type="text"
        size={1}
        inputMode={show(hi).includes('+') ? 'text' : 'decimal'}
        enterKeyHint="done"
        autoComplete="off"
        aria-label={`${label}, tap to type`}
        value={text}
        onFocus={(e) => {
          before.current = value
          setHint(false)
          setDraft(show(value))
          const el = e.currentTarget
          requestAnimationFrame(() => el.setSelectionRange(0, el.value.length))
        }}
        onChange={(e) => {
          const next = e.target.value.replace(/[^\d.,+]/g, '').slice(0, 6)
          setDraft(next)
          const n = parse(next)
          if (fits(n) && !late) onChange(n)
          setHint(n > hi)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') {
            if (!late) onChange(before.current)
            setDraft(show(before.current))
          }
        }}
        onBlur={() => {
          const n = parse(draft ?? '')
          // Out of range settles on the nearest number we can work with, and says so.
          if (Number.isFinite(n) && !fits(n)) {
            onChange(Math.min(hi, Math.max(lo, n)))
            setHint(true)
            setTimeout(() => setHint(false), 3500)
          } else {
            if (late && Number.isFinite(n) && show(n) !== show(value)) onChange(n)
            setHint(false)
          }
          setDraft(null)
        }}
        className={`number-box col-start-1 row-start-1 w-0 min-w-full ${className}`}
      />
      </span>
      {unit && <span className="ml-1 text-[.45em]">{unit}</span>}
      <span role="status" className="absolute left-0 top-full z-10 whitespace-nowrap">
        {hint && <span className="mt-1 block rounded-lg bg-ink px-2.5 py-1 font-sans text-sm font-medium text-milk">{show(lo)} to {show(hi)} {unit}</span>}
      </span>
    </span>
  )
}
