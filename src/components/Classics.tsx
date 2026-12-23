import { ArrowUpRight, Play } from 'lucide-react'
import { Brewer } from './Brewer'
import { Profile } from './Profile'
import { SectionHead } from './SectionHead'
import { brewAt, CLASSICS, clock, grams } from '../recipes'
import type { Bench } from '../useSetup'

/** Recipes other people made famous. Choosing one puts it on the bench above. */
export function Classics({ bench }: { bench: Bench }) {
  const choose = (id: string) => {
    bench.update({ method: id })
    requestAnimationFrame(() => document.getElementById('recipe')?.scrollIntoView())
  }
  return (
    <section id="recipes" className="bg-river py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead title="Borrow a famous one" sub="The recipes everyone talks about, timed and scaled to your cup. Pick one and we will talk you through it." />
        <ul className="mt-10 grid gap-x-10 sm:mt-14 lg:grid-cols-2">
          {CLASSICS.map((r) => (
            <li key={r.id} className="grid grid-cols-[4.5rem_1fr] gap-x-4 border-t border-ink/25 py-6 sm:grid-cols-[6.5rem_1fr] sm:gap-x-6">
              <Brewer bare method={r.method} flipped={r.method === 'aeropress'} state={brewAt(r, r.ratio.start, r.total * (r.method === 'aeropress' ? 0.92 : 0.6))} className="h-24 w-auto justify-self-center sm:h-36" />
              <div className="min-w-0">
                <p className="font-semibold">{r.by}</p>
                <h3 className="text-[1.7rem] leading-tight sm:text-4xl">{r.name}</h3>
                <p className="mt-1.5 leading-snug">{r.note}</p>
              </div>
              <div className="col-span-2 mt-4 sm:col-span-1 sm:col-start-2">
                <Profile recipe={r} className="h-14 w-full border-b-2 border-ink" />
                <p className="mt-2 flex justify-between gap-3 text-[.95rem] font-medium tabular-nums">
                  <span>{grams(r.amount.start / r.ratio.start)} g coffee, {r.amount.start} g water</span>
                  <span>{clock(r.total)}</span>
                </p>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <button type="button" className="btn btn-ink !min-h-11 !px-5" onClick={() => choose(r.id)}><Play size={16} fill="currentColor" /> Use this<span className="sr-only"> recipe: {r.name} by {r.by}</span></button>
                  <a href={r.source!.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1 text-[.95rem] font-medium underline underline-offset-4">From {r.source!.name}<ArrowUpRight size={16} /></a>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-[68ch] leading-relaxed">Amounts and times follow the linked sources. The wording is ours, and none of these people are connected with Brewsome.</p>
      </div>
    </section>
  )
}
