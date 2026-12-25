import { useId } from 'react'
import { layers, type Drink } from '../drinks'

const line = { stroke: '#35211a', strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** An espresso drink in its glass, cut open. Bigger drinks get a bigger glass. Same frame as the brewers, so either fits anywhere. */
export function Cup({ drink: d, className }: { drink: Drink; className?: string }) {
  const id = useId()
  // Volume grows with the cube of the size.
  const k = Math.cbrt(d.cup / 280)
  const [w, h] = [236 * k, 290 * k]
  const base = 416
  const top = base - h
  const [l, r] = [190 - w / 2, 190 + w / 2]
  const glass = `M${l} ${top}L${l + 14 * k} ${base - 18 * k}q2 ${18 * k} ${20 * k} ${18 * k}H${r - 34 * k}q${18 * k} 0 ${20 * k} ${-18 * k}L${r} ${top}z`
  const all = layers(d)
  const grams = all.reduce((n, x) => n + x.grams, 0)
  // A 280 ml glass is about 6.3 cm deep.
  const foam = ((d.foam ?? 0) / (6.3 * k)) * h
  const liquid = Math.min((grams / d.cup) * h, h * 0.95 - foam)
  let y = base
  return (
    <svg viewBox="0 0 380 446" className={className} aria-hidden="true">
      <ellipse cx="190" cy={base + 2} rx={w * 0.72} ry="13" fill="#fffdf8" {...line} />
      <path d={`M${r - 5 * k} ${top + h * 0.24}c${62 * k} ${-12 * k} ${62 * k} ${h * 0.5} ${-6 * k} ${h * 0.46}`} fill="none" {...line} strokeWidth={13 * k} />
      <clipPath id={id}><path d={glass} /></clipPath>
      <path d={glass} fill="rgba(255,253,248,.75)" />
      <g clipPath={`url(#${id})`}>
        {all.map((x) => {
          const t = (x.grams / grams) * liquid
          y -= t
          return <rect key={x.name} x="0" y={y} width="380" height={t + 0.5} fill={x.color} />
        })}
        {foam > 0 ? <rect x="0" y={y - foam} width="380" height={foam} fill="#fffdf8" /> : <rect x="0" y={y} width="380" height={7 * k} fill="#c98a45" />}
        {foam > 0 && <path d={`M0 ${y}H380`} {...line} strokeWidth="1.5" opacity=".3" />}
      </g>
      <path d={glass} fill="none" {...line} />
      <g fill="none" stroke="#35211a" strokeWidth="4" strokeLinecap="round" opacity=".4">
        {[-1, 1].map((i) => <path key={i} d={`M${190 + i * 24 * k} ${top - 18}c-13-15 13-24 0-42`} />)}
      </g>
    </svg>
  )
}
