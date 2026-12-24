import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Play, Search } from 'lucide-react'
import { Brewer } from './Brewer'
import { Profile } from './Profile'
import { Shoutout } from './Shoutout'
import { SectionHead } from './SectionHead'
import { brewAt, CLASSICS, clock, grams, RECIPES, type MethodId, type Recipe } from '../recipes'
import { handleOf, PEOPLE, type Person } from '../people'
import { useCentred } from '../useCentred'
import type { Bench } from '../useSetup'

// The famous ones first; ours close the row.
const ALL: Recipe[] = [...CLASSICS, ...RECIPES]
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const methodName = (id: MethodId) => RECIPES.find((r) => r.method === id)!.name
const INDEX = new Map(ALL.map((r) => [r.id, plain([r.name, r.aka, r.by ?? 'brewsome house our', r.by && handleOf(r.by), r.note, methodName(r.method), r.grind, r.temp, r.source?.name].join(' '))]))

/** All recipes in one row: follows the brewer chosen above, or searches everything. */
export function Recipes({ bench }: { bench: Bench }) {
  const method = bench.recipe.method
  // A choice made here lasts until the brewer above changes.
  const [pick, setPick] = useState<{ under: MethodId; show: MethodId | 'all' } | null>(null)
  const [query, setQuery] = useState('')
  const row = useRef<HTMLUListElement>(null)
  const show = pick?.under === method ? pick.show : method
  const words = plain(query).split(/\s+/).filter(Boolean)
  const chips = useCentred<HTMLDivElement>(show)
  const phrase = words.join(' ')
  const exact = (r: Recipe) => Number(INDEX.get(r.id)!.includes(phrase))
  // With nothing typed every recipe scores the same, so the order stays put.
  const found: Recipe[] = ALL.filter((r) => (words.length ? words.every((w) => INDEX.get(r.id)!.includes(w)) : show === 'all' || r.method === show)).sort((a, b) => exact(b) - exact(a))

  const choose = (id: string) => {
    bench.update({ method: id })
    requestAnimationFrame(() => document.getElementById('recipe')?.scrollIntoView())
  }
  const slide = (way: 1 | -1) => row.current!.scrollBy({ left: way * row.current!.clientWidth * 0.8, behavior: 'smooth' })
  const filter = (next: MethodId | 'all') => {
    setPick({ under: method, show: next })
    setQuery('')
  }

  return (
    <section id="recipes" className="overflow-hidden bg-river py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <SectionHead title="Find your recipe" sub="Famous ones and ours, timed and scaled to your cup. Pick one and we will talk you through it." />
          <label className="relative block w-full sm:w-80">
            <span className="sr-only">Search all recipes</span>
            <Search size={19} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2" />
            <input type="search" className="field !pl-11 font-medium" placeholder="Search recipes or people" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
        <div ref={chips} role="group" aria-label="Show recipes for" className="relative -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-1">
          {[...RECIPES.map((r) => [r.method, r.name] as const), ['all', 'All'] as const].map(([id, name]) => {
            const on = !words.length && show === id
            return <button key={id} type="button" data-on={on || undefined} aria-pressed={on} onClick={() => filter(id)} className={`min-h-11 shrink-0 cursor-pointer rounded-xl px-4 font-semibold transition-colors ${on ? 'bg-ink text-milk' : 'bg-milk/70 hover:bg-butter'}`}>{name}</button>
          })}
        </div>
        <div className="mt-5 flex min-h-11 items-center justify-between gap-4">
          <p role="status">{found.length ? `${found.length} recipe${found.length === 1 ? '' : 's'}${words.length ? ' found' : ''}` : 'Nothing matches that.'}</p>
          {found.length > 1 && (
            <div className="hidden gap-2 sm:flex">
              <button type="button" className="round" aria-label="Earlier recipes" onClick={() => slide(-1)}><ArrowLeft size={18} /></button>
              <button type="button" className="round" aria-label="More recipes" onClick={() => slide(1)}><ArrowRight size={18} /></button>
            </div>
          )}
        </div>
        {found.length ? (
          <ul ref={row} aria-label="Recipes" key={words.length ? query : show} className="-mx-5 mt-2 flex snap-x scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8">
            {found.map((r) => (
              <li key={r.id} className={`relative flex w-[17.5rem] shrink-0 snap-start flex-col rounded-2xl p-5 ${r.id === bench.recipe.id ? 'bg-butter' : 'bg-milk'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{r.by ?? 'Our recipe'}</p>
                    <h3 className="mt-0.5 text-[1.6rem] leading-[1.1]">{r.name}</h3>
                    {r.aka && <p lang="vi" className="mt-1 text-[.95rem] leading-snug">{r.aka}</p>}
                  </div>
                  <Brewer bare milk={r.milk} method={r.method} flipped={r.method === 'aeropress' && !!r.by} state={brewAt(r, r.ratio.start, r.total ? r.total * (r.method === 'aeropress' ? 0.92 : 0.6) : 1)} className="h-20 w-auto shrink-0" />
                </div>
                {r.by && <Shoutout to={r.by} className="text-[.95rem]" />}
                <p className={`leading-snug ${r.by ? '' : 'mt-2'}`}>{r.note}</p>
                <div className="mt-auto pt-4">
                  {r.total > 0 && <Profile recipe={r} className="h-11 w-full border-b-2 border-ink" />}
                  <p className="mt-2 flex justify-between gap-3 text-[.95rem] font-medium tabular-nums"><span>{grams(r.amount.start / r.ratio.start)} g to {r.amount.start} g</span><span>{r.total ? clock(r.total) : r.time}</span></p>
                  <button type="button" className="btn btn-ink mt-3 w-full !min-h-11" onClick={() => choose(r.id)}><Play size={16} fill="currentColor" /> {r.id === bench.recipe.id ? 'On your bench' : 'Use this'}<span className="sr-only"> recipe: {r.name}{r.by && ` by ${r.by}`}</span></button>
                  {r.source ? <a href={r.source.url} target="_blank" rel="noopener" className="mt-1 inline-flex min-h-11 items-center gap-1 text-[.95rem] font-medium underline underline-offset-4">From {r.source.name}<ArrowUpRight size={16} /></a> : <p className="mt-1 flex min-h-11 items-center text-[.95rem]">From the Brewsome kitchen</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <button type="button" className="btn btn-line mt-2" onClick={() => filter('all')}>Show all recipes</button>
        )}
        <div className="mt-4 border-t border-ink/20 pt-4">
          <h3 className="text-2xl">Recipe shout-outs</h3>
          <ul className="-mx-5 flex gap-x-6 overflow-x-auto whitespace-nowrap px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {(Object.keys(PEOPLE) as Person[]).map((p) => <li key={p}><Shoutout to={p} /></li>)}
          </ul>
        </div>
      </div>
    </section>
  )
}
