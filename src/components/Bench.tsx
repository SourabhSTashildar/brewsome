import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Check, NotebookPen, Pencil, PenLine, Play, Plus, RotateCcw, Search, Share2, Trash2 } from 'lucide-react'
import { Brewer } from './Brewer'
import { DripperPicker } from './DripperPicker'
import { Editor } from './Editor'
import { DialIn, Glass } from './Glass'
import { GrinderSelect } from './GrinderSelect'
import { COUNT, RecipeRow, search } from './Recipes'
import { RoastPicker } from './RoastPicker'
import { NumberBox } from './NumberBox'
import { SectionHead } from './SectionHead'
import { Shoutout } from './Shoutout'
import { Stepper } from './Stepper'
import { Steps } from './Steps'
import { LIMIT, linkTo, nameOf, POURED, problems, rangeOf, strengths, type Own } from '../own'
import { dripper } from '../drippers'
import { ALL, brewAt, brewer, CLASSICS, DOSE, DRINKS, DRIPPERS, grams, inDripper, METHOD, one, RECIPES, recipesFor, withRatio, type MethodId, type Recipe } from '../recipes'
import { microns, reading, spoken, steps, turns, typedReading, unit } from '../grinders'
import { useCentred } from '../useCentred'
import type { Bench as BenchState, Entry } from '../useSetup'

const BrewAlong = lazy(() => import('./BrewAlong').then((m) => ({ default: m.BrewAlong })))

// A flattering moment of each brew for its picker card.
const POSE: Record<MethodId, number> = { 'pour-over': 95, aeropress: 60, 'french-press': 120, filter: 500, phin: 190, espresso: 20, 'cold-brew': 1 }

function strength(r: Recipe, ratio: number) {
  if (Math.abs(ratio - r.ratio.start) < 0.01) return r.by || r.own || r.drink ? 'As written' : 'Standard'
  return ratio < r.ratio.start ? 'Stronger' : 'Lighter'
}

function readyAt(hours: number) {
  return new Date(Date.now() + hours * 3600_000).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' })
}

function ShareButton({ bench }: { bench: BenchState }) {
  const [said, setSaid] = useState('')
  const { recipe: r, tweak } = bench
  const shared = () => bench.own && bench.finishOwn(bench.own.id)
  const share = async () => {
    const url = new URL(location.href)
    url.search = linkTo(r, tweak.amount, tweak.ratio, bench.roast, tweak.grind)
    url.hash = 'brew'
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: `${r.name} on Brewsome`, url: url.href })
        shared()
        return
      }
      await navigator.clipboard.writeText(url.href)
      setSaid('Link copied')
      shared()
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setSaid('Could not copy')
    }
    setTimeout(() => setSaid(''), 2500)
  }
  return (
    <button type="button" className="btn btn-line" onClick={share}>
      {said === 'Link copied' ? <Check size={18} /> : <Share2 size={18} />}
      <span aria-live="polite">{said || 'Share recipe'}</span>
    </button>
  )
}

/** What happens here, in three lines, so nobody has to guess what to press first. */
const PLAN: [string, string][] = [['Pick a recipe, or write yours', 'A famous one, a standard one, or your own.'], ['Make it, step by step', 'For anything you pour, we keep the time.'], ['Taste it, then share it', 'It ends with a postcard of the recipe you made.']]

