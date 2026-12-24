// Every grinder is described by the grind size, in microns, at points on its own scale. Two points for an even scale,
// three where the dial changes pace. Translating is reading microns off one scale and finding them on the other.
// Source for every scale: the grind settings pages at https://honestcoffeeguide.com
export type Grinder = {
  id: string
  brand: string
  /** Without the brand. */
  model: string
  name: string
  electric: boolean
  /** [microns, steps], fine to coarse. A step is one click, or the smallest mark on a dial. */
  scale: [number, number][]
  /** Set when the grinder is read off a dial. Steps from one printed number to the next. */
  dial?: number
  /** The marks between numbers are counted (5.2 is two marks past 5), not decimals. */
  marks?: boolean
  /** Steps in a full turn. */
  perTurn?: number
  /** Where the scale starts and stops, in steps. */
  min: number
  max?: number
}
type Options = Pick<Partial<Grinder>, 'dial' | 'marks' | 'perTurn' | 'max'> & { min?: number }

const make = (brand: string, electric: boolean) => (id: string, model: string, scale: number | Grinder['scale'], o: Options = {}): Grinder => {
  // A single number is microns per click, counted from burrs touching.
  const points: Grinder['scale'] = typeof scale === 'number' ? [[0, 0], [scale * 100, 100]] : scale
  // A dial cannot go past its last mark. Clicks on a hand grinder can.
  const ends = electric || o.dial ? { min: points[0][1], max: points[points.length - 1][1] } : { min: 1 }
  return { id, brand, model, name: `${brand} ${model}`, electric, scale: points, ...ends, ...o }
}
const hand = (brand: string) => make(brand, false)
const electric = (brand: string) => make(brand, true)

const comandante = hand('Comandante')
const zpresso = hand('1Zpresso')
const king = hand('KINGrinder')
const timemore = hand('Timemore')
const sculptor = electric('Timemore')
const hario = hand('Hario')
const baratza = electric('Baratza')
const fellow = electric('Fellow')
const turin = electric('Turin')
const eureka = electric('Eureka')
const varia = electric('Varia')
const wilfa = electric('Wilfa')
const sage = electric('Breville / Sage')
const delonghi = electric("De'Longhi")
const mahlkonig = electric('Mahlkönig')

