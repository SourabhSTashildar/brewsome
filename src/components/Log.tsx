import { Scene } from './Scene'
import { useState } from 'react'
import { Image, RotateCcw, Trash2 } from 'lucide-react'
import { Parallax } from './Parallax'
import { SectionHead } from './SectionHead'
import { asset, FEED } from '../data'
import { grams } from '../recipes'
import { recipeOf } from '../own'
import { roastName } from '../roast'
import type { Bench, Entry } from '../useSetup'

const DJANGO = FEED.find((p) => p.img === 'img-08.jpg')

/** Every brew that was recorded, ready to be brewed again. */
export function Log({ bench, onPostcard }: { bench: Bench; onPostcard: (e: Entry) => void }) {
  const { diary, removeEntry, redo } = bench
  const [all, setAll] = useState(false)
  const again = (e: Entry) => {
    redo(e)
    requestAnimationFrame(() => document.getElementById('recipe')?.scrollIntoView())
  }
  return (
    <section id="log" className="relative isolate overflow-hidden bg-sand py-16 sm:py-24">
      <Scene kind="crema" />
      <div className="mx-auto grid max-w-7xl items-start gap-x-16 px-5 sm:px-8 lg:grid-cols-[1fr_14rem]">
        <div>
          <SectionHead title="Your brew log" sub={diary.length ? 'What you brewed, how it tasted and what to change.' : 'Make a recipe, say how it tasted, and it is saved here with what to change next time.'} />
          {!diary.length && <a href="#brew" className="btn btn-ink mt-7">Start a brew</a>}
          <ul className="mt-8">
            {(all ? diary : diary.slice(0, 3)).map((e) => {
              const name = recipeOf(e).name
              return (
                <li key={e.id} className="border-t border-ink/20 py-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="text-2xl [overflow-wrap:anywhere] sm:text-3xl">{name}{e.verdict && <span className="ml-3 inline-block rounded-lg bg-marigold px-2.5 py-1 align-middle font-sans text-sm font-semibold">{e.verdict}</span>}</h3>
                      <p className="mt-1 text-[.95rem]">{[new Date(e.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }), e.bean, e.roast && roastName(e.roast)].filter(Boolean).join(', ')}</p>
                    </div>
                    <span className="flex shrink-0 gap-2">
                      <button type="button" className="round" aria-label={`Delete ${name} entry`} onClick={() => confirm('Delete this brew from your log?') && removeEntry(e.id)}><Trash2 size={17} /></button>
                    </span>
                  </div>
                  <p className="mt-2">{grams(e.coffee)} g to {Math.round(e.amount)} g{e.clicks !== null && `, ${e.setting ?? `${e.clicks} clicks`} on ${e.grinder}`}{e.heat && e.heat !== 'Cold' && `, ${e.heat}`}</p>
                  {e.notes && <p className="mt-1">Tasted {e.notes.join(', ').toLowerCase()}.</p>}
                  {e.advice && <p className="mt-1"><strong className="font-semibold">Next time:</strong> {e.advice.join(' ')}</p>}
                  <p className="mt-1 flex flex-wrap gap-x-6">
                    <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold underline underline-offset-4" onClick={() => again(e)}><RotateCcw size={16} /> Brew it again<span className="sr-only">: {name}</span></button>
                    <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold underline underline-offset-4" onClick={() => onPostcard(e)}><Image size={16} /> Make a postcard<span className="sr-only"> of {name}</span></button>
                  </p>
                </li>
              )
            })}
          </ul>
          {diary.length > 3 && <button type="button" className="min-h-11 cursor-pointer font-semibold underline underline-offset-4" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${diary.length}`}</button>}
        </div>
        {DJANGO && (
          <Parallax speed={0.12} className="hidden lg:block">
            <a href={DJANGO.url} target="_blank" rel="noopener" className="block rotate-3 rounded-2xl bg-milk p-2.5 shadow-xl shadow-ink/20 transition-transform hover:rotate-0">
              <img src={asset(DJANGO.img)} width="360" height="640" loading="lazy" alt="Django, a curly brown dog, standing on a Goan beach and inspecting a coffee dripper" className="rounded-lg" />
              <span className="block px-1 pb-1 pt-3 text-center font-semibold">Django the Judge, on duty</span>
            </a>
          </Parallax>
        )}
      </div>
    </section>
  )
}
