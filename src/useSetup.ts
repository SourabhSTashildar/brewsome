import { useCallback, useEffect, useState } from 'react'
import { ALL, fits, inDripper, one, recipe, recipesFor, typed, type MethodId, type Recipe } from './recipes'
import { isDripper, type DripperId } from './drippers'
import { applyTweak, build, check, defaultName, freeName, fromQuery, LIMIT, nameOf, newId, same, uniqueNames, POURED, template, toOwn, type Own } from './own'
import { grindFor, heat, heatText, isRoast, type Roast } from './roast'
import { C40, CUSTOM, findGrinder, GRINDERS, label, microns, settle, steps, type Grinder } from './grinders'

export type Tweak = { amount: number; ratio: number; /** Multiplies the recipe's grind. Below 1 is finer. */ grind: number }
export type Setup = { /** A recipe's id. */ method: string; tweaks: Partial<Record<string, Tweak>>; /** The dripper they pour into. */ dripper: DripperId; grinder: string; customClicks: number; /** What the bag says. Null leaves recipes as written. */ roast: Roast | null; /** Recipes the visitor wrote, newest first. */ mine: Own[] }
export type Entry = { id: string; date: string; method: string; /** Pour over only: what it was made in. */ dripper?: DripperId; /** How the recipe's grind was adjusted for this brew. */ grind?: number; bean: string; coffee: number; amount: number; ratio: number; clicks: number | null; /** As the grinder shows it. Missing from entries saved before dials were supported. */ setting?: string; grinder: string; verdict: string; roast?: Roast; /** Water temperature, as shown. */ heat?: string; notes?: string[]; /** What to change next time. */ advice?: string[]; /** The recipe with that change already made. */ tweak?: Tweak; /** The visitor's own recipe, as it was for this brew. */ own?: Own }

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
export const defaults = (r: Recipe): Tweak => ({ amount: r.amount.start, ratio: r.ratio.start, grind: 1 })

/** Reads ?brew=pour-over&amount=300&ratio=16 from a link. The site no longer makes these, but ones already sent still open. */
function fromLink(): { method: string; dripper?: DripperId; amount: number; ratio: number; roast: Roast | null } | null {
  if (typeof location === 'undefined') return null
  const q = new URLSearchParams(location.search)
  const r = ALL.find((x) => x.id === q.get('brew'))
  if (!r) return null
  const amount = Number(q.get('amount')) || r.amount.start
  const ratio = Number(q.get('ratio')) || r.ratio.start
  const roast = q.get('roast')
  const own = q.get('with')
  return { method: r.id, dripper: isDripper(own) ? own : r.dripper, roast: isRoast(roast) ? roast : null, amount: clamp(amount, typed(r).min, typed(r).max), ratio: clamp(ratio, r.ratio.min, r.ratio.max) }
}

/** A recipe that arrived in a link joins the visitor's own, unless it is already there. */
function shared(mine: Own[]): { mine: Own[]; id: string } | null {
  const own = typeof location === 'undefined' ? null : fromQuery(new URLSearchParams(location.search))
  if (!own) return null
  const known = mine.find((o) => same(o, own))
  return known ? { mine, id: known.id } : { mine: [{ ...own, name: freeName(nameOf(own), mine) }, ...mine], id: own.id }
}

function initial(): Setup {
  const base: Setup = { method: 'pour-over', dripper: 'v60', tweaks: {}, grinder: C40.id, customClicks: 0, roast: null, mine: [] }
  const stored = load<Partial<Setup>>('brewsome.setup', {})
  const merged = { ...base, ...stored, tweaks: { ...stored?.tweaks } }
  merged.mine = (Array.isArray(merged.mine) ? merged.mine : []).map(check).filter((o) => o !== null)
  if (!isDripper(merged.dripper)) merged.dripper = base.dripper
  merged.mine = uniqueNames(merged.mine)
  const gift = shared(merged.mine)
  if (gift) return { ...merged, mine: gift.mine, method: gift.id }
  if (![...ALL, ...merged.mine].some((r) => r.id === merged.method)) merged.method = base.method
  if (merged.grinder !== CUSTOM && !GRINDERS.some((g) => g.id === merged.grinder)) merged.grinder = base.grinder
  if (!isRoast(merged.roast)) merged.roast = null
  const link = fromLink()
  if (!link) return merged
  const { method, amount, ratio, roast } = link
  // Keep the visitor's own grind adjustment; the link only carries the recipe.
  return { ...merged, method, dripper: link.dripper ?? merged.dripper, roast: roast ?? merged.roast, tweaks: { ...merged.tweaks, [method]: { ...defaults(recipe(method)), ...merged.tweaks[method], amount, ratio } } }
}