export const GRINDERS: Grinder[] = [
  comandante('c40', 'C40', 27.25),
  comandante('c40-red', 'C40 Red Clix', 13.625),
  comandante('c60', 'C60 Baracuda', 19.82),
  comandante('x25', 'X25 Trailmaster', 27.25),

  zpresso('q-air', 'Q Air', 11.33, { perTurn: 30 }),
  zpresso('q2', 'Q2', 11.33, { perTurn: 30 }),
  zpresso('j', 'J', 9, { perTurn: 30 }),
  zpresso('je', 'JE', 5.8, { perTurn: 30 }),
  zpresso('jx', 'JX', 9, { perTurn: 30 }),
  zpresso('jx-pro', 'JX-Pro', 4.575, { perTurn: 40 }),
  zpresso('j-max', 'J-Max', 2.644, { perTurn: 90 }),
  zpresso('j-ultra', 'J-Ultra', 2.46, { perTurn: 100 }),
  zpresso('k-plus', 'K-Plus', 8.31, { perTurn: 90 }),
  zpresso('k-pro', 'K-Pro', 8.05, { perTurn: 90 }),
  zpresso('k-max', 'K-Max', 8.05, { perTurn: 90 }),
  zpresso('k-ultra', 'K-Ultra', 7.6, { perTurn: 100 }),
  zpresso('x-pro', 'X-Pro', 5.167, { perTurn: 60 }),
  zpresso('x-ultra', 'X-Ultra', 5.042, { perTurn: 60 }),
  zpresso('zp6', 'ZP6 Special', [[240, 0], [1050, 90]], { dial: 10 }),

  timemore('timemore-c2', 'C2', 31.67),
  timemore('timemore-c2-max', 'C2 Max', 31.67),
  timemore('timemore-slim', 'Slim', 31.67),
  timemore('timemore-nano', 'Nano', 27.5),
  timemore('timemore-g1', 'G1', 36.43),
  timemore('timemore-c3', 'C3', 38),
  timemore('timemore-c3-pro', 'C3 Pro', 38),
  timemore('timemore-c3-max', 'C3 Max', 38),
  timemore('timemore-c3s', 'C3S', 38),
  timemore('timemore-c3s-pro', 'C3S Pro', 38),
  timemore('timemore-c3-esp', 'C3 ESP', 11.21, { perTurn: 30 }),
  timemore('timemore-c3-esp-pro', 'C3 ESP Pro', 11.21, { perTurn: 30 }),
  timemore('timemore-c5-pro', 'C5 Pro', [[0, 0], [950, 48]], { dial: 3, marks: true }),
  timemore('timemore-c5-esp-pro', 'C5 ESP Pro', 8.333, { perTurn: 50 }),
  timemore('timemore-x', 'Chestnut X', [[80, 0], [980, 240]], { dial: 10 }),
  timemore('timemore-s3', 'S3', [[330, 0], [1110, 90]], { dial: 10 }),
  sculptor('sculptor-064', 'Sculptor 064', [[370, 0], [1260, 32]], { dial: 2 }),
  sculptor('sculptor-064s', 'Sculptor 064S', [[235, 0], [1035, 160]], { dial: 10 }),
  sculptor('sculptor-078', 'Sculptor 078', [[370, 0], [1270, 36]], { dial: 2 }),
  sculptor('sculptor-078s', 'Sculptor 078S', [[235, 0], [1235, 180]], { dial: 10 }),

  king('k0', 'K0', 7.357),
  king('k1', 'K1', 7.357),
  king('k2', 'K2', 7.357),
  king('k3', 'K3', 7.357),
  king('k4', 'K4', 8.4375, { perTurn: 60 }),
  king('k5', 'K5', 7.357),
  king('k6', 'K6', 8.4375, { perTurn: 60 }),
  king('p1', 'P1', 10.77),
  king('p2', 'P2', 10.77),

  hand('MHW-3Bomber')('blade-r3', 'Blade R3', [[165, 0], [1180, 180]], { perTurn: 60 }),
  hand('Wacaco')('exagrind', 'Exagrind', [[150, 0], [950, 60]]),
  hario('mini-slim', 'Mini Mill Slim', [[200, 1], [1400, 20]]),
  hario('mini-slim-pro', 'Mini Mill Slim Pro', [[200, 1], [1400, 20]]),
  hario('mini-plus', 'Mini Mill Plus', [[200, 1], [1400, 20]]),
  hario('skerton-plus', 'Skerton Plus', [[350, 1], [1400, 9]]),
  hario('skerton-pro', 'Skerton Pro', [[350, 1], [1400, 9]]),
  hand('Porlex')('porlex-mini', 'Mini II', 58.33),
  hand('Porlex')('porlex-tall', 'Tall II', 58.33),
  hand('Knock')('aergrind', 'Aergrind', 7.54, { perTurn: 36 }),
  hand('Flair')('flair-royal', 'Royal', [[0, 0], [1400, 70]], { dial: 2 }),
  hand('JavaPresse')('javapresse', 'Manual', [[170, 1], [1400, 20]]),
  hand('VSSL')('vssl-java', 'Java', [[375, 0], [1400, 49]]),
  hand('Varia')('varia-hand', 'Hand Grinder', 16.85),

  baratza('encore', 'Encore', [[250, 0], [1200, 40]], { dial: 1 }),
  // Fine steps to 20 (40 on the Pro) for espresso, then wide ones for everything else.
  baratza('encore-esp', 'Encore ESP', [[230, 0], [450, 20], [1380, 40]], { dial: 1 }),
  baratza('encore-esp-pro', 'Encore ESP Pro', [[210, 0], [374, 400], [1190, 600]], { dial: 10 }),
  baratza('virtuoso-plus', 'Virtuoso+', [[200, 0], [1200, 40]], { dial: 1 }),
  baratza('sette-270', 'Sette 270', [[230, 1], [950, 31]], { dial: 1 }),
  fellow('ode-1', 'Ode Gen 1', [[550, 3], [1400, 33]], { dial: 3, marks: true }),
  fellow('ode-2', 'Ode Gen 2', [[275, 3], [1160, 33]], { dial: 3, marks: true }),
  fellow('opus', 'Opus', [[230, 4], [1160, 44]], { dial: 4 }),
  turin('df54', 'DF54', [[110, 0], [900, 90]], { dial: 1 }),
  turin('df64-1', 'DF64 Gen 1', [[150, 0], [1200, 90]], { dial: 1 }),
  turin('df64-2', 'DF64 Gen 2', [[180, 0], [1050, 90]], { dial: 1 }),
  turin('df64v', 'DF64V', [[110, 0], [1000, 90]], { dial: 1 }),
  turin('df83', 'DF83', [[110, 0], [950, 90]], { dial: 1 }),
  turin('sd40', 'SD40 V2', [[90, 5], [990, 95]], { dial: 5 }),
  electric('MiiCoffee')('d40', 'D40+', [[90, 0], [990, 80]], { dial: 10 }),
  electric('Niche')('niche-zero', 'Zero', [[0, 0], [1400, 112]], { dial: 1, perTurn: 90 }),
  eureka('mignon-specialita', 'Mignon Specialità', [[195, 0], [1400, 48]], { dial: 2, perTurn: 12 }),
  eureka('mignon-silenzio', 'Mignon Silenzio', [[195, 0], [1400, 48]], { dial: 2, perTurn: 12 }),
  varia('vs3', 'VS3 Gen 2', [[170, 0], [1400, 196]], { dial: 10 }),
  varia('vs6', 'VS6', [[130, 0], [1400, 240]], { dial: 10 }),
  sage('smart-grinder-pro', 'Smart Grinder Pro', [[200, 1], [820, 60]], { dial: 1 }),
  sage('dose-control-pro', 'Dose Control Pro', [[200, 1], [820, 60]], { dial: 1 }),
  wilfa('wilfa-svart', 'Svart', [[310, 1], [1100, 18]], { dial: 1 }),
  wilfa('wilfa-uniform', 'Uniform', [[220, 1], [1010, 41]], { dial: 1 }),
  electric('OXO')('oxo', 'Conical Burr', [[195, 3], [1100, 45]], { dial: 3, marks: true }),
  electric('Bodum')('bistro', 'Bistro', [[365, 1], [1390, 12]], { dial: 1 }),
  delonghi('kg79', 'KG79', [[365, 0], [1250, 16]], { dial: 1 }),
  delonghi('kg89', 'KG89', [[365, 0], [1250, 16]], { dial: 1 }),
  electric('Smeg')('smeg', 'CGF11', [[255, 0], [1143, 30]], { dial: 1 }),
  electric('Capresso')('infinity', 'Infinity', [[240, 1], [1220, 16]], { dial: 1 }),
  electric('Moccamaster')('km5', 'KM5', [[420, 1], [1200, 9]], { dial: 1 }),
  electric('Rancilio')('rocky', 'Rocky', [[195, 0], [1110, 55]], { dial: 1 }),
  electric('Hario')('evcg', 'V60 Electric EVCG', [[320, 1], [900, 44]], { dial: 1 }),
  electric('xBloom')('xbloom', 'Studio', [[180, 0], [1050, 80]], { dial: 1 }),
  electric('Option-O')('lagom-p64', 'Lagom P64', [[245, 0], [1245, 100]], { dial: 10 }),
  mahlkonig('x54', 'X54', [[243, 2], [905, 70]], { dial: 2 }),
  mahlkonig('ek43', 'EK43 (0 to 16 dial)', [[180, 0], [803, 160]], { dial: 10 }),
]

