import { lazy, Suspense, useState } from 'react'
import { Check, Image, NotebookPen, Pencil, Play, Share2 } from 'lucide-react'
import { Brewer } from './Brewer'
import { GrinderSelect } from './GrinderSelect'
import { RoastPicker } from './RoastPicker'
import { NumberBox } from './NumberBox'
import { SectionHead } from './SectionHead'
import { Shoutout } from './Shoutout'
import { Stepper } from './Stepper'
import { brewAt, CLASSICS, clock, DOSE, grams, one, pourTarget, RECIPES, typed, withRatio, type MethodId, type Recipe } from '../recipes'
import { microns, reading, spoken, steps, turns, typedReading, unit } from '../grinders'
import { useCentred } from '../useCentred'
import type { Bench as BenchState, Entry } from '../useSetup'

const BrewAlong = lazy(() => import('./BrewAlong').then((m) => ({ default: m.BrewAlong })))

// A flattering moment of each brew for its picker card.
const POSE: Record<MethodId, number> = { 'pour-over': 95, aeropress: 60, 'french-press': 120, filter: 500, phin: 190, espresso: 20, 'cold-brew': 1 }

function strength(r: Recipe, ratio: number) {
  if (Math.abs(ratio - r.ratio.start) < 0.01) return r.by ? 'As written' : 'Our usual'
  return ratio < r.ratio.start ? 'Stronger' : 'Lighter'
}

function readyAt(hours: number) {
  return new Date(Date.now() + hours * 3600_000).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' })
}

function ShareButton({ bench }: { bench: BenchState }) {
  const [said, setSaid] = useState('')
  const { recipe: r, tweak } = bench
  const share = async () => {
    const url = new URL(location.href)
    url.search = new URLSearchParams({ brew: r.id, amount: String(one(tweak.amount)), ratio: String(Math.round(tweak.ratio * 100) / 100), ...(bench.roast && { roast: bench.roast }) }).toString()
    url.hash = 'brew'
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: `${r.name} on Brewsome`, url: url.href })
        return
      }
      await navigator.clipboard.writeText(url.href)
      setSaid('Link copied')
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setSaid('Could not copy')
    }
    setTimeout(() => setSaid(''), 2500)
  }
  return (
    <button type="button" className="btn btn-line" onClick={share}>
      {said === 'Link copied' ? <Check size={18} /> : <Share2 size={18} />}
      <span aria-live="polite">{said || 'Share link'}</span>
    </button>
  )
}

