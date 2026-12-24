import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight, AtSign, History, UserRound, X } from 'lucide-react'
import { forgetHandle, guesses, isHandle, profileUrl, recentHandles, tidyHandle } from './handle'

type Row = { value: string; note: string; kind: 'recent' | 'handle' | 'name' }
const ICON = { recent: History, handle: AtSign, name: UserRound }

/** Who the card is from. Suggests as you type, from this device only. */
export function FromField({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(-1)
  const [recent, setRecent] = useState(recentHandles)
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()

  const typed = tidyHandle(value)
  const bare = typed.replace(/^@/, '').toLowerCase()
  const rows: Row[] = recent.filter((r) => r.toLowerCase().includes(bare)).slice(0, 4).map((r) => ({ value: r, note: 'Used before', kind: 'recent' }))
  const push = (v: string, note: string, kind: Row['kind']) => {
    if (!rows.some((r) => r.value.toLowerCase() === v.toLowerCase())) rows.push({ value: v, note, kind })
  }
  if (typed) {
    guesses(value).forEach((g) => push(g, 'As an Instagram handle', 'handle'))
    if (!typed.startsWith('@')) push(typed, 'Just a name', 'name')
  }
  const show = open && rows.length > 0
  // Bring the whole list into view: on a phone it would open behind the buttons.
  useEffect(() => {
    if (show) box.current!.scrollIntoView({ block: innerWidth < 1024 ? 'start' : 'nearest' })
  }, [show, rows.length])
  const pick = (v: string) => {
    onChange(v)
    setOpen(false)
    setAt(-1)
  }
  const wrong = !open && typed.startsWith('@') && !isHandle(typed)

  return (
    <div
      ref={box}
      className="scroll-mt-3"
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return
        setOpen(false)
        setAt(-1)
        if (typed !== value) onChange(typed)
      }}
    >
      <label htmlFor={`${id}-in`} className="block font-semibold">From</label>
      <input
        ref={input} id={`${id}-in`} className="field mt-2 font-medium" maxLength={120} placeholder="Your name or @handle" value={value}
        role="combobox" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list" aria-describedby={`${id}-help`}
        aria-activedescendant={show && at >= 0 ? `${id}-${at}` : undefined}
        autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="done"
        onFocus={() => { setRecent(recentHandles()); setOpen(true) }}
        onChange={(e) => {
          // A pasted profile link becomes a handle straight away.
          const next = /instagr/i.test(e.target.value) ? tidyHandle(e.target.value) : e.target.value
          onChange(/instagr/i.test(next) ? next : Array.from(next).slice(0, 31).join(''))
          setOpen(true)
          setAt(-1)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setOpen(true)
            setAt((n) => (n + (e.key === 'ArrowDown' ? 1 : n < 0 ? 0 : -1) + rows.length) % Math.max(1, rows.length))
          } else if (e.key === 'Enter') {
            e.preventDefault()
            if (show && at >= 0) pick(rows[at].value)
            else input.current!.blur()
          } else if (e.key === 'Escape' && show) {
            // Close the list, not the whole postcard.
            e.preventDefault()
            e.stopPropagation()
            setOpen(false)
          }
        }}
      />
      {show && (
        <ul id={`${id}-list`} role="listbox" aria-label="Suggestions" className="mt-1.5 overflow-hidden rounded-xl border border-ink/20 bg-milk">
          {rows.map((r, i) => {
            const Icon = ICON[r.kind]
            return (
              <li key={r.value} className={`flex items-center ${i === at ? 'bg-butter' : 'hover:bg-butter/60'}`}>
                {/* Kept from taking focus, so the phone keyboard does not jump. */}
                <div id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(r.value)} className="flex min-h-13 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sand"><Icon size={17} aria-hidden="true" /></span>
                  <span className="min-w-0 leading-tight"><span className="block truncate font-semibold">{r.value}</span><span className="text-sm">{r.note}</span></span>
                </div>
                {r.kind === 'recent' && (
                  <button type="button" tabIndex={-1} aria-label={`Forget ${r.value}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { forgetHandle(r.value); setRecent(recentHandles()) }} className="grid size-11 shrink-0 cursor-pointer place-items-center"><X size={16} /></button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div id={`${id}-help`} className="text-[.95rem]">
        {wrong && <p className="mt-2">Instagram handles only use letters, numbers, dots and underscores.</p>}
        {!show && isHandle(typed) && (
          <a href={profileUrl(typed)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4">Check {typed} on Instagram <ArrowUpRight size={16} aria-hidden="true" /></a>
        )}
      </div>
    </div>
  )
}
