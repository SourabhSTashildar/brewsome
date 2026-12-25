import { useRef, useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { Bean } from './Bean'
import { DripperPicker } from './DripperPicker'
import { GrinderSelect } from './GrinderSelect'
import { NumberBox } from './NumberBox'
import { Picture } from './Picture'
import { Steps } from './Steps'
import { addAction, addPour, build, defaultName, dropStep, grindName, lastPour, LIMIT, nameOf, nameTaken, parseTime, POURED, problems, sayStep, setBrewer, setStep, setTotal, setWater, waterOf, type Own } from '../own'
import { microns, reading, settle, steps, typedReading, unit } from '../grinders'
import { clock, METHOD, one, recipe } from '../recipes'
import { ROASTS } from '../roast'
import type { Bench } from '../useSetup'

/** A small box that waits until you leave it, so half-typed numbers never move the other steps around. */
function Cell({ label, value, onCommit, className = '', mode }: { label: string; value: string; onCommit: (s: string) => boolean; className?: string; mode: 'numeric' | 'text' }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [bad, setBad] = useState(false)
  const skip = useRef(false)
  return (
    <input
      type="text" inputMode={mode} enterKeyHint="done" autoComplete="off" aria-label={label} aria-invalid={bad || undefined}
      value={draft ?? value}
      onFocus={(e) => { const el = e.currentTarget; setDraft(value); setBad(false); requestAnimationFrame(() => el.select()) }}
      onChange={(e) => setDraft(e.target.value.slice(0, 6))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') { skip.current = true; e.currentTarget.blur() }
      }}
      onBlur={() => {
        if (!skip.current && draft !== null && draft.trim() !== value) setBad(!onCommit(draft))
        skip.current = false
        setDraft(null)
      }}
      className={`field !min-h-12 !px-2 text-center font-semibold tabular-nums aria-invalid:!border-coffee ${className}`}
    />
  )
}

type Props = { bench: Bench; own: Own; edit: (change: (o: Own) => Own) => void; onDone: () => void }