export const CUSTOM = 'custom'
export const C40 = GRINDERS[0]

/** A grinder we have no chart for, scaled from the clicks its owner uses for pour over. */
export const customGrinder = (pourOver: number): Grinder => ({
  id: CUSTOM, brand: '', model: 'your grinder', name: 'your grinder', electric: false, min: 1,
  scale: [[0, 0], [22 * 27.25, pourOver]],
})

export function findGrinder(id: string, pourOver: number): Grinder | null {
  if (id === CUSTOM) return pourOver > 0 ? customGrinder(pourOver) : null
  return GRINDERS.find((g) => g.id === id) ?? C40
}

/** Straight lines between points, carried on past both ends. */
function read(x: number, points: [number, number][]) {
  let i = 1
  while (i < points.length - 1 && x > points[i][0]) i++
  const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]]
  return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
}
export const microns = (steps: number, g: Grinder) => read(steps, g.scale.map(([um, s]) => [s, um]))
export const steps = (um: number, g: Grinder) => read(um, g.scale)

/** The same grind on another grinder. Not rounded, and may fall outside what it can do. */
export const translate = (n: number, from: Grinder, to: Grinder) => steps(microns(n, from), to)

/** A whole step the grinder really has, and whether it had to stop short. */
export function settle(exact: number, g: Grinder): { at: number; short: 'fine' | 'coarse' | null } {
  const at = Math.round(exact)
  if (at < g.min) return { at: g.min, short: exact < g.min - 0.75 ? 'fine' : null }
  if (g.max !== undefined && at > g.max) return { at: g.max, short: exact > g.max + 0.75 ? 'coarse' : null }
  return { at, short: null }
}

