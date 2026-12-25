import { layers } from '../drinks'
import { clock, grams, pourTarget, type Recipe } from '../recipes'

/** What to do, in order. Every recipe is shown this way: ours, the famous ones and the visitor's own. */
export function Steps({ recipe: r, amount, ratio }: { recipe: Recipe; amount: number; ratio: number }) {
  const pours = r.steps.filter((x) => x.pour).length
  // The rest of an espresso drink grows with the coffee, not with a longer shot.
  const extras = r.drink ? layers(r.drink, amount, amount / ratio / (r.amount.start / r.ratio.start)) : []
  return (
    <>
      <p className="rounded-2xl bg-sand/70 p-5 leading-relaxed sm:p-6"><strong className="font-semibold">Before you start.</strong> {r.prep}</p>
      <ol className="mt-3">
        {r.steps.map((s, i) => {
          const to = pourTarget(s, ratio)
          const extra = s.adds === undefined ? null : extras.find((x) => x.name === r.drink!.adds[s.adds!].name)
          return (
            <li key={i} style={{ animationDelay: `${(i + 1) * 60}ms` }} className="animate-rise grid grid-cols-[3.6rem_1fr_auto] gap-x-3 border-b border-ink/15 py-5 last:border-0 sm:grid-cols-[4.5rem_1fr_auto]">
              <span className="pt-1 font-semibold tabular-nums text-ink/75">{r.total ? clock(s.at) : i + 1}</span>
              <div className="min-w-0">
                <h4 className="font-display text-2xl [overflow-wrap:anywhere]">{s.title}</h4>
                {s.text && <p className="mt-1 leading-relaxed [overflow-wrap:anywhere]">{s.text}</p>}
                {s.why && <p className="mt-1.5 max-w-[52ch] text-[.95rem] leading-relaxed text-muted">{s.why}</p>}
              </div>
              {to !== null ? (
                <span className="pt-0.5 text-right">
                  <span className="font-display text-2xl">{Math.round(to * amount)} g</span>
                  {to < 1 || pours > 1 || r.drink ? <span className="block text-sm text-muted">{r.drink ? 'espresso' : 'on the scale'}</span> : null}
                </span>
              ) : extra ? (
                <span className="pt-0.5 text-right">
                  <span className="font-display text-2xl">{grams(Math.round(extra.grams))} g</span>
                  <span className="block text-sm text-muted">{extra.name.toLowerCase()}</span>
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>
      {/* Timed recipes say this when the timer ends. */}
      {!r.total && <p className="mb-6 mt-2 leading-relaxed"><strong className="font-semibold">To finish.</strong> {r.finish}</p>}
    </>
  )
}
