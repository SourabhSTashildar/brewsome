import { lazy, Suspense, useEffect, useId, useState } from 'react'
import { Check, Image } from 'lucide-react'
import { Shoutout } from './Shoutout'
import { TastePad } from './TastePad'
import { FAMILIES } from '../flavours'
import { clock, grams, spoken } from '../recipes'
import { roastName } from '../roast'
import { judge, type Point } from '../taste'
import type { Bench, Entry } from '../useSetup'

const Preview = lazy(() => import('../postcard/Preview').then((m) => ({ default: m.Preview })))

/** Where you are between the last drop and the postcard. */
function Trail({ at }: { at: 1 | 2 }) {
  return (
    <ol aria-label="Progress" className="flex items-center gap-2 font-semibold">
      {['Brew', 'Taste', 'Share'].map((name, i) => (
        <li key={name} aria-current={i === at ? 'step' : undefined} className={`flex items-center gap-1.5 rounded-full px-3 py-1 ${i === at ? 'bg-ink text-milk' : i < at ? 'bg-marigold' : 'ring-1 ring-ink/30 ring-inset'}`}>{i < at && <Check size={15} aria-label="Done:" />}{name}</li>
      ))}
    </ol>
  )
}

type Props = { bench: Bench; /** Straight from the timer, rather than logged by hand. */ timed: boolean; onPostcard: (e: Entry) => void; onAgain: () => void; onLog: () => void; /** Whether closing now would lose something. */ onUnsaved: (is: boolean) => void }

/** The last step of a brew: how it tasted, what to change, and into the log. */
export function Record({ bench, timed, onPostcard, onAgain, onLog, onUnsaved }: Props) {
  const { recipe: r, tweak, grinder, target, heat, roast, diary, current, addEntry, setTweak } = bench
  const [point, setPoint] = useState<Point | null>(null)
  const [notes, setNotes] = useState<string[]>([])
  const [bean, setBean] = useState('')
  const [saved, setSaved] = useState<Entry | null>(null)
  const id = useId()
  useEffect(() => onUnsaved(!saved && (timed || !!point || notes.length > 0 || !!bean.trim())))
  const advice = point && judge(point, r, tweak, grinder, target, heat)
  const changes = !!advice && Object.keys(advice.next).length > 0
  const beans = [...new Set(diary.map((e) => e.bean).filter(Boolean))].slice(0, 12)

  const save = () => {
    const entry: Entry = {
      ...current(), bean: bean.trim(), verdict: advice?.verdict ?? '', notes: notes.length ? notes : undefined,
      advice: changes ? advice!.lines : undefined, tweak: { ...tweak, ...advice?.next },
    }
    addEntry(entry)
    if (changes) setTweak(advice!.next)
    setSaved(entry)
  }

  if (saved) {
    return (
      <div className="mx-auto grid w-full max-w-6xl flex-1 content-center items-center gap-10 py-8 wide:grid-cols-[1.1fr_.9fr] lg:gap-16">
        <div>
        <Trail at={2} />
        <h2 tabIndex={-1} ref={(el) => { el?.focus({ preventScroll: true }); el?.closest('dialog')?.scrollTo(0, 0) }} className="mt-5 text-5xl outline-none sm:text-7xl">Saved. Now share it.</h2>
        <p className="mt-4 text-lg leading-relaxed sm:text-xl">
          {saved.advice ? `Your next ${spoken(r)} is already adjusted:` : saved.verdict ? 'Brew it exactly like that again.' : 'It is in your log for next time.'}
        </p>
        {saved.advice && <ul className="mt-3 space-y-1.5 text-lg leading-relaxed">{saved.advice.map((l) => <li key={l}>{l}</li>)}</ul>}
        {r.by && <p className="mt-4 text-lg leading-snug">Recipe by {r.by}. Liked it? Tell <Shoutout to={r.by} />.</p>}
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn btn-ink !min-h-14 text-lg" onClick={() => onPostcard(saved)}><Image size={19} /> Make a postcard</button>
          <button type="button" className="btn btn-line !min-h-14" onClick={onLog}>See my log</button>
          {timed && <button type="button" className="min-h-11 cursor-pointer px-2 font-semibold underline underline-offset-4" onClick={onAgain}>Brew again</button>}
        </div>
        </div>
        <Suspense fallback={<div className="aspect-[10/11] w-full" />}><Preview entry={saved} mine /></Suspense>
      </div>
    )
  }

  return (
    <div className="grid flex-1 content-start gap-x-16 gap-y-7 py-5 wide:grid-cols-2 lg:content-center">
      <div>
        <Trail at={1} />
        <h2 tabIndex={-1} ref={(el) => { if (el && !el.dataset.met) { el.dataset.met = '1'; el.focus({ preventScroll: true }) } }} className="mt-5 text-5xl outline-none sm:text-6xl">{timed ? 'Done. How was it?' : 'How was it?'}</h2>
        <p className="mt-3 max-w-[46ch] text-lg leading-relaxed">{timed && r.finish} Drag the dot to where it landed.</p>
        <div className="mt-5 max-w-md"><TastePad point={point} onChange={setPoint} /></div>
      </div>
      <div className="space-y-6 pb-4 lg:self-center">
        <div aria-live="polite">
          {advice ? (
            <>
              <h3 className="text-3xl sm:text-4xl">{advice.verdict}</h3>
              <ul className="mt-2 space-y-1.5 text-lg leading-snug">{advice.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            </>
          ) : (
            <p className="max-w-[40ch] text-lg leading-snug">Sour usually means under-brewed. Bitter means over-brewed. Thin or strong comes down to how much coffee you used.</p>
          )}
        </div>
        <fieldset>
          <legend className="font-semibold">Taste anything in it?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {FAMILIES.map((f) => {
              const on = notes.includes(f.name)
              return (
                <label key={f.name} className={`relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3.5 font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${on ? 'bg-ink text-milk' : 'bg-milk'}`}>
                  <input type="checkbox" className="sr-only" checked={on} onChange={() => setNotes(on ? notes.filter((n) => n !== f.name) : [...notes, f.name])} />
                  <span aria-hidden="true" className="size-3.5 rounded-full ring-1 ring-milk/60" style={{ background: f.color }} />{f.name}
                </label>
              )
            })}
          </div>
        </fieldset>
        <label className="block font-semibold">
          Which beans?
          <input className="field mt-2 font-medium" value={bean} maxLength={50} placeholder="Roaster and coffee" list={`${id}-beans`} onChange={(e) => setBean(e.target.value)} />
          <datalist id={`${id}-beans`}>{beans.map((b) => <option key={b} value={b} />)}</datalist>
        </label>
        <p className="text-[.95rem] leading-snug">
          Saving {grams(bench.coffee)} g to {Math.round(tweak.amount)} g{r.drink && ' espresso'}{bench.setting && `, ${bench.setting} on ${grinder!.name}`}{heat !== null && `, ${bench.heatText.toLowerCase().replace('°c', '°C')}`}{r.total > 0 && `, ${clock(r.total)}`}{roast && `, ${roastName(roast).toLowerCase()}`}.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-ink !min-h-14 text-lg" onClick={save}>{changes ? 'Save and adjust my recipe' : 'Save to my log'}</button>
          {timed && <button type="button" className="btn btn-line !min-h-14" onClick={onAgain}>Brew again</button>}
        </div>
      </div>
    </div>
  )
}
