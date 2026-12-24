import { useCallback, useEffect, useState } from 'react'
import { ALL, one, recipe, typed } from './recipes'
import { grindFor, heat, heatText, isRoast, type Roast } from './roast'
import { C40, CUSTOM, findGrinder, GRINDERS, label, microns, settle, steps, type Grinder } from './grinders'

export type Tweak = { amount: number; ratio: number; /** Multiplies the recipe's grind. Below 1 is finer. */ grind: number }
export type Setup = { /** A recipe's id. */ method: string; tweaks: Partial<Record<string, Tweak>>; grinder: string; customClicks: number; /** What the bag says. Null leaves recipes as written. */ roast: Roast | null }
export type Entry = { id: string; date: string; method: string; bean: string; coffee: number; amount: number; ratio: number; clicks: number | null; /** As the grinder shows it. Missing from entries saved before dials were supported. */ setting?: string; grinder: string; verdict: string; roast?: Roast; /** Water temperature, as shown. */ heat?: string; notes?: string[]; /** What to change next time. */ advice?: string[]; /** The recipe with that change already made. */ tweak?: Tweak }

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Private browsing or full storage: the page still works, it just will not remember.
  }
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const defaults = (id: string): Tweak => ({ amount: recipe(id).amount.start, ratio: recipe(id).ratio.start, grind: 1 })

/** Reads ?brew=pour-over&amount=300&ratio=16 from a shared link. */
function fromLink(): { method: string; amount: number; ratio: number; roast: Roast | null } | null {
  if (typeof location === 'undefined') return null
  const q = new URLSearchParams(location.search)
  const r = ALL.find((x) => x.id === q.get('brew'))
  if (!r) return null
  const amount = Number(q.get('amount')) || r.amount.start
  const ratio = Number(q.get('ratio')) || r.ratio.start
  const roast = q.get('roast')
  return { method: r.id, roast: isRoast(roast) ? roast : null, amount: clamp(amount, typed(r).min, typed(r).max), ratio: clamp(ratio, r.ratio.min, r.ratio.max) }
}

function initial(): Setup {
  const base: Setup = { method: 'pour-over', tweaks: {}, grinder: C40.id, customClicks: 0, roast: null }
  const stored = load<Partial<Setup>>('brewsome.setup', {})
  const merged = { ...base, ...stored, tweaks: { ...stored?.tweaks } }
  if (!ALL.some((r) => r.id === merged.method)) merged.method = base.method
  if (merged.grinder !== CUSTOM && !GRINDERS.some((g) => g.id === merged.grinder)) merged.grinder = base.grinder
  if (!isRoast(merged.roast)) merged.roast = null
  const link = fromLink()
  if (!link) return merged
  const { method, amount, ratio, roast } = link
  // Keep the visitor's own grind adjustment; the link only carries the recipe.
  return { ...merged, method, roast: roast ?? merged.roast, tweaks: { ...merged.tweaks, [method]: { ...defaults(method), ...merged.tweaks[method], amount, ratio } } }
}

export function useSetup() {
  const [setup, setSetup] = useState(initial)
  const [diary, setDiary] = useState<Entry[]>(() => {
    const d = load<Entry[]>('brewsome.diary', [])
    return Array.isArray(d) ? d.filter((e) => e && ALL.some((r) => r.id === e.method)) : []
  })
  // A shared link applies once. Left in the address bar, a reload would undo later changes.
  useEffect(() => {
    if (location.search.includes('brew=')) history.replaceState(null, '', location.pathname + location.hash)
  }, [])
  useEffect(() => save('brewsome.setup', setup), [setup])
  useEffect(() => save('brewsome.diary', diary), [diary])

  const r = recipe(setup.method)
  const tweak: Tweak = { ...defaults(r.id), ...setup.tweaks[r.id] }
  const grinder: Grinder | null = findGrinder(setup.grinder, setup.customClicks)
  /** How coarse the recipe wants it for this roast, before any taste adjustments. */
  const target = microns(r.c40, C40) * grindFor(r, setup.roast)
  const water = heatText(r, setup.roast)

  const update = useCallback((patch: Partial<Setup>) => setSetup((s) => ({ ...s, ...patch })), [])
  const setTweak = useCallback((patch: Partial<Tweak>, method?: string) => {
    setSetup((s) => {
      const id = method ?? s.method
      return { ...s, method: id, tweaks: { ...s.tweaks, [id]: { ...defaults(id), ...s.tweaks[id], ...patch } } }
    })
  }, [])

  const coffee = tweak.amount / tweak.ratio
  const grind = grinder && settle(steps(target * tweak.grind, grinder), grinder)
  const clicks = grind && grind.at
  const setting = grinder && clicks !== null ? label(clicks, grinder) : ''
  /** The brew on the bench right now, as a diary entry. */
  const current = (): Entry => ({ id: `${Date.now()}`, date: new Date().toISOString(), method: r.id, bean: '', coffee, amount: one(tweak.amount), ratio: tweak.ratio, clicks, setting: setting || undefined, grinder: grinder?.name ?? '', verdict: '', roast: setup.roast ?? undefined, heat: water })


  return {
    current,
    setup, update, setTweak, recipe: r, tweak, grinder,
    target,
    roast: setup.roast,
    /** Water in °C, or null when cold. */
    heat: heat(r, setup.roast),
    heatText: water,
    setting,
    /** Steps on this grinder. Use `label` or `spoken` to show it. */
    clicks,
    /** Set when the grinder stops before the grind this recipe needs. */
    short: grind ? grind.short : null,
    coffee,
    diary,
    addEntry: (e: Entry) => setDiary((d) => [e, ...d].slice(0, 200)),
    /** Puts a logged brew back on the bench, with its lesson applied. */
    redo: (e: Entry) => setSetup((s) => ({ ...s, method: e.method, roast: e.roast ?? null, tweaks: { ...s.tweaks, [e.method]: e.tweak ?? { amount: e.amount, ratio: e.ratio, grind: 1 } } })),
    removeEntry: (id: string) => setDiary((d) => d.filter((e) => e.id !== id)),
  }
}
export type Bench = ReturnType<typeof useSetup>