/** What the grinder itself shows: 22, 5.2, or 1+4 for one full turn and four. */
export function reading(n: number, g: Grinder): string {
  if (!g.dial) return String(n)
  const turn = g.perTurn ? Math.floor(n / g.perTurn) : 0
  const rest = n - turn * (g.perTurn ?? 0)
  const mark = rest % g.dial
  const number = g.marks ? `${Math.floor(rest / g.dial)}${mark ? `.${mark}` : ''}` : String(Math.round((rest / g.dial) * 100) / 100)
  return turn ? `${turn}+${number}` : number
}
/** The other way: what someone typed, in steps. */
export function typedReading(text: string, g: Grinder): number {
  const [last, turn] = text.trim().replace(',', '.').split('+').reverse()
  if (!last || Number.isNaN(Number(last))) return NaN
  const turns = turn ? Number(turn) * (g.perTurn ?? 0) : 0
  if (!g.dial) return Math.round(Number(last)) + turns
  if (!g.marks) return Math.round(Number(last) * g.dial) + turns
  const [number, mark = '0'] = last.split('.')
  return Number(number) * g.dial + Math.min(g.dial - 1, Number(mark) || 0) + turns
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
export const unit = (n: number, g: Grinder) => (g.dial ? 'setting' : n === 1 ? 'click' : 'clicks')
/** On its own, as on a postcard: "22 clicks" or "5.2". */
export const label = (n: number, g: Grinder) => (g.dial ? reading(n, g) : count(n, 'click'))
/** In a sentence: "22 clicks" or "setting 5.2". */
export const spoken = (n: number, g: Grinder) => (g.dial ? `setting ${reading(n, g)}` : count(n, 'click'))

export function turns(n: number, g: Grinder) {
  if (!g.perTurn || n < g.perTurn) return null
  const rest = n % g.perTurn
  const full = count(Math.floor(n / g.perTurn), 'full turn')
  return rest ? `${full} and ${g.dial ? `to ${reading(rest, g)}` : count(rest, 'click')}` : full
}

/** For tight spaces: the model alone when it says enough (JX-Pro), the full name when it does not (Niche Zero). */
export function shortName(name: string) {
  const g = GRINDERS.find((x) => x.name === name)
  if (!g) return name
  return /\d|-/.test(g.model) || g.brand === '1Zpresso' || name.length > 18 ? g.model : name
}

// Zones on the C40 scale, coarse edge of each.
export const ZONES = [
  { to: 7, name: 'Finer than espresso' },
  { to: 14, name: 'Espresso' },
  { to: 18, name: 'Moka pot, phin and South Indian filter' },
  { to: 26, name: 'Pour over and AeroPress' },
  { to: 40, name: 'French press and cold brew' },
  { to: Infinity, name: 'Coarser than any brew here' },
]
