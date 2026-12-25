import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Picture } from './Picture'
import { Profile } from './Profile'
import { brewer, CLASSICS, clock, DRINKS, DRIPPERS, grams, inDripper, METHOD, RECIPES, recipesFor, type Recipe } from '../recipes'
import { dripper } from '../drippers'
import { handleOf } from '../people'
import { useCentred } from '../useCentred'

// The famous ones first; the standard ones close the row.
const ALL: Recipe[] = [...CLASSICS, ...RECIPES.filter((r) => !r.drink), ...DRINKS]
export const COUNT = ALL.length
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const INDEX = new Map(ALL.map((r) => [r.id, plain([r.name, r.aka, r.by ?? 'standard', r.by && handleOf(r.by), r.note, METHOD[r.method].name, r.dripper && dripper(r.dripper).name, r.drink?.adds.map((a) => a.name).join(' '), r.grind, r.temp, r.source?.name].join(' '))]))

/** Whether some word begins with this one, so "da" does not find "standard". */
const starts = (text: string, w: string) => text.startsWith(w) || [' ', '-', '@', '.', '(', ':'].some((c) => text.includes(c + w))
/** Every recipe that has all the words, best match first. Null when nothing was typed. */
export function search(query: string): Recipe[] | null {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return null
  const phrase = words.join(' ')
  const exact = (r: Recipe) => Number(INDEX.get(r.id)!.includes(phrase))
  const hits = ALL.filter((r) => words.every((w) => starts(INDEX.get(r.id)!, w))).sort((a, b) => exact(b) - exact(a))
  if (hits.length) return hits
  // A dripper that only borrows recipes: show those, set up for it.
  const own = DRIPPERS.find((d) => plain(d.name).includes(phrase))
  return own ? recipesFor(own.id).map((r) => inDripper(r, own.id)) : []
}

type Props = { recipes: Recipe[]; /** The open recipe, in the dripper it is set up for. */ value: Recipe; onPick: (r: Recipe) => void; label: string; heading: string; /** Results come from every brewer, so each card says which. */ mixed?: boolean }

/** The recipes to choose from, side by side. The chosen one opens right below. */
export function RecipeRow({ recipes, value, onPick, label, heading, mixed }: Props) {
  const row = useCentred<HTMLDivElement>(`${value.id} ${value.dripper}`)
  const [more, setMore] = useState(false)
  // Arrows only when there is something to scroll to.
  useEffect(() => {
    const el = row.current
    if (!el) return
    const look = () => setMore(el.scrollWidth > el.clientWidth + 4)
    look()
    const ro = new ResizeObserver(look)
    ro.observe(el)
    return () => ro.disconnect()
  }, [row, recipes.length])
  const slide = (way: 1 | -1) => row.current!.scrollBy({ left: way * row.current!.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <div className="mt-6">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h3 className="font-sans text-lg font-semibold" role="status">{heading}</h3>
        {more && (
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" className="round" aria-label="Earlier recipes" onClick={() => slide(-1)}><ArrowLeft size={18} /></button>
            <button type="button" className="round" aria-label="More recipes" onClick={() => slide(1)}><ArrowRight size={18} /></button>
          </div>
        )}
      </div>
      <div ref={row} role="radiogroup" aria-label={label} className="relative -mx-5 mt-1.5 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8">
        {recipes.map((r) => {
          const on = r.id === value.id && r.dripper === value.dripper
          return (
            <label key={r.id} data-on={on || undefined} className={`relative flex w-60 shrink-0 cursor-pointer snap-start flex-col rounded-2xl p-4 leading-snug transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${on ? 'bg-marigold' : 'bg-sand/60 hover:bg-butter'}`}>
              <input type="radio" name="recipe" className="sr-only" checked={on} onChange={() => onPick(r)} />
              <span className={`font-display text-[1.4rem] leading-[1.1] ${mixed || r.drink ? 'pr-14' : ''}`}>{r.name}</span>
              {r.aka && <span lang="vi" className="mt-1 text-[.95rem]">{r.aka}</span>}
              {(r.by || !r.source) && <span className={`mt-1 font-semibold ${mixed || r.drink ? 'pr-14' : ''}`}>{r.by ?? 'Standard'}</span>}
              {mixed && <span className="pr-14 text-[.95rem]">{brewer(r)}</span>}
              {(mixed || r.drink) && <Picture recipe={r} className="absolute right-3 top-3 h-14 w-12" />}
              <span className={`mb-3 mt-1 text-[.95rem] ${r.drink && !mixed ? 'pr-14' : ''}`}>{r.note}</span>
              <span className="mt-auto block">
                {r.total > 0 && <Profile recipe={r} className={`h-8 w-full border-b-2 border-ink ${on ? '[&>path:first-child]:fill-milk' : ''}`} />}
                <span className="mt-1.5 flex justify-between gap-3 text-[.95rem] font-medium tabular-nums"><span>{grams(r.amount.start / r.ratio.start)} g to {r.amount.start} g</span><span>{r.total ? clock(r.total) : r.drink ? `${r.drink.cup} ml cup` : r.time}</span></span>
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
