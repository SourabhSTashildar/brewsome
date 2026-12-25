import { ALL, brewer, fits, inDripper, METHOD, one, pourTarget, recipe, recipesFor, typed, type MethodId, type Recipe } from './recipes'
import { dripper, DRIPPERS, flow, holds, isDripper, type DripperId } from './drippers'
import { C40, GRINDERS, microns, steps as clicksAt } from './grinders'
import { isRoast, type Roast } from './roast'
import type { Entry, Tweak } from './useSetup'

// Recipes people write themselves. Turned into a normal Recipe, so the timer, drawing, log and postcard all work with them.
export type OwnStep = { title: string; at: number; /** What the scale reads when this pour ends. Null for a step without water. */ to: number | null; /** What to do, in the writer's words. We fill it in when it is empty. */ text?: string }
export type Own = {
  id: string
  name: string
  method: MethodId
  /** Pour over only. */
  dripper?: DripperId
  coffee: number
  /** Grind size in microns, so it carries over to any grinder. */
  um: number
  heat: number
  roast: Roast | null
  /** In order. The first is at 0:00, and the last pour is the total water. */
  steps: OwnStep[]
  /** When it is done, in seconds. */
  total: number
  /** The recipe it started from. */
  from?: string
  /** Not touched yet, so it can be thrown away. */
  fresh?: boolean
  /** Brewed or shared at least once. Until then it is in progress, and only one recipe can be. */
  done?: boolean
  /** Arrived in a link. */
  shared?: boolean
}

/** Brewers where you pour water by hand. The espresso machine and the fridge do their own thing. */
export const POURED: MethodId[] = ['pour-over', 'aeropress', 'french-press', 'filter', 'phin']
export const LIMIT = { coffee: [3, 120], water: [20, 2000], heat: [60, 100], um: [100, 1700], total: [10, 3600], steps: 12, saved: 40 } as const
const clamp = (n: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, n))

export const waterOf = (o: Pick<Own, 'steps'>) => o.steps.reduce((w, s) => s.to ?? w, 0)
export const duration = (s: number) => (s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60}` : ''}`)

const NTH = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth']
export const lastPour = (o: Own) => o.steps.reduce((k, s, i) => (s.to === null ? k : i), 0)
/** Time order, starting at zero, with room at the end. */
function tidy(o: Own): Own {
  const steps = [...o.steps].sort((a, b) => a.at - b.at).map((s, i) => (i ? s : { ...s, at: 0 }))
  return { ...o, steps, total: Math.max(o.total, steps[steps.length - 1].at + 10) }
}