export function useSetup() {
  /** What is typed in the recipe search. */
  const [query, setQuery] = useState('')
  const [setup, setSetup] = useState(initial)
  const [diary, setDiary] = useState<Entry[]>(() => {
    const d = load<Entry[]>('brewsome.diary', [])
    return Array.isArray(d) ? d.map((e) => (e?.own ? { ...e, own: check(e.own) ?? undefined } : e)).filter((e) => e && (e.own || ALL.some((r) => r.id === e.method))) : []
  })
  // A link applies once: left in the address bar, a reload would undo later changes. It opens at the recipe.
  useEffect(() => {
    if (/[?&](brew|my)=/.test(location.search)) history.replaceState(null, '', `${location.pathname}#recipe`)
  }, [])
  useEffect(() => save('brewsome.setup', setup), [setup])
  useEffect(() => save('brewsome.diary', diary), [diary])

  const own = setup.mine.find((o) => o.id === setup.method) ?? null
  const r = own ? build(own) : inDripper(recipe(setup.method), setup.dripper)
  const tweak: Tweak = { ...defaults(r), ...setup.tweaks[r.id] }
  const roast = own ? own.roast : setup.roast
  const grinder: Grinder | null = findGrinder(setup.grinder, setup.customClicks)
  /** How coarse the recipe wants it for this roast, before any taste adjustments. */
  const target = microns(r.c40, C40) * grindFor(r, roast)
  const water = heatText(r, roast)

  const update = useCallback((patch: Partial<Setup>) => setSetup((s) => ({ ...s, ...patch })), [])
  const setTweak = useCallback((patch: Partial<Tweak>, method?: string) => {
    setSetup((s) => {
      const id = method ?? s.method
      const mine = s.mine.find((o) => o.id === id)
      return { ...s, method: id, tweaks: { ...s.tweaks, [id]: { ...defaults(mine ? build(mine) : recipe(id)), ...s.tweaks[id], ...patch } } }
    })
  }, [])

  /** Changes the recipe being written. Whatever was adjusted on the bench becomes part of it first. */
  const editOwn = useCallback((change: (o: Own) => Own) => {
    setSetup((s) => {
      const { [s.method]: t, ...tweaks } = s.tweaks
      return { ...s, tweaks, mine: s.mine.map((o) => (o.id === s.method ? { ...change(t ? applyTweak(o, t) : o), fresh: undefined } : o)) }
    })
  }, [])
  // An untouched recipe is not worth keeping once you look elsewhere.
  const kept = (s: Setup) => uniqueNames(s.mine.filter((o) => !o.fresh), s.method)
  const startOwn = (o: Own) => setSetup((s) => ({ ...s, method: o.id, mine: [{ ...o, name: freeName(o.name, kept(s)) }, ...kept(s)] }))
  /** The recipe in progress, if there is one: written, but not brewed or shared yet. */
  const wip = setup.mine.find((o) => !o.done && !o.shared && !o.fresh) ?? null
  /** Opens the recipe in progress, else the latest, else a new one for this brewer. */
  const goOwn = () => {
    const last = wip ?? kept(setup)[0]
    if (last) setSetup((s) => ({ ...s, method: last.id }))
    else startOwn(template(POURED.includes(r.method) ? r.method : 'pour-over', r.dripper))
  }
  const goFollow = (id: string) => setSetup((s) => ({ ...s, method: id, mine: kept(s) }))

  const coffee = tweak.amount / tweak.ratio
  const grind = grinder && settle(steps(target * tweak.grind, grinder), grinder)
  const clicks = grind && grind.at
  const setting = grinder && clicks !== null ? label(clicks, grinder) : ''
  /** The brew on the bench right now, as a diary entry. */
  const current = (): Entry => ({ id: `${Date.now()}`, date: new Date().toISOString(), method: r.id, dripper: r.dripper, grind: tweak.grind, bean: '', coffee, amount: one(tweak.amount), ratio: tweak.ratio, clicks, setting: setting || undefined, grinder: grinder?.name ?? '', verdict: '', roast: roast ?? undefined, heat: water, own: own ?? undefined })

  return {
    current,
    setup, update, setTweak, recipe: r, tweak, grinder,
    own, wip, query, setQuery, editOwn, goOwn, goFollow,
    /** Chooses a dripper and opens its first recipe, or keeps this one when the dripper has none of its own. */
    pickDripper: (d: DripperId) => setSetup((s) => {
      const list = recipesFor(d)
      const next = list[0].dripper !== d && fits(recipe(s.method), d) ? s.method : list[0].id
      return { ...s, dripper: d, method: next }
    }),
    /** Brewed or shared, so the next one can be started. */
    finishOwn: (id: string) => setSetup((s) => (s.mine.some((o) => o.id === id && !o.done) ? { ...s, mine: s.mine.map((o) => (o.id === id ? { ...o, done: true } : o)) } : s)),
    /** Recipes worth listing: everything the visitor changed or was sent. */
    mine: setup.mine.filter((o) => !o.fresh),
    /** No room for another recipe. */
    full: setup.mine.filter((o) => !o.fresh).length >= LIMIT.saved,
    newOwn: (m: MethodId, d?: DripperId) => startOwn(template(m, d)),
    /** Turns what is on the bench into a recipe of the visitor's own. */
    copyOwn: () => {
      const o: Own = { ...toOwn(r, tweak, { heat: heat(r, roast), um: grinder && grind ? microns(grind.at, grinder) : target * tweak.grind, roast }), name: r.by ? `My ${r.name.replace(/^The /, '')}`.slice(0, 32) : defaultName(r), fresh: undefined }
      startOwn(o)
      return o.id
    },
    dropOwn: (id: string) => setSetup((s) => { const mine = s.mine.filter((o) => o.id !== id); return { ...s, mine, method: s.method === id ? (mine[0]?.id ?? 'pour-over') : s.method } }),
    target,
    roast,
    /** Water in °C, or null when cold. */
    heat: heat(r, roast),
    heatText: water,
    setting,
    /** Steps on this grinder. Use `label` or `spoken` to show it. */
    clicks,
    /** Set when the grinder stops before the grind this recipe needs. */
    short: grind ? grind.short : null,
    coffee,
    diary,
    addEntry: (e: Entry) => {
      setDiary((d) => [e, ...d].slice(0, 200))
      if (e.own) setSetup((s) => ({ ...s, mine: s.mine.map((o) => (o.id === e.own!.id ? { ...o, done: true } : o)) }))
    },
    /** Puts a logged brew back on the bench, with its lesson applied. */
    redo: (e: Entry) => {
      // An open search would hide the recipe.
      setQuery('')
      setSetup((s) => {
        if (e.own) {
          // Changed or deleted since? Then this brew's version comes back next to it.
          const now = s.mine.find((o) => same(o, e.own!))
          const o: Own = now ?? { ...e.own, id: s.mine.some((x) => x.id === e.own!.id) ? newId() : e.own.id, fresh: undefined, done: true }
          return { ...s, method: o.id, mine: now ? s.mine : [{ ...o, name: freeName(nameOf(o), s.mine) }, ...s.mine], tweaks: { ...s.tweaks, [o.id]: e.tweak ?? { amount: e.amount, ratio: e.ratio, grind: 1 } } }
        }
        return { ...s, method: e.method, dripper: e.dripper ?? s.dripper, roast: e.roast ?? null, tweaks: { ...s.tweaks, [e.method]: e.tweak ?? { amount: e.amount, ratio: e.ratio, grind: 1 } } }
      })
    },
    removeEntry: (id: string) => setDiary((d) => d.filter((e) => e.id !== id)),
  }
}
export type Bench = ReturnType<typeof useSetup>
