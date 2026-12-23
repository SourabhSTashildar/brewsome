import { profile, type Recipe } from '../recipes'

/** The shape of a brew: what the scale reads over time. */
export function Profile({ recipe: r, className }: { recipe: Recipe; className?: string }) {
  const line = profile(r, r.ratio.start).map(([t, v]) => [(t / r.total) * 200, 58 - v * 52])
  const d = line.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  return (
    <svg viewBox="0 0 200 60" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d={`${d}V60H0z`} fill="#f6b92f" />
      <path d={d} fill="none" stroke="#35211a" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}
