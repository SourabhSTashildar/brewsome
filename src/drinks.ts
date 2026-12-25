import type { Recipe, Step } from './recipes'

// What to make with an espresso machine. The machine does the brewing, so these are written recipes, not timed ones.
// To add a drink: copy one below, give it its own id, and list what goes in besides the espresso.
// Shot sizes follow La Marzocco's brew ratios. Milk, water and chocolate amounts are ours, for an 18 g basket.
export type Add = { name: 'Hot water' | 'Milk' | 'Chocolate'; grams: number }
export type Drink = {
  /** Size of the cup in ml. The drawing is to scale. */
  cup: number
  /** Espresso in grams, from the 18 g the recipe starts at. */
  shot: number
  /** Goes in with it, for that same shot. */
  adds: Add[]
  /** Foam on top, in cm. */
  foam?: number
}
export type Layer = { name: string; grams: number; color: string; ink: string }

const LOOK: Record<string, [color: string, ink: string]> = {
  Espresso: ['#5a3020', '#fff3d6'],
  'Hot water': ['#bcdcf0', '#35211a'],
  Milk: ['#f7e6c9', '#35211a'],
  Chocolate: ['#2b1710', '#fff3d6'],
}
const layer = (name: string, grams: number): Layer => ({ name, grams, color: LOOK[name][0], ink: LOOK[name][1] })

/** What is in the cup, from the bottom up. `k` scales everything but the espresso. */
export function layers(d: Drink, shot = d.shot, k = 1): Layer[] {
  const add = (a: Add) => layer(a.name, a.grams * k)
  return [...d.adds.filter((a) => a.name !== 'Milk').map(add), layer('Espresso', shot), ...d.adds.filter((a) => a.name === 'Milk').map(add)]
}

const MARZOCCO = { name: 'La Marzocco’s brew ratios', url: 'https://home.lamarzoccousa.com/brew-ratios-around-world/' }
const PREP = 'Heat the machine and the cup. Run a little water through the empty group. Grind into the basket, level it and tamp it flat.'
const shot = (text = 'Zero the scale with the cup on it. Start the shot, and stop it at this weight.'): Step => ({ at: 0, title: 'Pull the shot', text, why: 'It should take 25 to 35 seconds. If it does not, use the dial-in help below.', pour: { to: 1, over: 1 } })
const steam = (text: string, adds: number): Step => ({ at: 0, title: 'Steam the milk', text, why: 'Stop when the jug is almost too hot to hold, about 60°C. Hotter milk loses its sweetness.', adds })

const drink = (d: Drink, r: Pick<Recipe, 'id' | 'name' | 'note' | 'steps' | 'finish'> & Partial<Recipe>): Recipe => ({
  method: 'espresso', temp: '93°C', time: '25 to 35 sec', grind: 'Fine', c40: 10, drink: d, prep: PREP, total: 0,
  // Only for the drawing of the machine.
  out: [[6, 0], [28, 1]],
  ratio: { start: d.shot / 18, min: 1.5, max: 3, step: 0.25 }, amount: { start: d.shot, min: 21, max: 66, step: 1, label: 'Espresso' },
  ...r,
})

export const DRINKS: Recipe[] = [
  drink({ cup: 70, shot: 27, adds: [] }, {
    id: 'ristretto', name: 'Ristretto', note: 'Short, thick and sweet.', grind: 'Very fine', c40: 9, source: MARZOCCO,
    ratio: { start: 1.5, min: 1, max: 2, step: 0.25 }, amount: { start: 27, min: 14, max: 44, step: 1, label: 'Espresso' },
    steps: [shot('Same coffee as a doppio, less water. Stop the shot at this weight.')],
    finish: 'Stir it and drink it right away.',
  }),
  drink({ cup: 90, shot: 36, adds: [] }, {
    id: 'espresso', name: 'Doppio', note: 'The double espresso most drinks start from.', source: MARZOCCO,
    steps: [shot()],
    finish: 'Stir it before you sip. The layers taste very different.',
  }),
  drink({ cup: 110, shot: 54, adds: [] }, {
    id: 'lungo', name: 'Lungo', note: 'Longer, lighter and a little more bitter.', grind: 'Fine, a touch coarser', c40: 11, source: MARZOCCO,
    ratio: { start: 3, min: 2.5, max: 4, step: 0.25 }, amount: { start: 54, min: 35, max: 88, step: 1, label: 'Espresso' },
    steps: [shot('Grind slightly coarser than for a doppio, then let the shot run on to this weight.')],
    finish: 'Good with light roasts, which open up in a longer shot.',
  }),
  drink({ cup: 220, shot: 36, adds: [{ name: 'Hot water', grams: 130 }] }, {
    id: 'americano', name: 'Americano', note: 'Espresso let down with hot water.',
    steps: [
      { at: 0, title: 'Fill the cup', text: 'Hot water first, just off the boil.', why: 'Pouring the shot on top keeps the golden crema.', adds: 0 },
      shot('Pull it into the cup, or into a small jug and pour it over the water.'),
    ],
    finish: 'Too strong? Add water a splash at a time. Skim off the crema for a softer taste.',
  }),
  drink({ cup: 180, shot: 36, adds: [{ name: 'Milk', grams: 110 }], foam: 1.5 }, {
    id: 'cappuccino', name: 'Cappuccino', note: 'Small, strong and foamy.',
    steps: [
      shot(),
      steam('Keep the tip near the surface for the first few seconds to build foam, then sink it and let the milk spin.', 0),
      { at: 0, title: 'Pour', text: 'Swirl the jug until the milk shines, then pour. You want at least 1 cm of foam on top.' },
    ],
    finish: 'A dusting of cocoa is welcome.',
  }),
  drink({ cup: 180, shot: 36, adds: [{ name: 'Milk', grams: 130 }], foam: 0.5 }, {
    id: 'flat-white', name: 'Flat white', note: 'Silky, with the coffee up front.',
    steps: [
      shot(),
      steam('Add air for only a second or two, then sink the tip. The milk should look like wet paint, not froth.', 0),
      { at: 0, title: 'Pour', text: 'Pour in one steady stream. Aim for a thin layer of foam, about half a centimetre.' },
    ],
    finish: 'Try it with a ristretto shot for an even sweeter cup.',
  }),
  drink({ cup: 280, shot: 36, adds: [{ name: 'Milk', grams: 210 }], foam: 1 }, {
    id: 'latte', name: 'Latte', note: 'Mild and milky.',
    steps: [
      shot(),
      steam('Add air for two or three seconds, then sink the tip and let the milk spin.', 0),
      { at: 0, title: 'Pour', text: 'Start high to sink the milk under the coffee. Finish low and close for a little art.' },
    ],
    finish: 'For iced, skip the steaming: ice, cold milk, then the shot on top.',
  }),
  drink({ cup: 280, shot: 36, adds: [{ name: 'Chocolate', grams: 20 }, { name: 'Milk', grams: 180 }], foam: 1 }, {
    id: 'mocha', name: 'Mocha', note: 'A latte with real chocolate.',
    steps: [
      { at: 0, title: 'Chocolate first', text: 'Put chopped dark chocolate or drinking chocolate in the cup.', adds: 0 },
      shot('Pull the shot straight onto the chocolate and stir until it is smooth.'),
      steam('Add air for two or three seconds, then sink the tip and let the milk spin.', 1),
      { at: 0, title: 'Pour', text: 'Pour the milk in and leave a little foam on top.' },
    ],
    finish: 'Using sweetened chocolate? Taste it before you add sugar.',
  }),
]