/** Write your own recipe. Next to it, on a wide screen, the finished thing takes shape. */
export function Editor({ bench, own: o, edit, onDone }: Props) {
  const { grinder, setup, update } = bench
  const wrong = problems(o)
  const broken = wrong.some(Boolean)
  const taken = nameTaken(o, setup.mine)
  const water = waterOf(o)
  const pours = o.steps.filter((s) => s.to !== null).length
  const full = o.steps.length >= LIMIT.steps
  const set = (patch: Partial<Own>) => edit((x) => ({ ...x, ...patch }))
  const at = grinder && settle(steps(o.um, grinder), grinder).at
  const last = lastPour(o)
  const list = useRef<HTMLOListElement>(null)
  const add = (change: (x: Own) => Own, at: number) => {
    edit(change)
    requestAnimationFrame(() => list.current?.querySelectorAll<HTMLInputElement>('[data-name]')[at]?.focus())
  }
  const r = build(o)

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-12 pb-16 lg:pb-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:gap-16">
      <div>
        <label className="block font-semibold">
          Name your recipe
          <input aria-invalid={taken || undefined} aria-describedby={taken ? 'name-taken' : undefined} className="field mt-2 !min-h-14 !font-display text-2xl aria-invalid:!border-coffee" maxLength={32} value={o.name} placeholder={defaultName(o)} onChange={(e) => set({ name: e.target.value })} />
        </label>
        {taken && <p id="name-taken" role="alert" className="mt-2 font-semibold text-coffee">You already have a recipe called {nameOf(o)}. Give this one another name.</p>}

        <fieldset className="mt-6 min-w-0">
          <legend className="font-semibold">Brewer</legend>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {POURED.map((m) => {
              const on = m === o.method
              return (
                <label key={m} className={`relative flex cursor-pointer flex-col items-center gap-1.5 rounded-xl px-0.5 pb-2 pt-2.5 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${on ? 'bg-marigold' : 'bg-sand/60 hover:bg-butter'}`}>
                  <input type="radio" name="own-brewer" className="sr-only" checked={on} onChange={() => (o.fresh ? bench.newOwn(m) : edit((x) => setBrewer(x, m, undefined, setup.mine)))} />
                  <Picture recipe={m === 'pour-over' ? { ...recipe(m), dripper: o.dripper ?? 'v60' } : recipe(m)} className="h-14 w-auto max-w-full" />
                  <span className="flex min-h-8 items-center text-[.8rem] font-semibold leading-tight">{METHOD[m].name.replace('Vietnamese phin', 'Phin').replace('South Indian', 'S. Indian')}</span>
                </label>
              )
            })}
          </div>
          {o.dripper && <>
            <p className="mt-4 font-semibold">Which dripper?</p>
            <DripperPicker name="own-dripper" value={o.dripper} onChange={(d) => (o.fresh ? bench.newOwn('pour-over', d) : edit((x) => setBrewer(x, 'pour-over', d, setup.mine)))} className="mt-1 lg:grid-cols-7" />
          </>}
        </fieldset>

        <dl className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-butter p-4 sm:p-5">
            <dt className="font-semibold">Coffee</dt>
            <dd className="mt-1 font-display text-5xl"><NumberBox late label="Coffee in grams" value={o.coffee} min={LIMIT.coffee[0]} max={LIMIT.coffee[1]} onChange={(n) => set({ coffee: one(n) })} /></dd>
            <dd className="mt-1 text-sm font-medium">1 g to {one(water / o.coffee)} g water</dd>
          </div>
          <div className="rounded-2xl bg-led/35 p-4 sm:p-5">
            <dt className="font-semibold">Water</dt>
            <dd className="mt-1 font-display text-5xl"><NumberBox late label="Water in grams" value={water} min={LIMIT.water[0]} max={LIMIT.water[1]} onChange={(n) => edit((x) => setWater(x, Math.round(n)))} /></dd>
            <dd className="mt-1 text-sm font-medium">Pours scale with it</dd>
          </div>
          <div className="rounded-2xl bg-river p-4 sm:p-5">
            <dt className="font-semibold">Grind</dt>
            <dd className="mt-1 font-display text-5xl">
              {at === null || !grinder ? '–' : (
                <NumberBox
                  late label={grinder.dial ? 'Grind setting' : 'Grind in clicks'} unit={grinder.dial ? '' : unit(at, grinder)} value={at}
                  min={Math.max(grinder.min, Math.ceil(steps(LIMIT.um[0], grinder)))} max={Math.min(grinder.max ?? Infinity, Math.floor(steps(LIMIT.um[1], grinder)))}
                  notation={{ show: (n) => reading(n, grinder), parse: (s) => typedReading(s, grinder) }}
                  onChange={(n) => set({ um: Math.round(microns(n, grinder)) })}
                />
              )}
            </dd>
            <dd className="mt-1 text-sm font-medium" aria-live="polite">{grindName(o.um)}</dd>
          </div>
          <div className="rounded-2xl bg-sand/70 p-4 sm:p-5">
            <dt className="font-semibold">Temperature</dt>
            <dd className="mt-1 font-display text-5xl"><NumberBox late label="Water temperature in °C" unit="°C" value={o.heat} min={LIMIT.heat[0]} max={LIMIT.heat[1]} onChange={(n) => set({ heat: Math.round(n) })} /></dd>
            <dd className="mt-1 text-sm font-medium">{o.heat >= 99 ? 'Straight off the boil' : o.heat >= 92 ? 'Hot' : o.heat >= 85 ? 'A little cooler' : 'Gentle'}</dd>
          </div>
        </dl>

        <div className="mt-6"><GrinderSelect label="Your grinder" id={setup.grinder} custom={setup.customClicks} onChange={(g, c) => update({ grinder: g, customClicks: c })} /></div>

        <fieldset className="mt-6 min-w-0">
          <legend className="font-semibold">Roast</legend>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {ROASTS.map((x) => (
              <label key={x.id} className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-xl px-0.5 pb-2 pt-2.5 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${x.id === o.roast ? 'bg-marigold' : 'bg-sand/60 hover:bg-butter'}`}>
                <input type="radio" name="own-roast" className="sr-only" checked={x.id === o.roast} onChange={() => set({ roast: x.id })} />
                <span style={{ color: x.color }}><Bean className="size-7" /></span>
                <span className="flex min-h-8 items-center text-[.8rem] font-semibold leading-tight">{x.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <h4 className="mt-9 font-display text-3xl">Your pours</h4>
        <p className="mt-1">Give each one a start time and what the scale should read when you stop pouring.</p>
        <ol ref={list} className="mt-4 space-y-3">
          {o.steps.map((s, i) => (
            <li key={i} className="rounded-2xl bg-sand/50 p-3 sm:p-4">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="w-6 shrink-0 text-center font-display text-2xl">{i + 1}</span>
                <input data-name className="field min-w-0 flex-1 font-semibold" maxLength={24} aria-label={`Step ${i + 1}, name`} placeholder={s.to === null ? 'Swirl' : 'Pour'} value={s.title} onChange={(e) => edit((x) => setStep(x, i, { title: e.target.value }))} />
                <button type="button" className="round" aria-label={`Remove step ${i + 1}, ${s.title}`} disabled={o.steps.length === 1 || (s.to !== null && pours === 1)} onClick={() => edit((x) => dropStep(x, i))}><Trash2 size={17} /></button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-2 pl-8 sm:gap-x-4">
                <span className="flex items-center gap-2">
                  <span>at</span>
                  {i === 0 ? <span className="grid min-h-12 w-16 place-items-center font-semibold tabular-nums">0:00</span> : (
                    <Cell mode="text" className="!w-16" label={`Step ${i + 1}, starts at, minutes and seconds`} value={clock(s.at)} onCommit={(t) => {
                      const n = parseTime(t)
                      if (!(n > 0 && n <= 3590)) return false
                      edit((x) => setStep(x, i, { at: n }))
                      return true
                    }} />
                  )}
                </span>
                {s.to !== null && (
                  <span className="flex items-center gap-2">
                    <span>to</span>
                    <Cell mode="numeric" className="!w-16" label={`Step ${i + 1}, grams on the scale`} value={String(s.to)} onCommit={(t) => {
                      const n = Math.round(Number(t.replace(/g/i, '').replace(',', '.')))
                      if (!t.trim() || !(n >= 1 && n <= LIMIT.water[1])) return false
                      edit((x) => setStep(x, i, { to: n }))
                      return true
                    }} />
                    <span>g<span className="max-[27rem]:hidden"> on the scale</span></span>
                  </span>
                )}
              </div>
              <input className="field mt-2 !ml-8 !w-[calc(100%-2rem)] !min-h-11 !py-1.5 text-[.95rem]" maxLength={120} aria-label={`Step ${i + 1}, how to do it, optional`} placeholder={sayStep({ ...s, text: '' }, i > 0 && i === last) || 'How to do it (optional)'} value={s.text ?? ''} onChange={(e) => edit((x) => setStep(x, i, { text: e.target.value }))} />
              {wrong[i] && <p role="alert" className="mt-2 pl-8 font-semibold text-coffee">{wrong[i]}</p>}
            </li>
          ))}
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-line !min-h-12 !px-4" disabled={full} onClick={() => add(addPour, last + 1)}><Plus size={18} /> Add a pour</button>
          <button type="button" className="btn btn-line !min-h-12 !px-4" disabled={full} onClick={() => add(addAction, o.steps.length)}><Plus size={18} /> Add a step without water</button>
        </div>
        <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-sand/70 px-4 py-3">
          <span className="font-semibold">Brew finished at</span>
          <Cell mode="text" className="!w-20" label="Brew finished at, minutes and seconds" value={clock(o.total)} onCommit={(t) => {
            const n = parseTime(t)
            if (!(n > 0)) return false
            edit((x) => setTotal(x, n))
            return true
          }} />
        </div>
        <button type="button" className="btn btn-ink mt-5 !min-h-16 w-full text-lg disabled:opacity-40" disabled={broken || taken} onClick={onDone}><Check size={20} /> Save my recipe</button>
        {(broken || taken) && <p className="mt-2">{taken ? 'Change the name at the top first.' : 'Fix the step marked above first.'}</p>}
      </div>

      <div className="hidden self-start lg:sticky lg:top-24 lg:block">
        <p className="mb-2 font-semibold">How it will look</p>
        <h4 className="mb-5 font-display text-4xl [overflow-wrap:anywhere]">{r.name}</h4>
        <Steps recipe={r} amount={r.amount.start} ratio={r.ratio.start} />
      </div>
    </div>
  )
}
