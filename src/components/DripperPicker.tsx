import { Brewer } from './Brewer'
import { DRIPPERS, type DripperId } from '../drippers'
import { useCentred } from '../useCentred'

const FULL = { poured: 1, out: 0.55, plunge: 0, pouring: false }

/** Which dripper do you pour into? One row on phones, all of them at once on wide screens. */
export function DripperPicker({ value, onChange, name, className = '' }: { value: DripperId; onChange: (d: DripperId) => void; name: string; /** How the tiles are laid out when there is room for all of them. */ className?: string }) {
  const row = useCentred<HTMLDivElement>(value)
  return (
    <div ref={row} role="radiogroup" aria-label="Which dripper?" className={`relative -mx-5 flex snap-x scroll-px-5 gap-1.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:overflow-visible lg:px-0 ${className}`}>
      {DRIPPERS.map((d) => {
        const on = d.id === value
        return (
          <label key={d.id} data-on={on || undefined} className={`relative flex w-[5.6rem] shrink-0 cursor-pointer snap-start flex-col items-center gap-1 rounded-xl px-1 pb-2 pt-2.5 text-center transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee lg:w-auto ${on ? 'bg-marigold' : 'bg-sand/60 hover:bg-butter'}`}>
            <input type="radio" name={name} className="sr-only" checked={on} onChange={() => onChange(d.id)} />
            <Brewer bare method="pour-over" dripper={d.id} state={FULL} className="h-14 w-auto max-w-full" />
            <span className="flex min-h-9 items-center text-[.85rem] font-semibold leading-tight">{d.name}</span>
          </label>
        )
      })}
    </div>
  )
}
