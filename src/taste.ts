import { withRatio, type Recipe } from './recipes'
import type { Tweak } from './useSetup'
import { microns, reading, settle, steps, type Grinder } from './grinders'

/** x: sour (-1) to bitter (1). y: thin (-1) to heavy (1). */
export type Point = { x: number; y: number }
export type Advice = { verdict: string; lines: string[]; next: Partial<Tweak> }

const DEAD = 0.25

export function judge(p: Point, r: Recipe, tweak: Tweak, g: Grinder | null, target: number, heat: number | null): Advice {
  const sour = p.x < -DEAD
  const bitter = p.x > DEAD
  const thin = p.y < -DEAD
  const heavy = p.y > DEAD
  const lots = (v: number) => (Math.abs(v) > 0.7 ? 2 : 1)

  const words = [sour && 'Sour', bitter && 'Bitter', thin && 'Thin', heavy && 'Too strong'].filter(Boolean) as string[]
  if (!words.length) return { verdict: 'Just right', lines: ['Change nothing. Write it down before you forget what you did.'], next: {} }

  const lines: string[] = []
  const next: Partial<Tweak> = {}

  if (sour || bitter) {
    const way = sour ? -1 : 1
    const word = sour ? 'finer' : 'coarser'
    const now = g && settle(steps(target * tweak.grind, g), g).at
    // Past this the grind belongs to a different brewer, so something else has to change.
    const brewLimit = g && Math.round(steps(target * (sour ? 0.75 : 1.3), g))
    const limit = g && settle(brewLimit!, g).at
    const atLimit = now !== null && (sour ? now <= limit! : now >= limit!)
    if (g && now !== null && !atLimit) {
      const wanted = Math.round(steps(microns(now, g) * (1 + way * 0.045 * lots(p.x)), g))
      const moved = sour ? Math.min(now - 1, wanted) : Math.max(now + 1, wanted)
      const to = sour ? Math.max(limit!, moved) : Math.min(limit!, moved)
      const move = Math.abs(to - now)
      next.grind = microns(to, g) / target
      lines.push(g.dial ? `Grind ${word}: set it to ${reading(to, g)} instead of ${reading(now, g)}.` : `Grind ${move} click${move === 1 ? '' : 's'} ${word}: ${to} instead of ${now}.`)
    } else if (atLimit) lines.push(`Leave the grind alone. It is already as ${sour ? 'fine' : 'coarse'} as ${limit !== brewLimit ? 'your grinder goes' : 'this brew should go'}.`)
    else lines.push(`Grind a little ${word}.`)

    const other = r.method === 'cold-brew' ? (sour ? 'leave it two hours longer' : 'strain it two hours sooner') : heat === null ? '' : sour ? (heat >= 99 ? 'give it a little longer' : `use hotter water, about ${Math.min(100, heat + 2)}°C`) : `use cooler water, about ${heat - 2}°C`
    lines.push(atLimit ? `${other[0].toUpperCase()}${other.slice(1)} instead.` : `Still ${sour ? 'sour' : 'bitter'} after that? Then ${other}.`)
  }
  if (thin || heavy) {
    const espresso = r.method === 'espresso'
    const ratio = Math.min(r.ratio.max, Math.max(r.ratio.min, tweak.ratio + (thin ? -1 : 1) * r.ratio.step * lots(p.y)))
    if (ratio === tweak.ratio) lines.push(`You are already at the ${thin ? 'strongest' : 'lightest'} we would go. Try different beans.`)
    else {
      const changed = withRatio(r, tweak.amount, tweak.ratio, ratio)
      Object.assign(next, changed)
      const g = (n: number) => Math.round((tweak.amount / n) * 10) / 10
      lines.push(
        espresso
          ? `Same coffee, ${thin ? 'shorter' : 'longer'} shot: stop at ${Math.round(changed.amount)} g instead of ${Math.round(tweak.amount)} g.`
          : `Use ${thin ? 'more' : 'less'} coffee: ${g(ratio)} g instead of ${g(tweak.ratio)} g.`,
      )
    }
  }
  return { verdict: words.join(' and ').replace(/ and (.)/, (_, c: string) => ` and ${c.toLowerCase()}`), lines, next }
}