export function Bench({ bench, onPostcard }: { bench: BenchState; onPostcard: (e?: Entry) => void }) {
  const { recipe: r, tweak, setTweak, update, coffee, clicks, grinder, setup } = bench
  const [brewing, setBrewing] = useState<'guide' | 'record' | null>(null)
  const espresso = r.method === 'espresso'
  const versions = [RECIPES.find((x) => x.id === r.method)!, ...CLASSICS.filter((x) => x.method === r.method)]
  const range = typed(r)
  const picker = useCentred<HTMLDivElement>(r.method)
  const authors = useCentred<HTMLDivElement>(r.id)

  return (
    <section id="brew" className="bg-milk pt-16 sm:pt-28 lg:pb-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead title="What are we brewing?" sub="Starting points, not commandments. Taste, then tweak." />

        <div ref={picker} role="radiogroup" aria-label="Brew method" className="relative -mx-5 mt-8 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:-mx-8 sm:mt-12 sm:gap-3 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
          {RECIPES.map((m) => {
            const on = m.method === r.method
            return (
              <label key={m.id} data-on={on || undefined} className={`group relative w-[6.9rem] shrink-0 cursor-pointer sm:w-40 lg:w-auto rounded-2xl px-2 pb-3 pt-4 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee sm:pb-4 sm:pt-6 ${on ? 'bg-marigold' : 'bg-sand/60 hover:bg-butter'}`}>
                <input type="radio" name="method" className="sr-only" checked={on} onChange={() => update({ method: m.id })} />
                <Brewer
                  method={m.method}
                  milk={m.milk}
                  state={brewAt(m, m.ratio.start, POSE[m.method])}
                  bare
                  className={`mx-auto h-24 w-auto max-w-full transition-transform duration-300 sm:h-40 ${on ? '' : 'group-hover:-translate-y-1.5'}`}
                />
                <span className="mt-3 block text-sm font-semibold leading-tight sm:text-base">{m.name}</span>
                <span className="mt-0.5 block text-sm leading-tight">{m.time}</span>
              </label>
            )
          })}
        </div>

        {versions.length > 1 && (
          <div ref={authors} role="radiogroup" aria-label="Whose recipe" className="relative -mx-5 mt-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {versions.map((v) => (
              <label key={v.id} data-on={v.id === r.id || undefined} className={`relative flex min-h-12 shrink-0 cursor-pointer snap-start flex-col justify-center rounded-xl px-4 py-1.5 leading-tight transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${v.id === r.id ? 'bg-ink text-milk' : 'bg-sand/60 hover:bg-butter'}`}>
                <input type="radio" name="recipe" className="sr-only" checked={v.id === r.id} onChange={() => update({ method: v.id })} />
                <span className="font-semibold">{v.by ?? 'Our recipe'}</span>
                <span className="text-sm">{v.by ? v.name : v.time}</span>
              </label>
            ))}
          </div>
        )}

        <div id="recipe" key={r.id} className="mt-10 scroll-mt-20 grid gap-12 sm:mt-14 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
          <div className="animate-rise">
            <h3 className="text-4xl sm:text-5xl">{r.name}</h3>
            {r.aka && <p lang="vi" className="mt-1 text-lg">{r.aka}</p>}
            {r.by && <p className="flex flex-wrap items-center gap-x-2 text-lg"><span className="font-semibold">by {r.by}</span> <Shoutout to={r.by} /></p>}
            <p className="mt-1 text-lg text-ink/80">{r.note} {bench.heatText} water, {r.time}.</p>

            <RoastPicker recipe={r} value={bench.roast} onChange={(roast) => update({ roast })} />

            <dl className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-butter p-4 sm:p-5">
                <dt className="flex items-center justify-between font-semibold">Coffee <Pencil size={15} aria-hidden="true" /></dt>
                <dd className="mt-1 font-display text-5xl sm:text-6xl">
                  <NumberBox label="Coffee in grams" value={coffee} min={range.min / tweak.ratio} max={range.max / tweak.ratio} onChange={(n) => setTweak({ amount: n * tweak.ratio })} />
                </dd>
                <dd className="mt-1 text-sm font-medium">{espresso ? 'In the basket' : 'Water follows'}</dd>
              </div>
              <div className="rounded-2xl bg-river p-4 sm:p-5">
                <dt className="flex items-center justify-between font-semibold">Grind {clicks !== null && <Pencil size={15} aria-hidden="true" />}</dt>
                <dd className="mt-1 font-display text-5xl sm:text-6xl">
                  {clicks === null || !grinder ? '–' : (
                    <NumberBox
                      label={grinder.dial ? 'Grind setting' : 'Grind in clicks'} unit={grinder.dial ? '' : unit(clicks, grinder)} value={clicks}
                      min={grinder.min} max={grinder.max ?? Math.round(steps(bench.target * 3, grinder))}
                      notation={{ show: (n) => reading(n, grinder), parse: (s) => typedReading(s, grinder) }}
                      onChange={(n) => setTweak({ grind: microns(n, grinder) / bench.target })}
                    />
                  )}
                </dd>
                <dd className="mt-1 text-sm font-medium">{bench.short ? `As ${bench.short} as it goes. This brew wants it ${bench.short === 'fine' ? 'finer' : 'coarser'}.` : (clicks && grinder && turns(clicks, grinder)) || r.grind}</dd>
              </div>
              {bench.heat !== null && (
                <div className="col-span-2 flex items-center justify-between gap-4 rounded-2xl bg-sand/60 px-4 py-3 sm:px-5">
                  <dt className="font-semibold">Water temperature</dt>
                  <dd className="text-right font-display text-3xl leading-tight sm:text-4xl">{bench.heatText}</dd>
                </div>
              )}
            </dl>

            {r.total > 0 ? (
              <button type="button" className="btn btn-ink mt-3 hidden !min-h-16 w-full text-lg lg:flex" onClick={() => setBrewing('guide')}>
                <Play size={20} fill="currentColor" /> Brew with me
              </button>
            ) : (
              <p className="mt-5 text-lg">Start now and strain it <strong className="font-semibold">{readyAt(14)}</strong>.</p>
            )}

            <div className="mt-8 space-y-7">
              {!espresso && (
                <div>
                  <div className="flex items-baseline justify-between font-semibold">
                    <span>{r.amount.label}</span>
                    <span className="font-display text-4xl font-normal"><NumberBox label={`${r.amount.label} in grams`} value={Math.round(tweak.amount)} {...range} onChange={(n) => setTweak({ amount: n })} /></span>
                  </div>
                  <input type="range" className="slider mt-1" aria-label={`${r.amount.label}, slider`} min={r.amount.min} max={r.amount.max} step={r.amount.step} value={tweak.amount} onChange={(e) => setTweak({ amount: Number(e.target.value) })} />
                </div>
              )}
              {espresso && <input type="range" className="slider" aria-label="Coffee in the basket, slider" {...DOSE} value={coffee} onChange={(e) => setTweak({ amount: Number(e.target.value) * tweak.ratio })} />}

              <Stepper
                less="Lighter"
                more="Stronger"
                atMin={tweak.ratio >= r.ratio.max - 0.01}
                atMax={tweak.ratio <= r.ratio.min + 0.01}
                onLess={() => setTweak(withRatio(r, tweak.amount, tweak.ratio, tweak.ratio + r.ratio.step))}
                onMore={() => setTweak(withRatio(r, tweak.amount, tweak.ratio, tweak.ratio - r.ratio.step))}
              >
                <span className="block font-semibold">{strength(r, tweak.ratio)}</span>
                <span className="text-sm text-ink/80">{espresso ? `Stop the shot at ${Math.round(tweak.amount)} g` : `1 g coffee to ${one(tweak.ratio)} g water`}</span>
              </Stepper>

              <GrinderSelect label="Your grinder" id={setup.grinder} custom={setup.customClicks} onChange={(g, c) => update({ grinder: g, customClicks: c })} />
              {r.estimated && tweak.grind === 1 && <p className="text-sm">{r.estimated === 'grind' ? 'The recipe does not name a grind, so this one is our suggestion.' : `The recipe says ${r.grind[0].toLowerCase()}${r.grind.slice(1)}. We turned that into a setting for your grinder.`}</p>}
              {tweak.grind !== 1 && (
                <p className="text-sm">
                  Grind adjusted to your taste.{' '}
                  <button type="button" className="cursor-pointer font-semibold underline underline-offset-4" onClick={() => setTweak({ grind: 1 })}>Go back to the recipe</button>
                </p>
              )}
            </div>
          </div>

          <div>
            <p className="rounded-2xl bg-sand/70 p-5 leading-relaxed sm:p-6"><strong className="font-semibold">Before you start.</strong> {r.prep}</p>
            <ol className="mt-3">
              {r.steps.map((s, i) => {
                const to = pourTarget(s, tweak.ratio)
                return (
                  <li key={s.title} style={{ animationDelay: `${(i + 1) * 60}ms` }} className="animate-rise grid grid-cols-[3.6rem_1fr_auto] gap-x-3 border-b border-ink/15 py-5 last:border-0 sm:grid-cols-[4.5rem_1fr_auto]">
                    <span className="pt-1 font-semibold tabular-nums text-ink/75">{r.total ? clock(s.at) : ''}</span>
                    <div>
                      <h4 className="font-display text-2xl">{s.title}</h4>
                      <p className="mt-1 leading-relaxed">{s.text}</p>
                      {s.why && <p className="mt-1.5 max-w-[52ch] text-[.95rem] leading-relaxed text-muted">{s.why}</p>}
                    </div>
                    {to !== null && (
                      <span className="pt-0.5 text-right">
                        <span className="font-display text-2xl">{Math.round(to * tweak.amount)} g</span>
                        {to < 1 || r.steps.filter((x) => x.pour).length > 1 ? <span className="block text-sm text-muted">on the scale</span> : null}
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-ink" onClick={() => setBrewing('record')}><NotebookPen size={18} /> Record a brew</button>
              <button type="button" className="btn btn-line" onClick={() => onPostcard()}><Image size={18} /> Make a postcard</button>
              <ShareButton bench={bench} />
            </div>
            {r.source && <p className="mt-5 text-[.95rem]">Recipe published by <a href={r.source.url} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">{r.source.name}</a>.{r.by && <> Shout-out to <Shoutout to={r.by} className="!inline !min-h-0" /> for sharing it.</>}</p>}
          </div>
        </div>
      </div>
      {r.total > 0 && (
        <div className="sticky bottom-(--tabs) z-30 mt-10 border-t border-ink/15 bg-milk px-5 py-2.5 lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
            <p className="leading-tight">
              <span className="block font-semibold">{r.name}</span>
              <span className="text-sm">{grams(coffee)} g{clicks !== null && grinder && `, ${spoken(clicks, grinder)}`}</span>
            </p>
            <button type="button" className="btn btn-ink whitespace-nowrap !px-5 sm:!px-6" onClick={() => setBrewing('guide')}><Play size={18} fill="currentColor" /> Brew with me</button>
          </div>
        </div>
      )}
      {brewing && (
        <Suspense>
          <BrewAlong bench={bench} record={brewing === 'record'} onClose={() => setBrewing(null)} onPostcard={(e) => { setBrewing(null); onPostcard(e) }} />
        </Suspense>
      )}
    </section>
  )
}
