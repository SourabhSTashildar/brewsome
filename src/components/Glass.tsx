import { Cup } from './Cup'
import { layers } from '../drinks'
import type { Recipe } from '../recipes'

/** The drink cut open, with what goes in it. */
export function Glass({ recipe: r, amount, coffee }: { recipe: Recipe; amount: number; coffee: number }) {
  const d = r.drink!
  const all = layers(d, amount, coffee / (r.amount.start / r.ratio.start)).reverse()
  return (
    <div className="mt-6 grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-5 rounded-2xl bg-butter/60 px-5 py-4 sm:grid-cols-[minmax(0,11rem)_1fr] sm:gap-8">
      <Cup drink={d} className="h-auto w-full" />
      <ul aria-label="In the cup" className="space-y-2">
        {!!d.foam && <li className="flex items-center gap-2.5"><span aria-hidden="true" className="size-4 shrink-0 rounded-full bg-milk ring-1 ring-ink/40" /><span className="flex-1 font-semibold">Foam</span><span>{d.foam} cm</span></li>}
        {all.map((x) => <li key={x.name} className="flex items-center gap-2.5"><span aria-hidden="true" className="size-4 shrink-0 rounded-full ring-1 ring-ink/40" style={{ background: x.color }} /><span className="flex-1 font-semibold">{x.name}</span><span className="tabular-nums">{Math.round(x.grams)} g</span></li>)}
      </ul>
    </div>
  )
}

const DIAL: [string, string][] = [
  ['Under 25 seconds, tastes sour', 'Grind finer.'],
  ['Over 35 seconds, tastes bitter', 'Grind coarser.'],
  ['Right time, too strong', 'Let the shot run a few grams longer.'],
  ['Right time, too thin', 'Stop the shot a few grams sooner.'],
  ['Sprays or runs down one side', 'Level the coffee before you tamp.'],
]

/** Every new bag needs a few shots to settle in. */
export function DialIn() {
  return (
    <div className="mt-3 rounded-2xl bg-river p-5 sm:p-6">
      <h4 className="font-display text-2xl">Dial it in</h4>
      <p className="mt-1 leading-relaxed">Every new bag needs two or three test shots. Keep the coffee and the weight in the cup the same, time the shot, and change one thing at a time.</p>
      <dl className="mt-3 divide-y divide-ink/15">
        {DIAL.map(([when, then]) => <div key={when} className="grid gap-x-4 py-2 sm:grid-cols-2"><dt>{when}</dt><dd className="font-semibold">{then}</dd></div>)}
      </dl>
    </div>
  )
}
