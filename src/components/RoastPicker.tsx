import { Bean } from './Bean'
import { explain, ROASTS, type Roast } from '../roast'
import type { Recipe } from '../recipes'

/** The roast on the bag. Sets the heat and the grind to suit. */
export function RoastPicker({ recipe, value, onChange }: { recipe: Recipe; value: Roast | null; onChange: (r: Roast | null) => void }) {
  const on = ROASTS.find((r) => r.id === value)
  return (
    <fieldset className="mt-8">
      <legend className="float-left font-semibold">How dark is your roast?</legend>
      {value && <button type="button" className="float-right -my-2.5 min-h-11 cursor-pointer font-semibold underline underline-offset-4" onClick={() => onChange(null)}>Not sure</button>}
      <div className="clear-both grid grid-cols-5 gap-1.5 pt-2.5">
        {ROASTS.map((r) => (
          <label key={r.id} className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-xl px-0.5 pb-2 pt-2.5 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee ${r.id === value ? 'bg-marigold' : 'bg-sand/60 hover:bg-butter'}`}>
            <input type="radio" name="roast" className="sr-only" checked={r.id === value} onChange={() => onChange(r.id)} />
            <span style={{ color: r.color }}><Bean className="size-7" /></span>
            <span className="flex min-h-8 items-center text-[.8rem] font-semibold leading-tight">{r.name}</span>
          </label>
        ))}
      </div>
      <p className="mt-2.5 min-h-12 text-[.95rem] leading-snug" aria-live="polite">
        {recipe.own ? (on ? `Written for a ${on.name.toLowerCase()} roast. The heat and grind stay as you set them.` : 'It is usually on the bag. It goes on your recipe and your postcard.') : on ? `${on.why} ${recipe.method === 'cold-brew' ? '' : explain(recipe, on.id)}` : 'It is usually on the bag. Pick one and the heat and grind adjust to suit.'}
        {recipe.method === 'espresso' && on?.id === 'light' && ' Try a longer shot too, about 1 to 2.5.'}
      </p>
    </fieldset>
  )
}
