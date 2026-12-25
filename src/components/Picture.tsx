import { Brewer } from './Brewer'
import { Cup } from './Cup'
import { brewAt, type Recipe } from '../recipes'

/** A recipe's picture: the drink for espresso recipes, the brewer near the end of its brew for the rest. */
export function Picture({ recipe: r, className }: { recipe: Recipe; className?: string }) {
  if (r.drink) return <Cup drink={r.drink} className={className} />
  const aero = r.method === 'aeropress'
  return <Brewer bare milk={r.milk} method={r.method} dripper={r.dripper} flipped={aero} state={brewAt(r, r.ratio.start, r.total ? r.total * (aero ? 0.92 : 0.6) : 1)} className={className} />
}
