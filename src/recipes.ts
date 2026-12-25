import { CLASSICS } from './classics'
import { DRINKS, type Drink } from './drinks'
import { dripper, DRIPPERS, type DripperId } from './drippers'
import type { Own } from './own'
import type { Person } from './people'
import type { Roast } from './roast'

// Our own recipes; the well-known ones are in classics.ts and espresso drinks in drinks.ts. Every recipe on the site. Times are in seconds. Edit freely: the page, the timer and the drawing all read from here.
export type MethodId = 'pour-over' | 'aeropress' | 'french-press' | 'filter' | 'phin' | 'espresso' | 'cold-brew'
/** The brewer itself, as a title and mid-sentence. */
export const METHOD: Record<MethodId, { name: string; said: string }> = {
  'pour-over': { name: 'Pour over', said: 'pour over' },
  aeropress: { name: 'AeroPress', said: 'AeroPress' },
  'french-press': { name: 'French press', said: 'French press' },
  filter: { name: 'South Indian filter', said: 'South Indian filter' },
  phin: { name: 'Vietnamese phin', said: 'Vietnamese phin' },
  espresso: { name: 'Espresso machine', said: 'espresso' },
  'cold-brew': { name: 'Cold brew', said: 'cold brew' },
}
type Keyframes = [at: number, value: number][]

export type Step = {
  at: number
  title: string
  text: string
  why?: string
  /** Share of the total water in the brewer once this pour ends, and how many seconds the pour takes. */
  pour?: { to: number | 'bloom'; over: number }
  /** Espresso drinks: which of the drink's extras goes in now. */
  adds?: number
}

export type Recipe = {
  id: string
  /** Which brewer it uses, and so which drawing. */
  method: MethodId
  /** Pour over only: what it is poured into. */
  dripper?: DripperId
  /** Set when that is not the dripper it was written for. */
  writtenFor?: DripperId
  /** Whose recipe it is, when it is not ours. */
  by?: Person
  source?: { name: string; url: string }
  /** The source gives no click count, so ours is an estimate. 'grind' means it does not name a grind at all. */
  estimated?: boolean | 'grind'
  /** The source names no water temperature, so ours is a suggestion. */
  suggested?: 'heat'
  /** What it is called where it comes from. */
  aka?: string
  /** Written by the visitor. */
  own?: Own
  /** Made with an espresso machine: what else goes in the cup. */
  drink?: Drink
  /** Condensed milk waits in the glass. */
  milk?: boolean
  /** The roast it was written for, when the water temperature does not already say so. */
  roast?: Roast
  /** AeroPress only: seconds until it stands the right way up. */
  flipAt?: number
  /** Diluted with hot water after brewing. */
  topUp?: boolean
  name: string
  note: string
  temp: string
  /** Water in °C for light, medium light, medium, medium dark and dark roasts, when the author gives them. */
  heats?: [number, number, number, number, number]
  time: string
  grind: string
  /** Grind on a Comandante C40; other grinders are translated from it. */
  c40: number
  ratio: { start: number; min: number; max: number; step: number }
  /** Grams of water poured, or for espresso, grams of coffee in the cup. */
  amount: { start: number; min: number; max: number; step: number; label: string }
  prep: string
  steps: Step[]
  /** Seconds of guided brewing. 0 means there is nothing to time: read it, make it, log it. */
  total: number
  /** How much has reached the cup, and how far the plunger is down. */
  out: Keyframes
  plunge?: Keyframes
  finish: string
}