export function Bench({ bench, onPostcard }: { bench: BenchState; onPostcard: (e: Entry) => void }) {
  const { recipe: r, tweak, setTweak, update, coffee, clicks, grinder, setup, own, wip, mine, editOwn, goOwn, goFollow, pickDripper, newOwn, copyOwn, dropOwn, full, query, setQuery } = bench
  const [brewing, setBrewing] = useState<'guide' | 'record' | null>(null)
  const [writing, setWriting] = useState('')
  const found = own ? null : search(query)
  // While searching, the recipe below only shows once it is one of the results.
  const away = !!found && !found.some((x) => x.id === r.id && x.dripper === r.dripper)
  const editing = !!own && (!!own.fresh || writing === own.id || problems(own).some(Boolean))
  const espresso = r.method === 'espresso'
  const versions = espresso ? DRINKS : r.dripper ? recipesFor(r.dripper).map((x) => inDripper(x, r.dripper)) : [RECIPES.find((x) => x.method === r.method)!, ...CLASSICS.filter((x) => x.method === r.method)]
  const range = rangeOf(r, tweak.ratio)
  const reach = strengths(r, tweak.amount)
  const toRatio = (n: number) => setTweak(withRatio(r, tweak.amount, tweak.ratio, Math.min(reach.max, Math.max(reach.min, n))))
  const picker = useCentred<HTMLDivElement>(r.method)
  const authors = useCentred<HTMLDivElement>(r.id)
  // Where "Follow a recipe" goes back to.
  const followed = useRef('')
  useEffect(() => {
    if (!own) followed.current = r.id
  }, [own, r.id])
  const toRecipe = () => requestAnimationFrame(() => document.getElementById('recipe')?.scrollIntoView())
  const edit = (change: (o: Own) => Own) => {
    if (own) setWriting(own.id)
    editOwn(change)
  }
  const finish = () => {
    editOwn((o) => o)
    setWriting('')
    toRecipe()
  }
  // One recipe at a time: the next can start once this one was brewed, shared or thrown away.
  const discard = (o: Own) => {
    if (!confirm(`Throw ${nameOf(o)} away and start over?`)) return
    dropOwn(o.id)
    setWriting('')
    newOwn(o.method, o.dripper)
  }
  const noRoom = () => alert(`You have ${LIMIT.saved} recipes saved, which is as many as we can keep. Delete one you no longer need, then try again.`)
  const makeMine = () => {
    // Throwing the one in progress away makes room.
    if (full && !wip) return noRoom()
    if (wip) {
      if (!confirm(`You are still working on ${nameOf(wip)}. Throw it away and start with this recipe?`)) return
      dropOwn(wip.id)
    }
    setQuery('')
    setWriting(copyOwn())
    toRecipe()
  }
  const start = r.total > 0 ? 'guide' : 'record'

  // "#own" opens the editor from anywhere: a link on this page, or the app's own shortcut.
  const open = useRef(goOwn)
  useEffect(() => { open.current = goOwn })
  useEffect(() => {
    const read = () => {
      if (location.hash !== '#own') return
      history.replaceState(null, '', '#brew')
      open.current()
      document.getElementById('brew')?.scrollIntoView()
    }
    read()
    addEventListener('hashchange', read)
    return () => removeEventListener('hashchange', read)
  }, [])

  const cta = start === 'guide' ? <><Play size={20} fill="currentColor" /> Brew with me</> : <><Check size={20} /> I made this</>

  return (
    <section id="brew" className={`bg-milk pt-16 sm:pt-28 lg:pb-32 ${away ? 'pb-16' : ''}`}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead title="What are we brewing?" />
        <ol className="mt-5 grid gap-x-8 gap-y-1.5 sm:mt-6 sm:grid-cols-3">
          {PLAN.map(([what, how], i) => (
            <li key={what} className="grid grid-cols-[1.6rem_1fr] items-baseline gap-x-1.5 leading-snug sm:grid-cols-[2rem_1fr]">
              <span aria-hidden="true" className="font-display text-2xl leading-none text-coffee sm:text-3xl">{i + 1}</span>
              <span><span className="font-semibold">{what}</span><span className="hidden text-[.95rem] text-ink/80 sm:block">{how}</span></span>
            </li>
          ))}
        </ol>

        <div role="radiogroup" aria-label="Whose recipe is it?" className="mt-8 grid max-w-2xl grid-cols-2 gap-1.5 rounded-2xl bg-sand/70 p-1.5">
          {([[false, 'Follow a recipe', 'Famous and standard'], [true, 'Make my own', 'You set every number']] as const).map(([mode, name, sub]) => (
            <label key={name} className={`relative flex min-h-16 cursor-pointer flex-col justify-center rounded-xl px-3 py-2 text-center leading-tight transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${mode === !!own ? 'bg-ink text-milk' : 'hover:bg-butter'}`}>
              <input type="radio" name="mode" className="sr-only" checked={mode === !!own} onChange={() => { setWriting(''); if (mode) goOwn(); else goFollow(ALL.some((x) => x.id === followed.current) ? followed.current : own?.from ?? r.method) }} />
              <span className="text-lg font-semibold">{name}</span>
              <span className="text-sm">{sub}</span>
            </label>
          ))}
        </div>

        {own ? (!own.fresh && (
          <div className="mt-5 flex items-stretch gap-2">
            <div ref={authors} role="radiogroup" aria-label="Your recipes" className="relative -ml-5 flex min-w-0 snap-x scroll-px-5 gap-2 overflow-x-auto py-1 pl-5 pr-1 [scrollbar-width:none] sm:ml-0 sm:pl-1">
              {(editing ? mine.filter((o) => o.id === own.id) : mine).map((o) => (
                <label key={o.id} data-on={o.id === own.id || undefined} className={`relative flex min-h-12 shrink-0 cursor-pointer snap-start flex-col justify-center rounded-xl px-4 py-1.5 leading-tight transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${o.id === own.id ? 'bg-ink text-milk' : 'bg-sand/60 hover:bg-butter'}`}>
                  <input type="radio" name="recipe" className="sr-only" checked={o.id === own.id} onChange={() => { setWriting(''); goFollow(o.id) }} />
                  <span className="max-w-48 truncate font-semibold">{nameOf(o)}</span>
                  <span className="text-sm">{o.shared ? 'Sent to you' : o.id === wip?.id ? 'In progress' : brewer(o)}</span>
                </label>
              ))}
            </div>
            {wip ? (wip.id === own.id && <button type="button" className="btn btn-line !my-1 !min-h-12 shrink-0 !px-4" onClick={() => discard(wip)}><RotateCcw size={17} /> Start over</button>)
              : !editing && <button type="button" className="btn btn-line !my-1 !min-h-12 shrink-0 !px-4" onClick={() => { if (full) return noRoom(); setWriting(''); newOwn(own.method, own.dripper) }}><Plus size={18} /> New</button>}
          </div>
        )) : <div id="recipes" className="scroll-mt-20">
        <label className="relative mt-5 block max-w-2xl">
          <span className="sr-only">Search all recipes</span>
          <Search size={19} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2" />
          <input type="search" className="field !pl-11 font-medium" placeholder={`Search all ${COUNT} recipes`} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {!found && <>
        <div ref={picker} role="radiogroup" aria-label="Brew method" className="relative -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:-mx-8 sm:mt-8 sm:gap-3 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
          {RECIPES.map((m) => {
            const on = m.method === r.method
            return (
              <label key={m.id} data-on={on || undefined} className={`group relative w-[6.9rem] shrink-0 cursor-pointer sm:w-40 lg:w-auto rounded-2xl px-2 pb-3 pt-4 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee sm:pb-4 sm:pt-6 ${on ? 'bg-marigold' : 'bg-sand/60 hover:bg-butter'}`}>
                <input type="radio" name="method" className="sr-only" checked={on} onChange={() => (m.dripper ? pickDripper(setup.dripper) : update({ method: m.id }))} />
                <Brewer
                  method={m.method}
                  milk={m.milk}
                  state={brewAt(m, m.ratio.start, POSE[m.method])}
                  bare
                  className={`mx-auto h-24 w-auto max-w-full transition-transform duration-300 sm:h-40 ${on ? '' : 'group-hover:-translate-y-1.5'}`}
                />
                <span className="mt-3 block text-sm font-semibold leading-tight sm:text-base">{METHOD[m.method].name}</span>
                <span className="mt-0.5 block text-sm leading-tight">{m.drink ? `${DRINKS.length} drinks` : m.dripper ? `${DRIPPERS.length - 1} drippers` : m.time}</span>
              </label>
            )
          })}
        </div>

        {r.dripper && (
          <div className="mt-6">
            <h3 className="font-sans text-lg font-semibold">Which dripper do you have?</h3>
            <DripperPicker name="dripper" value={r.dripper} onChange={pickDripper} className="mt-1.5 lg:grid-cols-10" />
            <p className="mt-2 max-w-[60ch] leading-snug" aria-live="polite">{dripper(r.dripper).note}</p>
          </div>
        )}

        </>}
        {found?.length === 0
          ? <p role="status" className="mt-6 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 text-lg">Nothing matches that. <button type="button" className="min-h-11 cursor-pointer font-semibold underline underline-offset-4" onClick={() => setQuery('')}>Clear the search</button></p>
          : (found || versions.length > 1) && (
            <RecipeRow
              key={found ? query : r.dripper ?? r.method}
              recipes={found ?? versions}
              value={r}
              mixed={!!found}
              label={found ? 'Recipes found' : espresso ? 'Drink' : 'Whose recipe'}
              heading={found ? `${found.length} recipe${found.length === 1 ? '' : 's'} found` : espresso ? 'Which drink?' : 'Pick a recipe'}
              onPick={(v) => update({ method: v.id, ...(v.dripper && { dripper: v.dripper }) })}
            />
          )}
        </div>
        }

        {editing && own ? <div id="recipe" className="scroll-mt-20"><Editor bench={bench} own={own} edit={edit} onDone={finish} /></div> : !away && (
        <div id="recipe" key={r.id} className="mt-10 scroll-mt-20 grid gap-12 sm:mt-14 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
          <div className="animate-rise">
            <h3 className="text-4xl [overflow-wrap:anywhere] sm:text-5xl">{r.name}</h3>
            {r.aka && <p lang="vi" className="mt-1 text-lg">{r.aka}</p>}
            {r.by && <p className="flex flex-wrap items-center gap-x-2 text-lg"><span className="font-semibold">by {r.by}</span> <Shoutout to={r.by} /></p>}
            {r.dripper && <p className="mt-1 text-lg font-semibold">{r.dripper === 'other' ? 'For your own dripper' : `For the ${dripper(r.dripper).name}`}</p>}
            <p className="mt-1 text-lg text-ink/80">{r.note} {r.drink ? `Served in a ${r.drink.cup} ml cup.` : `${bench.heatText} water, ${r.time}.`}</p>
            {r.writtenFor && <p className="mt-1 text-[.95rem] leading-snug">Written for the {dripper(r.writtenFor).name}. It works here too: if it runs through faster, grind a little finer.{dripper(r.dripper!).valve === 'switch' && !dripper(r.writtenFor).valve && ' Leave the switch open.'}</p>}
            {r.drink && <Glass recipe={r} amount={tweak.amount} coffee={coffee} />}

            <RoastPicker recipe={r} value={bench.roast} onChange={(roast) => (own ? editOwn((o) => ({ ...o, roast })) : update({ roast }))} />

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

            {r.method === 'cold-brew' && <p className="mt-5 text-lg">Start now and strain it <strong className="font-semibold">{readyAt(14)}</strong>.</p>}
            <button type="button" className="btn btn-ink mt-3 hidden !min-h-16 w-full text-lg lg:flex" onClick={() => setBrewing(start)}>{cta}</button>
            <p className="mt-2.5 hidden text-center text-[.95rem] lg:block">{start === 'guide' ? 'Then say how it tasted and make your postcard.' : 'Say how it tasted, then make your postcard.'}</p>

            <div className="mt-8 space-y-7">
              {!espresso && (
                <div>
                  <div className="flex items-baseline justify-between font-semibold">
                    <span>{r.amount.label}</span>
                    <span className="font-display text-4xl font-normal"><NumberBox label={`${r.amount.label} in grams`} value={Math.round(tweak.amount)} {...range} onChange={(n) => setTweak({ amount: n })} /></span>
                  </div>
                  <input type="range" className="slider mt-1" aria-label={`${r.amount.label}, slider`} min={Math.max(r.amount.min, range.min)} max={Math.min(r.amount.max, range.max)} step={r.amount.step} value={tweak.amount} onChange={(e) => setTweak({ amount: Number(e.target.value) })} />
                </div>
              )}
              {espresso && (
                <div>
                  <p className="font-semibold">Fit it to your basket</p>
                  <input type="range" className="slider mt-1" aria-label="Coffee in the basket, slider" {...DOSE} value={coffee} onChange={(e) => setTweak({ amount: Number(e.target.value) * tweak.ratio })} />
                </div>
              )}

              <Stepper
                less="Lighter"
                more="Stronger"
                atMin={tweak.ratio >= reach.max - 0.01}
                atMax={tweak.ratio <= reach.min + 0.01}
                onLess={() => toRatio(tweak.ratio + r.ratio.step)}
                onMore={() => toRatio(tweak.ratio - r.ratio.step)}
              >
                <span className="block font-semibold">{strength(r, tweak.ratio)}</span>
                <span className="text-sm text-ink/80">{espresso ? `Stop the shot at ${Math.round(tweak.amount)} g` : `1 g coffee to ${one(tweak.ratio)} g water`}</span>
              </Stepper>

              <GrinderSelect label="Your grinder" id={setup.grinder} custom={setup.customClicks} onChange={(g, c) => update({ grinder: g, customClicks: c })} />
              {r.estimated && tweak.grind === 1 && <p className="text-sm">{r.estimated === 'grind' ? 'The recipe does not name a grind, so this one is our suggestion.' : `The recipe says ${r.grind[0].toLowerCase()}${r.grind.slice(1)}. We turned that into a setting for your grinder.`}</p>}
              {r.suggested && <p className="text-sm">The recipe does not name a water temperature, so this one is our suggestion.</p>}
              {tweak.grind !== 1 && (
                <p className="text-sm">
                  Grind adjusted to your taste.{' '}
                  <button type="button" className="cursor-pointer font-semibold underline underline-offset-4" onClick={() => setTweak({ grind: 1 })}>Go back to the recipe</button>
                </p>
              )}
            </div>
          </div>

          <div>
            <Steps recipe={r} amount={tweak.amount} ratio={tweak.ratio} />
            {espresso && <DialIn />}
            <div className="mt-6 flex flex-wrap gap-3">
              {own && (!wip || wip.id === own.id) && <button type="button" className="btn btn-ink" onClick={() => { editOwn((o) => o); setWriting(own.id); toRecipe() }}><PenLine size={18} /> Edit recipe</button>}
              <ShareButton bench={bench} />
              {start === 'guide' && <button type="button" className="btn btn-line" onClick={() => setBrewing('record')}><NotebookPen size={18} /> Already brewed it</button>}
              {!own && POURED.includes(r.method) && <button type="button" className="btn btn-line" onClick={makeMine}><PenLine size={18} /> Make it my own</button>}
              {own && own.id !== wip?.id && <button type="button" className="btn btn-line" onClick={() => confirm(`Delete ${r.name}? Brews you logged with it stay in your log.`) && dropOwn(own.id)}><Trash2 size={18} /> Delete</button>}
            </div>
            {own && own.id === wip?.id && <p className="mt-5 text-[.95rem] leading-relaxed">Brew it or share it to finish. After that you can write another one.</p>}
            {r.source && <p className="mt-5 text-[.95rem]">Recipe published by <a href={r.source.url} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">{r.source.name}</a>.{r.by && <> Shout-out to <Shoutout to={r.by} className="!inline !min-h-0 !break-normal" /> for sharing it.</>}</p>}
          </div>
        </div>
        )}
      </div>
      {!editing && !away && (
        <div className="sticky bottom-(--tabs) z-30 mt-10 border-t border-ink/15 bg-milk px-5 py-2.5 lg:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
            <p className="min-w-0 leading-tight">
              <span className="block truncate font-semibold">{r.name}{r.dripper && r.dripper !== 'other' && !own && `, ${brewer(r)}`}</span>
              <span className="text-sm">{grams(coffee)} g{clicks !== null && grinder && `, ${spoken(clicks, grinder)}`}</span>
            </p>
            <button type="button" className="btn btn-ink whitespace-nowrap !px-5 sm:!px-6" onClick={() => setBrewing(start)}>{cta}</button>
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
