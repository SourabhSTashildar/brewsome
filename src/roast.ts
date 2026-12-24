import type { Recipe } from './recipes'

// How dark the beans are changes how easily they give up flavour. Light beans are dense and need
// hotter water and a finer grind; dark beans need cooler water and a coarser one.
export const ROASTS = [
  { id: 'light', name: 'Light', color: '#b98450', why: 'Light beans are slow to give up flavour, so they like more heat and a finer grind.' },
  { id: 'medium-light', name: 'Medium light', color: '#9a6436', why: 'A little slower to give up flavour than a medium roast.' },
  { id: 'medium', name: 'Medium', color: '#784526', why: 'The easiest roast to brew well.' },
  { id: 'medium-dark', name: 'Medium dark', color: '#54301d', why: 'Gives up flavour quickly, so ease off the heat a little.' },
  { id: 'dark', name: 'Dark', color: '#341f17', why: 'Dark beans give up flavour fast and turn bitter. Less heat and a coarser grind keep them sweet.' },
] as const
export type Roast = (typeof ROASTS)[number]['id']
export const isRoast = (x: unknown): x is Roast => ROASTS.some((r) => r.id === x)
export const roastName = (x: Roast) => `${ROASTS.find((r) => r.id === x)!.name} roast`

// Degrees away from a medium roast. A 94°C pour over then runs from 96 down to 90: the range the SCA asks of brewers.
const HEAT = [2, 1, 0, -2, -4]
const HEAT_ESPRESSO = [2, 1, 0, -1, -2]
// Guides agree on the direction but give no sizes. These steps are ours: about one Comandante click per level.
const GRIND = [0.93, 0.965, 1, 1.035, 1.07]

const level = (x: Roast) => ROASTS.findIndex((r) => r.id === x)
const written = (r: Recipe) => (/^\d/.test(r.temp) ? parseInt(r.temp) : r.temp === 'Cold' ? null : 100)
/** Recipes written with very hot water are written for light roasts. */
const home = (r: Recipe) => (r.roast ? level(r.roast) : r.heats ? 2 : (written(r) ?? 0) >= 96 ? 0 : 2)

/** Water temperature in °C, or null for cold brews. */
export function heat(r: Recipe, roast: Roast | null): number | null {
  const base = written(r)
  if (base === null || !roast) return base
  if (r.heats) return r.heats[level(roast)]
  const by = r.method === 'espresso' ? HEAT_ESPRESSO : HEAT
  return Math.min(100, base + by[level(roast)] - by[home(r)])
}
export const heatText = (r: Recipe, roast: Roast | null) => {
  const t = heat(r, roast)
  return t === null || !roast || t === written(r) ? r.temp : `${t}°C`
}
/** Multiplies the recipe's grind. Below 1 is finer. */
export const grindFor = (r: Recipe, roast: Roast | null) => (roast ? GRIND[level(roast)] / GRIND[home(r)] : 1)

/** What choosing this roast did to the recipe. */
export function explain(r: Recipe, roast: Roast): string {
  const now = heat(r, roast)
  const was = written(r)
  const g = grindFor(r, roast)
  const parts = [
    now !== null && was !== null && now !== was && `${Math.abs(now - was)}°C ${now > was ? 'hotter' : 'cooler'}`,
    Math.abs(g - 1) > 0.001 && `${Math.abs(g - 1) < 0.05 ? 'a touch' : 'noticeably'} ${g < 1 ? 'finer' : 'coarser'}`,
  ].filter(Boolean)
  return parts.length ? `So this is ${parts.join(' and ')} than the written recipe.` : 'So this is the recipe exactly as written.'
}
