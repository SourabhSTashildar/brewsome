// What people pour over. Each has a drawing (components/look.ts) and recipes: its own, then those of the drippers it is `like`.
export type DripperId =
  | 'v60' | 'neo' | 'switch' | 'neo-switch' | 'mugen' | 'kalita-wave' | 'kalita-102' | 'cafec-flower' | 'cafec-deep-27' | 'chemex'
  | 'origami' | 'april' | 'orea' | 'clever' | 'melitta' | 'bee-house' | 'kono' | 'b75' | 'stagg' | 'other'
export type Dripper = {
  id: DripperId
  name: string
  /** What makes it different, in one line. */
  note: string
  /** Recipes written for these work in it too, best match first. */
  like: DripperId[]
  /** It can hold the water back: with a switch, or until it is set on a cup. */
  valve?: 'switch' | 'cup'
}

export const DRIPPERS: Dripper[] = [
  { id: 'v60', name: 'Hario V60', note: 'A cone with one big hole. Your pouring sets the pace.', like: [] },
  { id: 'neo', name: 'Hario Neo', note: 'A V60 with 72 fine ribs. It drains quickly, so grind a touch finer.', like: ['v60'] },
  { id: 'switch', name: 'Hario Switch', note: 'A V60 with a valve. Open it pours through, closed it steeps.', like: ['v60'], valve: 'switch' },
  { id: 'neo-switch', name: 'Neo x Switch', note: 'The Neo cone on the Switch base. Fast when open, steeps when closed.', like: ['switch', 'neo', 'v60'], valve: 'switch' },
  { id: 'mugen', name: 'Hario Mugen', note: 'A cone with almost no ribs, so it drains slowly. Made for a single pour.', like: [] },
  { id: 'kalita-wave', name: 'Kalita Wave', note: 'Flat, with three small holes and a rippled paper. Steady and forgiving.', like: [] },
  { id: 'kalita-102', name: 'Kalita 102', note: 'The classic wedge with three holes in a row.', like: ['melitta'] },
  { id: 'cafec-flower', name: 'CAFEC Flower', note: 'A cone with petal-shaped ribs that give the coffee room to swell.', like: ['v60'] },
  { id: 'cafec-deep-27', name: 'CAFEC Deep 27', note: 'A narrow, deep cone for small cups. It needs its own papers.', like: [] },
  { id: 'chemex', name: 'Chemex', note: 'Dripper and jug in one, with a thick paper. Very clean cups.', like: [] },
  { id: 'origami', name: 'Origami', note: 'A pleated cone. Takes cone papers or Wave papers.', like: ['v60'] },
  { id: 'april', name: 'April', note: 'A flat-bottomed brewer from Copenhagen.', like: ['kalita-wave'] },
  { id: 'orea', name: 'Orea', note: 'A wide, flat and fast brewer.', like: ['kalita-wave'] },
  { id: 'clever', name: 'Clever Dripper', note: 'Steeps like a French press, then drains when you set it on a cup.', like: [], valve: 'cup' },
  { id: 'melitta', name: 'Melitta', note: 'The wedge that started paper filters.', like: ['kalita-102'] },
  { id: 'bee-house', name: 'Bee House', note: 'A ceramic wedge with two small holes.', like: ['melitta', 'kalita-102'] },
  { id: 'kono', name: 'Kono Meimon', note: 'A cone with short ribs near the bottom.', like: ['v60'] },
  { id: 'b75', name: 'Timemore B75', note: 'A flat brewer that takes Wave papers.', like: ['kalita-wave'] },
  { id: 'stagg', name: 'Fellow Stagg', note: 'Steel walls, a flat bottom and steep sides.', like: ['kalita-wave'] },
  { id: 'other', name: 'Another dripper', note: 'Not on the list? Start here and adjust the grind to taste.', like: ['v60'] },
]
const BY_ID = new Map(DRIPPERS.map((d) => [d.id, d]))
export const isDripper = (x: unknown): x is DripperId => BY_ID.has(x as DripperId)
export const dripper = (id: DripperId) => BY_ID.get(id)!

const CLOSE = /\b(close|shut)\b/i
const OPEN = /\bopen\b|\brelease\b|on (the|your) (cup|mug|server)/i
/** When no water can leave, read from the names of the steps. */
export function holds(steps: { at: number; title: string }[], total: number, id?: DripperId): [number, number][] {
  const valve = id && dripper(id).valve
  if (!valve) return []
  const out: [number, number][] = []
  // A Clever starts closed. A Switch is open until a step closes it, unless the first valve step opens it.
  const first = steps.find((s) => CLOSE.test(s.title) || OPEN.test(s.title))
  let from: number | null = valve === 'cup' || (first && !CLOSE.test(first.title)) ? 0 : null
  for (const s of steps) {
    if (CLOSE.test(s.title)) from ??= s.at
    else if (OPEN.test(s.title) && from !== null) {
      out.push([from, s.at])
      from = null
    }
  }
  if (from !== null && first) out.push([from, total])
  return out
}

/** How much has run through at each moment, for the drawing: quicker the more water stands on the coffee, and never while it is closed. */
export function flow(pours: { at: number; to: number; over: number }[], total: number, shut: [number, number][] = []): [number, number][] {
  const last = Math.min(total - 5, Math.max(...pours.map((p) => p.at + p.over), ...shut.map(([, b]) => b).filter((b) => b < total)))
  const frames: [number, number][] = [[Math.min(6, total / 5), 0]]
  let through = 0
  for (let t = 1; t <= last; t++) {
    let poured = 0
    for (const p of pours) if (t > p.at) poured += (p.to - poured) * Math.min(1, (t - p.at) / p.over)
    if (t > frames[0][0] && !shut.some(([a, b]) => t > a && t <= b)) through += Math.max(0, poured - through) * 0.03
    if (t > frames[0][0] && (t % 5 === 0 || t === last)) frames.push([t, Math.min(1, through)])
  }
  return [...frames, [total, 1]]
}