/** A new total keeps the shape of the brew: every pour grows or shrinks with it. */
export function setWater(o: Own, water: number): Own {
  const k = water / waterOf(o)
  const last = lastPour(o)
  return { ...o, steps: o.steps.map((s, i) => (s.to === null ? s : { ...s, to: i === last ? Math.round(water) : Math.round(s.to * k) })) }
}
export const setStep = (o: Own, i: number, patch: Partial<OwnStep>) => tidy({ ...o, steps: o.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
export const setTotal = (o: Own, total: number) => tidy({ ...o, total: clamp(total, LIMIT.total) })

/** Splits the last pour in two, so the total water stays what it was. */
export function addPour(o: Own): Own {
  const last = lastPour(o)
  const water = waterOf(o)
  const before = o.steps.slice(0, last).reduce((w, s) => s.to ?? w, 0)
  const pours = o.steps.filter((s) => s.to !== null).length
  const bloom = /bloom/i.test(o.steps[0].title)
  const at = o.steps[last].at + 30
  const steps = o.steps.slice(0, last + 1).map((s, i) => (i === last ? { ...s, to: Math.round((before + water) / 2), text: undefined } : s))
  // Whatever came after the last pour now comes after this one.
  const later = o.steps.slice(last + 1).map((s) => ({ ...s, at: s.at + 30 }))
  return tidy({ ...o, total: o.total + 30, steps: [...steps, { title: `${NTH[bloom ? pours - 1 : pours] ?? 'Next'} pour`, at, to: water }, ...later] })
}
/** The most likely thing to add next: a Switch gets closed and then opened. */
function actionFor(o: Own) {
  const valve = o.dripper && dripper(o.dripper).valve
  if (valve === 'cup') return o.steps.some((s) => /on your cup/i.test(s.title)) ? 'Swirl' : 'Set it on your cup'
  if (valve) return o.steps.reduce((shut, s) => (/close/i.test(s.title) ? true : /open/i.test(s.title) ? false : shut), false) ? 'Open the switch' : 'Close the switch'
  return o.method === 'aeropress' ? 'Press' : o.method === 'french-press' ? 'Stir' : 'Swirl'
}
export function addAction(o: Own): Own {
  const at = o.steps[o.steps.length - 1].at + 15
  return tidy({ ...o, total: Math.max(o.total, at + 20), steps: [...o.steps, { title: actionFor(o), at, to: null }] })
}
/** The water of a removed last pour goes to the one before it. */
export function dropStep(o: Own, i: number): Own {
  const water = waterOf(o)
  const steps = o.steps.filter((_, j) => j !== i)
  const last = lastPour({ ...o, steps })
  return tidy({ ...o, steps: steps.map((s, j) => (j === last && s.to !== null ? { ...s, to: water } : s)) })
}

/** What is wrong with each step, if anything. */
export function problems(o: Own): (string | null)[] {
  let have = 0
  return o.steps.map((s, i) => {
    if (i && s.at === o.steps[i - 1].at) return 'Starts at the same time as the step before it.'
    if (s.to === null) return null
    const was = have
    have = Math.max(have, s.to)
    return s.to <= was ? `The scale already says ${was} g here, so this has to be more.` : null
  })
}

/** What a step says when its writer left that empty. */
export function sayStep(s: OwnStep, last: boolean): string {
  if (s.text?.trim()) return s.text.trim()
  if (s.to !== null) return /bloom|wet/i.test(s.title) ? 'Wet all the grounds, then wait.' : last ? 'Same slow circles, up to the full weight.' : 'Slow circles from the middle outwards.'
  const known: [RegExp, string][] = [[/close/i, 'Now it steeps.'], [/open|on your cup/i, 'Let it drain.'], [/press|plunge/i, 'Press down slowly and steadily.'], [/swirl/i, 'One gentle swirl to level the coffee.'], [/stir/i, 'Stir gently, right to the bottom.'], [/flip|turn/i, 'Hold it to the cup and turn both over in one move.'], [/drain|draw/i, 'Let it run through.'], [/wait|steep/i, 'Leave it alone.']]
  return known.find(([re]) => re.test(s.title))?.[1] ?? ''
}

const built = new WeakMap<Own, Recipe>()
/** The same recipe in the form the rest of the site uses. */
export function build(o: Own): Recipe {
  const done = built.get(o)
  if (done) return done
  const water = Math.max(1, waterOf(o))
  const ratio = water / o.coffee
  const step = ratio < 8 ? 0.5 : 1
  const fast = o.method === 'aeropress' || o.method === 'french-press'
  const endOf = (i: number) => o.steps[i + 1]?.at ?? o.total
  let have = 0
  const steps = o.steps.map((s, i) => {
    if (s.to === null) return { at: s.at, title: s.title || 'Next', text: sayStep(s, false) }
    const more = Math.max(0, s.to - have)
    have = s.to
    return { at: s.at, title: s.title || 'Pour', text: sayStep(s, i > 0 && s.to === water), pour: { to: s.to / water, /* Whole seconds, because the timer only signals on those. */ over: Math.max(2, Math.min(Math.round(more / (fast ? 15 : 7)), Math.round((endOf(i) - s.at) * 0.8))) } }
  })
  // The drawing: water runs through between pours, or waits for the press.
  const press = o.steps.find((s) => s.to === null && /press|plunge/i.test(s.title))?.at ?? Math.max(o.steps[o.steps.length - 1].at + 5, o.total - 25)
  const pours = steps.filter((s) => s.pour)
  const drip: Recipe['out'] = [[Math.min(8, o.total / 4), 0]]
  pours.forEach((s, i) => i && s.at > drip[drip.length - 1][0] && drip.push([s.at, (pours[i - 1].pour!.to as number) * 0.85]))
  drip.push([o.total, 1])
  const through = o.method === 'pour-over' && pours.length ? flow(pours.map((s) => ({ at: s.at, to: s.pour!.to as number, over: s.pour!.over })), o.total, holds(o.steps, o.total, o.dripper)) : drip
  const from = o.from ? recipe(o.from) : null
  const house = recipe(o.method)
  const flip = o.steps.find((s) => s.to === null && /flip|turn/i.test(s.title))?.at
  // What to do before and after comes from the recipe it started from, for as long as it is brewed in the same thing.
  const base = from && from.method === o.method && (!o.dripper || from.dripper === o.dripper || fits(from, o.dripper)) ? from : house
  const upright = 'Rinse a paper filter in the cap and screw it on. Stand the AeroPress on your cup, add the coffee and zero the scale.'
  const prep = o.method !== 'aeropress' || !!base.flipAt === !!flip ? base.prep : flip ? house.prep : upright
  // A finish that names a time is wrong once the timing has changed.
  const finish = o.total !== base.total && /\d:\d\d|\bthree minutes/.test(base.finish) ? house.finish : base.finish
  const r: Recipe = {
    id: o.id, method: o.method, dripper: o.dripper, own: o, name: nameOf(o), note: o.shared ? 'Sent to you by a friend.' : from?.by ? `Yours, starting from ${from.name} by ${from.by}.` : 'Your own recipe.',
    temp: `${o.heat}°C`, time: duration(o.total), grind: grindName(o.um), c40: clicksAt(o.um, C40), roast: o.roast ?? undefined, milk: base.milk, topUp: base.topUp,
    ratio: { start: ratio, min: Math.max(Math.min(0.5, ratio), ratio - 4 * step), max: ratio + 4 * step, step }, amount: { start: water, min: Math.max(20, water / 2), max: Math.min(LIMIT.water[1], water * 2), step: 10, label: 'Water' },
    prep,
    flipAt: flip, steps, total: o.total,
    out: o.method === 'french-press' ? [] : fast ? [[press, 0], [o.total, 1]] : through,
    plunge: fast ? [[press, 0], [o.total, 1]] : undefined,
    finish,
  }
  built.set(o, r)
  return r
}

/** The recipe a logged brew used. Your own are stored with the brew, so later edits do not rewrite history. */
export const recipeOf = (e: Entry) => (e.own ? build(e.own) : inDripper(recipe(e.method), e.dripper))

/** How far a recipe's amount can go at this strength. Your own also stays within what a link can carry. */
export function rangeOf(r: Recipe, ratio: number) {
  const { min, max } = typed(r)
  if (!r.own) return { min, max }
  return { min: Math.ceil(Math.max(min, LIMIT.coffee[0] * ratio) - 1e-6), max: Math.floor(Math.min(max, LIMIT.water[1], LIMIT.coffee[1] * ratio) + 1e-6) }
}
/** How strong and how light it can go at this amount. */
export const strengths = (r: Recipe, amount: number) =>
  r.own ? { min: Math.max(r.ratio.min, amount / LIMIT.coffee[1]), max: Math.min(r.ratio.max, amount / LIMIT.coffee[0]) } : { min: r.ratio.min, max: r.ratio.max }
/** Brings a brew that is too big within the limits, water and coffee together, so it tastes the same. */
const shrink = (water: number, ratio: number) => water * Math.min(1, LIMIT.water[1] / water, LIMIT.coffee[1] / (water / ratio))

/** A recipe with its current amounts, ready to be changed freely. */
export function toOwn(r: Recipe, t: Tweak, o: { heat: number | null; um: number; roast: Roast | null }): Own {
  const amount = shrink(t.amount, t.ratio)
  const steps = r.steps.map((s): OwnStep => {
    const to = pourTarget(s, t.ratio)
    return { title: s.title, at: s.at, to: to === null ? null : Math.max(1, Math.round(to * amount)), text: s.text.slice(0, 120) }
  })
  return { id: newId(), name: defaultName(r), method: r.method, dripper: r.dripper, coffee: one(amount / t.ratio), um: Math.round(clamp(o.um, LIMIT.um)), heat: o.heat ?? 94, roast: o.roast, steps, total: r.total, from: r.by ? r.id : undefined, fresh: true }
}
/** "My Kalita Wave": what a recipe is called until its writer names it. */
export const defaultName = (o: Pick<Own, 'method' | 'dripper'>) => `My ${o.dripper && o.dripper !== 'other' ? brewer(o) : METHOD[o.method].said}`
const DEFAULTS = new Set([...POURED.map((method) => defaultName({ method })), ...DRIPPERS.map((d) => defaultName({ method: 'pour-over', dripper: d.id }))])
/** A name without the number we add to tell two apart: "My Hario Neo 2" is "My Hario Neo". */
export const baseName = (name: string) => name.trim().replace(/ \d+$/, '')
/** What a recipe is called, also when its writer left the name empty. */
export const nameOf = (o: Own) => o.name.trim() || defaultName(o)
const plainName = (name: string) => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()
/** Whether another of their recipes already has this one's name. Capitals and spaces make no difference. */
export const nameTaken = (o: Own, mine: Own[]) => mine.some((x) => x.id !== o.id && plainName(nameOf(x)) === plainName(nameOf(o)))
/** The name itself, or the next free number after it. */
export function freeName(name: string, others: Own[]): string {
  const used = new Set(others.map((o) => plainName(nameOf(o))))
  if (!used.has(plainName(name))) return name
  // "Deep 27" is a whole name, so only drop a number when what is left is one of theirs.
  const base = used.has(plainName(baseName(name))) ? baseName(name) : name.trim()
  for (let n = 2; ; n++) {
    const next = `${[...base].slice(0, 32 - ` ${n}`.length).join('').trim()} ${n}`
    if (!used.has(plainName(next))) return next
  }
}
/** Gives every recipe a name of its own. The older one keeps its name, and `last` is always the one to change. */
export function uniqueNames(mine: Own[], last?: string): Own[] {
  const named = new Map<string, Own>()
  for (const o of [...mine].reverse().sort((a, b) => Number(a.id === last) - Number(b.id === last))) {
    const others = [...named.values()]
    named.set(o.id, nameTaken(o, others) ? { ...o, name: freeName(nameOf(o), others) } : o)
  }
  return mine.map((o) => named.get(o.id)!)
}
/** Moves a recipe to another brewer. A name we gave it moves along; one they chose stays. */
export function setBrewer(o: Own, method: MethodId, d: DripperId | undefined, mine: Own[]): Own {
  const next = { ...o, method, dripper: method === 'pour-over' ? d ?? o.dripper ?? 'v60' : undefined }
  return { ...next, name: DEFAULTS.has(o.name.trim()) || DEFAULTS.has(baseName(o.name)) ? freeName(defaultName(next), mine.filter((x) => x.id !== o.id)) : o.name }
}
export const template = (m: MethodId, d: DripperId = 'v60') => {
  const r = m === 'pour-over' ? inDripper(recipesFor(d)[0], d) : recipe(m)
  return toOwn(r, { amount: r.amount.start, ratio: r.ratio.start, grind: 1 }, { heat: parseInt(r.temp), um: microns(r.c40, C40), roast: null })
}
export const newId = () => `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

/** Taste advice, applied to the recipe itself. */
export function applyTweak(o: Own, p: Partial<Tweak>): Own {
  const ratio = p.ratio ?? waterOf(o) / o.coffee
  const water = shrink(p.amount ?? waterOf(o), ratio)
  const next = Math.round(water) === waterOf(o) ? o : setWater(o, water)
  return { ...next, coffee: one(clamp(water / ratio, LIMIT.coffee)), um: Math.round(clamp(o.um * (p.grind ?? 1), LIMIT.um)) }
}

/** The recipe itself, whatever its id, as it survives a trip through a link: no added number, and our own wording counts as left empty. */
export const same = (a: Own, b: Own) => print(a) === print(b)
const plainText = (s: string) => s.replace(/[_~]/g, ' ').trim()
const print = (o: Own) => JSON.stringify([baseName(nameOf(o)), o.method, o.dripper, o.coffee, o.um, o.heat, o.steps.map((s, i) => [s.at, s.to, plainText(s.title), plainText(sayStep(s, i > 0 && i === lastPour(o)))]), o.total, o.roast])

/** Makes sense of a saved or shared recipe, or rejects it. */
export function check(x: unknown): Own | null {
  const o = x as Partial<Own> | null
  if (!o || typeof o !== 'object' || !POURED.includes(o.method as MethodId) || !Array.isArray(o.steps)) return null
  const num = (n: unknown, range: readonly [number, number], or: number) => (typeof n === 'number' && Number.isFinite(n) ? clamp(n, range) : or)
  const steps = o.steps.slice(0, LIMIT.steps).filter((s) => s && Number.isFinite(s.at)).map((s): OwnStep => ({
    title: String(s.title ?? '').slice(0, 24), at: Math.round(clamp(s.at, [0, 3590])), to: s.to === null ? null : Math.round(num(s.to, [1, LIMIT.water[1]], 1)), text: typeof s.text === 'string' && s.text.trim() ? s.text.slice(0, 120) : undefined,
  }))
  if (!steps.some((s) => s.to !== null)) return null
  const kind = { method: o.method as MethodId, dripper: o.method === 'pour-over' ? (isDripper(o.dripper) ? o.dripper : 'v60') : undefined }
  const name = String(o.name ?? '').slice(0, 32)
  return tidy({
    id: typeof o.id === 'string' && /^my-\w{4,24}$/.test(o.id) ? o.id : newId(), name: DEFAULTS.has(name.trim()) ? defaultName(kind) : name, ...kind,
    coffee: one(num(o.coffee, LIMIT.coffee, 15)), um: Math.round(num(o.um, LIMIT.um, 600)), heat: Math.round(num(o.heat, LIMIT.heat, 94)), roast: isRoast(o.roast) ? o.roast : null,
    steps, total: Math.round(num(o.total, LIMIT.total, 180)), from: ALL.some((r) => r.id === o.from) ? o.from : undefined, fresh: o.fresh === true || undefined, done: o.done === true || undefined, shared: o.shared === true || undefined,
  })
}

/** A whole recipe in a link: ?my=pour-over&n=Morning&c=20&g=600&t=94&e=195&s=0-50-Bloom_45-120-First pour */
export function ownQuery(o: Own): Record<string, string> {
  const steps = o.steps.map((s, i) => `${s.at}-${s.to ?? 'x'}-${s.title.replace(/[_~]/g, ' ')}${s.text?.trim() && s.text.trim() !== sayStep({ ...s, text: '' }, i > 0 && i === lastPour(o)) ? `~${s.text.trim().replace(/[_~]/g, ' ')}` : ''}`).join('_')
  return { my: o.method, ...(o.dripper && { d: o.dripper }), n: o.name.trim(), c: String(o.coffee), g: String(o.um), t: String(o.heat), e: String(o.total), s: steps, ...(o.roast && { roast: o.roast }), ...(o.from && { o: o.from }) }
}
export function fromQuery(q: URLSearchParams): Own | null {
  if (!q.get('my')) return null
  const steps = (q.get('s') ?? '').split('_').map((x) => x.match(/^(\d+)-(\d+|x)-(.*)$/)).filter((m) => m !== null).map((m) => ({ at: Number(m[1]), to: m[2] === 'x' ? null : Number(m[2]), title: m[3].split('~')[0], text: m[3].split('~')[1] }))
  return check({ method: q.get('my'), dripper: q.get('d') ?? undefined, name: q.get('n'), coffee: Number(q.get('c')), um: Number(q.get('g')), heat: Number(q.get('t')), total: Number(q.get('e')), steps, roast: q.get('roast'), from: q.get('o') ?? undefined, shared: true })
}
/** Everything in a link that brings someone to this exact brew. */
export const linkTo = (r: Recipe, amount: number, ratio: number, roast?: Roast | null, /** The visitor's own grind adjustment. Only their own recipes carry it. */ grind = 1) =>
  new URLSearchParams(r.own ? ownQuery(applyTweak(r.own, { amount, ratio, grind })) : { brew: r.id, amount: String(one(amount)), ratio: String(Math.round(ratio * 100) / 100), ...(r.writtenFor && { with: r.dripper! }), ...(roast && { roast }) }).toString()

/** The link to a logged brew, with the grind it was made with. */
export function linkToEntry(e: Entry) {
  // Brews logged before the grind adjustment was kept: read it off the grinder.
  const g = e.own && e.grind === undefined && e.clicks !== null ? GRINDERS.find((x) => x.name === e.grinder) : undefined
  const moved = g && e.clicks !== Math.round(clicksAt(e.own!.um, g)) ? microns(e.clicks!, g) / e.own!.um : 1
  return linkTo(recipeOf(e), e.amount, e.ratio, e.roast, e.grind ?? moved)
}

// The word for a grind, by size. The edges sit between the settings our recipes call by these names.
const NAMES: [number, string][] = [[7.5, 'Extra fine'], [14.5, 'Fine'], [18.5, 'Fine to medium'], [24.5, 'Medium-fine'], [27.5, 'Medium'], [29.5, 'Medium-coarse'], [40, 'Coarse'], [Infinity, 'Extra coarse']]
export const grindName = (um: number) => NAMES.find(([edge]) => clicksAt(um, C40) < edge)![1]

/** "0:45", "45", "1.15" and "130" (as on a microwave) all make sense. */
export function parseTime(text: string): number {
  const t = text.trim()
  const parts = t.match(/^(\d{1,2})[:.,](\d{1,2})$/)
  if (parts) return Number(parts[1]) * 60 + Number(parts[2].padEnd(2, '0'))
  if (!/^\d{1,4}$/.test(t)) return NaN
  return t.length > 2 ? Number(t.slice(0, -2)) * 60 + Number(t.slice(-2)) : Number(t)
}