export const RECIPES: Recipe[] = [
  {
    id: 'pour-over', method: 'pour-over', dripper: 'v60', name: 'Everyday pour over', note: 'Clean, bright and layered.', temp: '94°C', time: '3 min', grind: 'Medium-fine', c40: 22,
    ratio: { start: 16, min: 13, max: 18, step: 1 }, amount: { start: 300, min: 150, max: 600, step: 10, label: 'Water' },
    prep: 'Rinse the paper filter with hot water, tip that water out, then add the coffee and zero the scale.',
    total: 180, out: [[8, 0], [30, 0.06], [60, 0.27], [75, 0.42], [105, 0.68], [170, 1]],
    steps: [
      { at: 0, title: 'Bloom', text: 'Wet all the grounds, then wait.', why: 'Fresh coffee holds gas that pushes water away. Letting it escape first means an even brew.', pour: { to: 'bloom', over: 10 } },
      { at: 30, title: 'First pour', text: 'Slow circles from the middle outwards.', why: 'A thin, steady stream keeps the bed level, so no part of it gets over-brewed.', pour: { to: 0.5, over: 30 } },
      { at: 75, title: 'Second pour', text: 'Same slow circles, up to the full weight.', why: 'Splitting the pour keeps the water hot all the way through.', pour: { to: 1, over: 30 } },
      { at: 105, title: 'Drain', text: 'Give the dripper one gentle swirl and let it run through.', why: 'The swirl knocks grounds off the walls and flattens the bed.' },
    ],
    finish: 'Swirl the server, pour, and let it cool for a minute. It gets sweeter.',
  },
  {
    id: 'aeropress', method: 'aeropress', name: 'AeroPress', note: 'Rich but smooth. Brewed inverted.', temp: '90°C', time: '2 min', grind: 'Medium', c40: 20,
    ratio: { start: 14, min: 10, max: 17, step: 1 }, amount: { start: 200, min: 100, max: 240, step: 10, label: 'Water' },
    prep: 'Stand the AeroPress upside down on the scale, add the coffee and zero it. Rinse a paper filter in the cap.',
    flipAt: 90, total: 130, out: [[100, 0], [130, 1]], plunge: [[100, 0], [130, 1]],
    steps: [
      { at: 0, title: 'Pour', text: 'Add all the water.', why: 'Upside down, nothing drips out early, so every ground gets the same time.', pour: { to: 1, over: 10 } },
      { at: 10, title: 'Stir', text: 'Ten seconds, right to the bottom.' },
      { at: 20, title: 'Steep', text: 'Leave it alone. Warm your cup.' },
      { at: 90, title: 'Cap and flip', text: 'Screw on the cap, hold the cup against it and turn both over in one move.', why: 'Hold the cup and the chamber together. This is hot water, so do it over a sink the first time.' },
      { at: 100, title: 'Press', text: 'Lean on it gently for thirty seconds. Stop at the hiss.', why: 'Pressing past the hiss squeezes bitter flavours out of the bed.' },
    ],
    finish: 'Taste it first. Then add a splash of hot water if you like it longer.',
  },
  {
    id: 'french-press', method: 'french-press', name: 'French press', note: 'Full-bodied and unhurried.', temp: '95°C', time: '5 min', grind: 'Coarse', c40: 30,
    ratio: { start: 15, min: 12, max: 18, step: 1 }, amount: { start: 500, min: 200, max: 1000, step: 20, label: 'Water' },
    prep: 'Warm the press with hot water, empty it, add the coffee and zero the scale.',
    total: 300, out: [], plunge: [[270, 0], [295, 1]],
    steps: [
      { at: 0, title: 'Pour', text: 'All the water, quickly, over all the grounds.', pour: { to: 1, over: 20 } },
      { at: 20, title: 'Wait', text: 'Four minutes. Do not stir.', why: 'The grounds float up into a crust that keeps the heat in.' },
      { at: 240, title: 'Break the crust', text: 'Stir the top once, then skim off the foam.', why: 'Most of the grit is in that foam. Skimming it makes a cleaner cup.' },
      { at: 270, title: 'Press', text: 'Slowly, and stop just above the grounds.', why: 'Squashing the bed stirs up silt.' },
    ],
    finish: 'Pour all of it out now. Coffee left on the grounds keeps brewing and turns bitter.',
  },
  {
    id: 'filter', method: 'filter', name: 'South Indian filter', note: 'Strong decoction for hot milk.', temp: '95°C', time: '15 min', grind: 'Fine to medium', c40: 16,
    ratio: { start: 5, min: 3.5, max: 7, step: 0.5 }, amount: { start: 100, min: 60, max: 240, step: 10, label: 'Water' },
    prep: 'Add the coffee to the top cup, tap it level and rest the pressing disc on it. Do not pack it down.',
    total: 900, out: [[40, 0], [900, 1]],
    steps: [
      { at: 0, title: 'Wet it', text: 'A small splash over the disc.', why: 'The grounds swell and slow the water down.', pour: { to: 0.2, over: 10 } },
      { at: 30, title: 'Fill', text: 'Pour the rest in slowly.', pour: { to: 1, over: 20 } },
      { at: 50, title: 'Cover and wait', text: 'Lid on. Let it drip in its own time.', why: 'If it finishes in a few minutes, grind finer. If it stalls, grind coarser.' },
    ],
    finish: 'Mix one part decoction with two or three parts hot milk. Sugar if you like. Pour it from a height.',
  },
  {
    id: 'phin', method: 'phin', name: 'Vietnamese phin', aka: 'Cà phê sữa', note: 'Slow, strong and sweet. Good hot or over ice.', temp: '95°C', time: '5 min', grind: 'Fine to medium', c40: 17, milk: true,
    ratio: { start: 8, min: 5, max: 12, step: 1 }, amount: { start: 120, min: 60, max: 240, step: 10, label: 'Water' },
    prep: 'Spoon one or two tablespoons of sweetened condensed milk into a glass, or leave it out for black. Rinse the phin with hot water and set it on top. Add the coffee, shake it level, rest the press on it and zero the scale.',
    total: 300, out: [[100, 0], [140, 0.12], [240, 0.75], [300, 1]],
    steps: [
      { at: 0, title: 'Bloom', text: 'A small splash over the press, then wait.', why: 'The grounds swell and slow the water down. Skip this and it rushes through.', pour: { to: 0.25, over: 10 } },
      { at: 45, title: 'Fill', text: 'Pour the rest in slowly.', pour: { to: 1, over: 20 } },
      { at: 65, title: 'Cover and wait', text: 'Lid on. The first drops should land before two minutes.', why: 'Much sooner means too coarse. Nothing by two and a half minutes means too fine.' },
    ],
    finish: 'Lift the phin off onto its lid and stir from the bottom. For iced, pour it over a full glass of ice.',
  },
  DRINKS.find((d) => d.id === 'espresso')!,
  {
    id: 'cold-brew', method: 'cold-brew', name: 'Cold brew', note: 'Slow, sweet and concentrated.', temp: 'Cold', time: '14 hours', grind: 'Coarse', c40: 32,
    ratio: { start: 8, min: 5, max: 12, step: 1 }, amount: { start: 500, min: 200, max: 1000, step: 50, label: 'Water' },
    prep: 'Find a clean jar with a lid and some space in the fridge.',
    total: 0, out: [],
    steps: [
      { at: 0, title: 'Combine', text: 'Coffee in the jar, then all the cold water.', pour: { to: 1, over: 1 } },
      { at: 0, title: 'Stir and cover', text: 'Make sure there are no dry pockets. Lid on, into the fridge.' },
      { at: 0, title: 'Strain', text: 'Pour it through a paper filter after about 14 hours.', why: 'Paper catches the silt that makes cold brew taste muddy.' },
      { at: 0, title: 'Dilute', text: 'One part cold brew to one part water or milk, over ice.' },
    ],
    finish: 'It keeps for about a week in the fridge.',
  },
]

