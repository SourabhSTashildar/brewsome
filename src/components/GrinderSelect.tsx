import { useBack } from '../useBack'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { CUSTOM, findGrinder, GRINDERS, type Grinder } from '../grinders'

type Props = { label: string; id: string; custom: number; onChange: (id: string, custom: number) => void }

const plain = (s: string) => s.normalize('NFD').replace(/[^a-z0-9 ]/gi, '').toLowerCase()
const KINDS = ['All', 'Hand', 'Electric'] as const

function Picker({ label, id, onPick, onClose }: { label: string; id: string; onPick: (id: string) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<(typeof KINDS)[number]>('All')
  const title = useId()
  useBack(onClose)

  useEffect(() => {
    const el = box.current!
    const before = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    el.showModal()
    // With a mouse, start typing at once. On a phone that would cover the list with a keyboard.
    el.querySelector<HTMLElement>(matchMedia('(pointer: fine)').matches ? 'input' : 'h2')!.focus()
    el.querySelector('[aria-pressed="true"][data-grinder]')?.scrollIntoView({ block: 'center' })
    return () => {
      document.documentElement.style.overflow = before
      el.close()
    }
  }, [])

  const brands = useMemo(() => {
    const words = plain(query).split(' ').filter(Boolean)
    const found = GRINDERS.filter((g) => {
      if (kind !== 'All' && g.electric !== (kind === 'Electric')) return false
      const name = plain(g.name)
      return words.every((w) => name.includes(w) || name.replaceAll(' ', '').includes(w))
    })
    const groups = new Map<string, Grinder[]>()
    for (const g of found) groups.set(g.brand, [...(groups.get(g.brand) ?? []), g])
    return [...groups]
  }, [query, kind])

  const option = (value: string, text: string, note?: string) => (
    <button
      key={value} type="button" data-grinder aria-pressed={value === id} onClick={() => onPick(value)}
      className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-4 py-2 text-left font-medium transition-colors ${value === id ? 'bg-marigold' : 'hover:bg-butter'}`}
    >
      <span>{text}</span>
      {value === id ? <Check size={18} aria-hidden="true" className="shrink-0" /> : note && <span className="shrink-0 text-sm font-normal">{note}</span>}
    </button>
  )

  return (
    <dialog
      ref={box}
      aria-labelledby={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-milk p-0 text-ink backdrop:bg-ink/45 sm:m-auto sm:h-[min(44rem,88dvh)] sm:w-[30rem] sm:rounded-3xl"
    >
      <div className="flex h-full flex-col">
        <div className="px-5 pt-[max(.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center justify-between">
            <h2 id={title} tabIndex={-1} className="text-3xl outline-none">{label}</h2>
            <button type="button" className="round" aria-label="Close" onClick={onClose}><X size={18} /></button>
          </div>
          <label className="relative mt-3 block">
            <span className="sr-only">Search grinders</span>
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text" inputMode="search" autoComplete="off" spellCheck={false} placeholder="Brand or model" value={query}
              onChange={(e) => setQuery(e.target.value)} className="field !pl-11 text-base"
            />
          </label>
          <div className="mt-3 flex gap-2 border-b border-ink/15 pb-3">
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={`min-h-11 rounded-xl px-4 font-semibold ${k === kind ? 'bg-ink text-milk' : 'bg-sand/60 hover:bg-butter'}`}>{k}</button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {brands.map(([brand, list]) => (
            <section key={brand} aria-label={brand}>
              <h3 className="sticky top-0 z-10 bg-milk px-4 pb-1.5 pt-4 !font-sans text-sm !font-bold">{brand}</h3>
              {list.map((g) => option(g.id, g.model, g.electric ? 'Electric' : undefined))}
            </section>
          ))}
          {!brands.length && <p className="px-4 pt-6 text-lg">We don't have that one yet.</p>}
          <div className="mt-4 border-t border-ink/15 pt-3">{option(CUSTOM, 'Another hand grinder', 'Set it yourself')}</div>
        </div>
      </div>
    </dialog>
  )
}

export function GrinderSelect({ label, id, custom, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const name = id === CUSTOM ? 'Another hand grinder' : findGrinder(id, custom)!.name
  const close = () => {
    setOpen(false)
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }))
  }
  return (
    <div className="min-w-0">
      <span className="block font-semibold">{label}</span>
      <button ref={opener} type="button" aria-haspopup="dialog" aria-label={`${label}: ${name}. Change`} onClick={() => setOpen(true)} className="field mt-2 flex cursor-pointer items-center justify-between gap-2 text-left font-medium">
        <span className="truncate">{name}</span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0" />
      </button>
      {open && <Picker label={label} id={id} onClose={close} onPick={(next) => { onChange(next, custom); close() }} />}
      {id === CUSTOM && (
        <label className="mt-3 block text-sm font-medium">
          Clicks from zero you use for pour over
          <input type="number" min={1} inputMode="numeric" value={custom || ''} onChange={(e) => onChange(id, Math.max(0, Number(e.target.value) || 0))} className="field mt-1.5 text-base" />
        </label>
      )}
    </div>
  )
}