export { CLASSICS, DRINKS }
export const ALL = [...RECIPES, ...DRINKS.filter((d) => d.id !== 'espresso'), ...CLASSICS]
export const recipe = (id: string) => ALL.find((r) => r.id === id) ?? RECIPES[0]

/** Whether a recipe works in this dripper: written for it, or for one that brews alike. */
export const fits = (r: Recipe, d: DripperId) => !!r.dripper && !r.own && (r.dripper === d || dripper(d).like.includes(r.dripper))
const POUR_OVERS = ALL.filter((r) => r.dripper)
/** Everything you can brew in it: its own recipes first, then those it borrows. */
export const recipesFor = (d: DripperId) => [d, ...dripper(d).like].flatMap((x) => POUR_OVERS.filter((r) => r.dripper === x))
const moved = new Map<string, Recipe>()
/** The same recipe in the visitor's own dripper, when it works there. */
export function inDripper(r: Recipe, d?: DripperId): Recipe {
  if (!d || r.dripper === d || !fits(r, d)) return r
  const key = `${r.id} ${d}`
  if (!moved.has(key)) moved.set(key, { ...r, dripper: d, writtenFor: r.dripper })
  return moved.get(key)!
}
/** What it is brewed with, by name. */
export const brewer = (r: Pick<Recipe, 'method' | 'dripper'>) => (r.dripper && r.dripper !== 'other' ? dripper(r.dripper).name : METHOD[r.method].name)
export { DRIPPERS }

function at(frames: Keyframes, t: number) {
  if (!frames.length || t <= frames[0][0]) return 0
  for (let i = 1; i < frames.length; i++) {
    const [t0, v0] = frames[i - 1]
    const [t1, v1] = frames[i]
    if (t < t1) return v0 + ((t - t0) / (t1 - t0)) * (v1 - v0)
  }
  return frames[frames.length - 1][1]
}

/** The name as it reads mid-sentence. */
export const spoken = (r: Recipe) => (r.drink ? r.name.toLowerCase() : r.dripper && r.dripper !== 'other' ? `${brewer(r)} brew` : METHOD[r.method].said)

export const pourTarget = (step: Step, ratio: number) => (step.pour ? (step.pour.to === 'bloom' ? 2 / ratio : step.pour.to) : null)

export type BrewState = { poured: number; out: number; plunge: number; pouring: boolean }

/** What the brewer looks like t seconds in. All shares run from 0 to 1. */
export function brewAt(r: Recipe, ratio: number, t: number): BrewState {
  let poured = 0
  let pouring = false
  for (const s of r.steps) {
    const to = pourTarget(s, ratio)
    if (to === null || !s.pour || t < s.at) continue
    const k = Math.min(1, (t - s.at) / s.pour.over)
    pouring = k < 1 && t > 0
    poured += (to - poured) * k
  }
  // Nothing can reach the cup before it has been poured.
  const out = r.method === 'espresso' ? at(r.out, t) : Math.min(at(r.out, t), poured)
  return { poured, out, plunge: at(r.plunge ?? [], t), pouring }
}

/** Espresso is dosed by the basket, so its strength changes the shot, not the coffee. Everything else changes the coffee. */
export const DOSE = { min: 14, max: 22, step: 0.5 }
export const withRatio = (r: Recipe, amount: number, from: number, ratio: number) =>
  r.method === 'espresso' ? { ratio, amount: Math.round((amount / from) * ratio * 10) / 10 } : { ratio, amount }

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const grams = (n: number) => (n < 30 ? Math.round(n * 10) / 10 : Math.round(n))

/** Limits for a typed amount: wider than the slider, which only covers the usual sizes. */
export const typed = (r: Recipe) => ({ min: r.amount.min / 2, max: r.amount.max * 1.5 })
export const one = (n: number) => Math.round(n * 10) / 10

/** The brew as a line: share of the final weight at each moment. */
export function profile(r: Recipe, ratio: number): [t: number, share: number][] {
  if (!r.total) return []
  const line: [number, number][] = [[0, 0]]
  let have = 0
  for (const s of r.steps) {
    const to = pourTarget(s, ratio)
    if (to === null || !s.pour) continue
    line.push([s.at, have], [s.at + s.pour.over, to])
    have = to
  }
  return [...line, [r.total, have]]
}
