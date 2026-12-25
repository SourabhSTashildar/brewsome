import { flow, holds, type DripperId } from './drippers'
import type { Person } from './people'
import type { Recipe, Step } from './recipes'

// Recipes for drippers other than the V60, with the numbers their sources publish. Steps are in our own words.
type Line = [at: number, title: string, text: string, to?: number, over?: number, why?: string]
type Card = Pick<Recipe, 'id' | 'name' | 'note' | 'temp' | 'grind' | 'c40' | 'prep' | 'finish'> & {
  dripper: DripperId; by: Person; source: [string, string]; coffee: number; water: number; total: number; time: string; lines: Line[]
  /** Smallest and largest amounts of water that fit the dripper. */
  range: [number, number]
} & Partial<Pick<Recipe, 'suggested' | 'estimated'>>

function card({ dripper, source, coffee, water, lines, range, total, ...rest }: Card): Recipe {
  const steps: Step[] = lines.map(([at, title, text, to, over, why]) => ({ at, title, text, why, pour: to === undefined ? undefined : { to: to / water, over: over ?? 10 } }))
  const ratio = water / coffee
  return {
    estimated: true, ...rest, method: 'pour-over', dripper, total, steps, source: { name: source[0], url: source[1] },
    ratio: { start: ratio, min: ratio - 4, max: ratio + 4, step: 1 }, amount: { start: water, min: range[0], max: range[1], step: 10, label: 'Water' },
    out: flow(steps.filter((s) => s.pour).map((s) => ({ at: s.at, to: s.pour!.to as number, over: s.pour!.over })), total, holds(steps, total, dripper)),
  }
}
const RINSE = 'Rinse the paper filter, tip that water out, add the coffee and zero the scale.'
const FLAT = 'Set the paper in gently so it keeps its ripples, and rinse it. Tip that water out, add the coffee, shake it level and zero the scale.'

export const POUROVERS: Recipe[] = [
  // Hario
  card({
    id: 'quality-neo', dripper: 'neo', by: 'Quality Life', name: 'The two-stage Neo', note: 'One lively pour for aroma, one calm pour for sweetness.', temp: '92°C', time: '2 min 30', grind: 'Medium-fine', c40: 20,
    source: ['Quality Life', 'https://www.qualitylife.coffee/en/pages/hario-neo-v60-recipe'], coffee: 15, water: 240, range: [150, 450], total: 150, prep: RINSE,
    lines: [
      [0, 'Bloom', 'Circle outwards quickly and wet every ground.', 40, 8, 'The Neo drains fast, so dry spots stay dry.'],
      [35, 'Strong pour', 'A thick stream in circles, to 60 percent of the water.', 144, 15, 'The movement brings out aroma and acidity.'],
      [65, 'Gentle pour', 'Once the level has dropped a little, pour softly into the middle.', 240, 20, 'A calm pour adds sweetness without harshness.'],
    ],
    finish: 'Swirl the server and pour.',
  }),
  card({
    id: 'kasuya-switch', dripper: 'switch', by: 'Tetsu Kasuya', name: 'The hybrid Switch', note: 'Pours through first, then steeps in cooler water for a sweet finish.', temp: '93°C', time: '3 min', grind: 'Medium-fine', c40: 20,
    source: ['Honest Coffee Guide', 'https://honestcoffeeguide.com/brew-recipes/tetsu-kasuya-hybrid-method/'], coffee: 20, water: 280, range: [140, 320], total: 180,
    prep: 'Rinse the paper with the switch closed, then open it and tip the water out. Add the coffee, level it and zero the scale. Leave the switch open, and keep some cold water next to the kettle.',
    lines: [
      [0, 'Bloom, switch up', 'Pour from the middle outwards. It runs straight through.', 60, 10],
      [30, 'Second pour', 'Slow circles. Then cool the kettle to about 70°C with cold water.', 120, 10, 'Cooler water later on pulls out less bitterness.'],
      [75, 'Close and pour', 'Close the switch, then pour the 70°C water in circles.', 280, 20],
      [105, 'Open the switch', 'Let it all drain.'],
    ],
    finish: 'Take the dripper off at three minutes, even if it is still dripping.',
  }),
  card({
    id: 'chronicler-switch', dripper: 'switch', by: 'The Coffee Chronicler', name: 'The half-and-half Switch', note: 'Half pours through, half steeps. Hard to get wrong.', temp: '93°C', suggested: 'heat', time: '3 min', grind: 'Medium-fine', c40: 23,
    source: ['The Coffee Chronicler', 'https://coffeechronicler.com/hario-switch/'], coffee: 16, water: 256, range: [200, 400], total: 180,
    prep: 'Rinse the paper, tip that water out, add the coffee and zero the scale. Leave the switch open.',
    lines: [
      [0, 'First half', 'Pour half the water in slow circles, with the switch open.', 128, 20],
      [45, 'Close, second half', 'Close the switch and pour the rest.', 256, 20, 'Now it steeps, so your pouring matters less.'],
      [120, 'Open the switch', 'Let it drain.'],
    ],
    finish: 'Swirl the server and pour.',
  }),
  card({
    id: 'kasuya-mugen', dripper: 'mugen', by: 'Tetsu Kasuya', name: 'The single pour', note: 'All the water in fifteen seconds. Then you wait.', temp: '93°C', suggested: 'heat', time: '2 min', grind: 'Medium-fine', c40: 21,
    source: ['CoffeeGeek', 'https://coffeegeek.com/reviews/snapshot/hario-mugen-dripper-review/'], coffee: 25, water: 300, range: [150, 320], total: 120, prep: RINSE,
    lines: [
      [0, 'Pour it all', 'Fast circles over all the grounds. Stop just below the rim.', 300, 15, 'The rush of water does the stirring for you.'],
      [15, 'Wait', 'Hands off. It should be through about a minute and a half later.', undefined, undefined, 'For a light roast, grind finer so it takes up to two minutes.'],
    ],
    finish: 'The coffee left behind should form a neat cone.',
  }),
  // Flat bottoms
  card({
    id: 'ozone-wave', dripper: 'kalita-wave', by: 'Ozone Coffee', name: 'The one-cup Wave', note: 'A bloom and two pours, for a single mug.', temp: '93°C', time: '2 min 45', grind: 'Medium', c40: 25,
    source: ['Ozone Coffee', 'https://ozonecoffee.co.uk/pages/kalita-wave-brew-guide'], coffee: 15, water: 250, range: [200, 320], total: 165, prep: FLAT,
    lines: [
      [0, 'Bloom', 'Gentle circles until all the coffee is wet.', 50, 10],
      [30, 'Second pour', 'Half of it in circles, the other half into the middle.', 150, 18],
      [70, 'Third pour', 'The same again, up to the full weight.', 250, 18],
    ],
    finish: 'When the dripping slows to a stop, take the dripper off.',
  }),
  card({
    id: 'ozone-wave-two', dripper: 'kalita-wave', by: 'Ozone Coffee', name: 'The Wave for two', note: 'The same recipe doubled, for the bigger 185.', temp: '93°C', time: '3 min 45', grind: 'Medium', c40: 25,
    source: ['Ozone Coffee', 'https://ozonecoffee.co.uk/pages/kalita-wave-brew-guide'], coffee: 30, water: 500, range: [350, 600], total: 225, prep: FLAT,
    lines: [
      [0, 'Bloom', 'Gentle circles until all the coffee is wet.', 100, 14],
      [30, 'Second pour', 'Half of it in circles, the other half into the middle.', 300, 30],
      [90, 'Third pour', 'The same again, up to the full weight.', 500, 30],
    ],
    finish: 'When the dripping slows to a stop, take the dripper off.',
  }),
  card({
    id: 'madcap-wave', dripper: 'kalita-wave', by: 'Madcap Coffee', name: 'The pulse pour', note: 'Seven small pours that keep the water low and even.', temp: '97°C', time: '3 min 30', grind: 'Medium', c40: 25,
    source: ['Madcap Coffee', 'https://www.madcapcoffee.com/blogs/news/how-we-brew-kalita-185-recipe'], coffee: 21, water: 355, range: [250, 500], total: 210, prep: FLAT,
    lines: [
      [0, 'Bloom', 'Wet all the coffee.', 50, 8],
      [15, 'Second pour', 'Small circles.', 100, 8],
      [40, 'Third pour', 'Pour again when the water drops to the coffee.', 150, 8, 'That is about every 25 seconds. Go by the water, not the clock.'],
      [65, 'Fourth pour', 'Same again.', 200, 8],
      [90, 'Fifth pour', 'Same again.', 250, 8],
      [115, 'Sixth pour', 'Go once around the ripples to wash the grounds down.', 300, 8],
      [140, 'Last pour', 'Up to the full weight, then let it drain.', 355, 9],
    ],
    finish: 'Swirl the server and pour.',
  }),
  card({
    id: 'klatch-april', dripper: 'april', by: 'Klatch Coffee', name: 'The four-pour April', note: 'Circles first, then straight into the middle.', temp: '93°C', time: '3 min 20', grind: 'Medium-coarse', c40: 28,
    source: ['Klatch Coffee', 'https://klatchcoffee.com/brew-guides/april-brewer'], coffee: 28, water: 400, range: [200, 450], total: 200, prep: FLAT,
    lines: [
      [0, 'Bloom', 'A slow spiral out from the middle.', 50, 10],
      [35, 'Second pour', 'Spiral out from the middle.', 200, 20],
      [75, 'Third pour', 'Half as a spiral, half into the middle.', 300, 15],
      [105, 'Fourth pour', 'The same again, up to the full weight.', 400, 15],
    ],
    finish: 'Slower than 3:20? Grind coarser next time. Faster? Grind finer.',
  }),
  card({
    id: 'wolfl-orea', dripper: 'orea', by: 'Wildkaffee', name: 'The 2024 world champion', note: 'Martin Wölfl’s winning brew, at 1 to 16.', temp: '93°C', time: '2 min 20', grind: 'Medium-fine', c40: 23, estimated: false,
    source: ['Beean Coffee', 'https://beeancoffee.com/martin-wolfl-wbrc-2024-winning-orea-v4-recipe/'], coffee: 17, water: 270, range: [160, 400], total: 140, prep: FLAT,
    lines: [
      [0, 'First pour', 'Wet all the coffee.', 60, 8],
      [40, 'Second pour', 'Slow circles.', 120, 8],
      [80, 'Third pour', 'A slightly smaller one.', 170, 7],
      [120, 'Last pour', 'The biggest, up to the full weight.', 270, 12],
    ],
    finish: 'Swirl it and let it cool. The best of it shows when it is warm, not hot.',
  }),
  // Wedges
  card({
    id: 'luxxe-102', dripper: 'kalita-102', by: 'Caffe Luxxe', name: 'The café 102', note: 'A big bloom, then one long pour.', temp: '93°C', time: '3 min 30', grind: 'Medium', c40: 25,
    source: ['Caffe Luxxe', 'https://caffeluxxe.com/pages/how-to-brew-kalita-102-dripper'], coffee: 30, water: 400, range: [250, 500], total: 210,
    prep: 'Fold the seams of the paper, set it in and rinse it. Tip that water out, add the coffee and zero the scale.',
    lines: [
      [0, 'Bloom', 'Zigzag from top to bottom until all the coffee is wet.', 100, 12],
      [30, 'Long pour', 'Spiral out and back in, over and over. Stay off the paper.', 400, 60, 'Water that lands on the paper runs past the coffee.'],
    ],
    finish: 'Slower than 3:30? Grind coarser next time. Faster? Grind finer.',
  }),
  card({
    id: 'pts-melitta', dripper: 'melitta', by: 'PT’s Coffee', name: 'The half-full pour', note: 'Bloom, then keep the filter half full to the end.', temp: '92°C', time: '2 min 45', grind: 'Medium', c40: 25,
    source: ['PT’s Coffee', 'https://ptscoffee.com/pages/pts-pour-over-brew-guide'], coffee: 25, water: 375, range: [220, 500], total: 165,
    prep: 'Fold the seams of the paper, set it in and rinse it. Tip that water out, add the coffee and zero the scale.',
    lines: [
      [0, 'Bloom', 'Slow circles from the middle to the edge.', 50, 10],
      [30, 'Steady pour', 'Slow circles. Keep the filter about half full.', 375, 80, 'A steady level means steady heat.'],
    ],
    finish: 'Swirl the server and pour.',
  }),
  card({
    id: 'hoffmann-clever', dripper: 'clever', by: 'James Hoffmann', name: 'Water first', note: 'The water goes in before the coffee, so it drains in half the time.', temp: '90°C', time: '3 min 30', grind: 'Medium-fine', c40: 22,
    source: ['Honest Coffee Guide', 'https://honestcoffeeguide.com/brew-recipes/james-hoffmann-clever-dripper/'], coffee: 18, water: 300, range: [180, 400], total: 210,
    prep: 'Rinse the paper and tip that water out. Zero the scale with the dripper empty. Keep the coffee aside: it goes in after the water.',
    lines: [
      [0, 'Water', 'Pour it all in, with no coffee yet.', 300, 15],
      [15, 'Coffee in', 'Add the coffee and stir until all of it is wet.', undefined, undefined, 'Coffee on top does not clog the paper.'],
      [120, 'Stir again', 'Break the crust and let it settle.'],
      [150, 'Set it on your cup', 'It drains by itself, in about a minute.'],
    ],
    finish: 'Weak? Grind a little finer. Too strong or bitter? Coarser.',
  }),
  // Cones
  card({
    id: 'muyu-flower', dripper: 'cafec-flower', by: 'MUYU Coffee', name: 'The five-pour Flower', note: 'Small circles in the middle, so the coffee swells and breathes.', temp: '93°C', time: '2 min 40', grind: 'Medium-coarse', c40: 28,
    source: ['MUYU Coffee Roasters', 'https://brass-lilac-9jj7.squarespace.com/blog/v-shaped-cone-dripper-intermediate-brewing-guide'], coffee: 13, water: 200, range: [150, 400], total: 160, prep: RINSE,
    lines: [
      [0, 'Bloom', 'A slow circle over all the grounds.', 40, 15],
      [30, 'Second pour', 'Coin-sized circles in the middle.', 110, 15, 'The coffee foams up and lets its gas go.'],
      [60, 'Third pour', 'The same small circles.', 140, 8],
      [90, 'Fourth pour', 'Circle outwards, but stay off the paper.', 170, 8],
      [120, 'Last pour', 'The same, up to the full weight.', 200, 8],
    ],
    finish: 'It should be through by 2:45.',
  }),
  card({
    id: 'perc-deep-27', dripper: 'cafec-deep-27', by: 'PERC Coffee', name: 'The ten-gram cup', note: 'A small cup that still tastes big.', temp: '92°C', suggested: 'heat', time: '2 min 15', grind: 'Medium', c40: 20,
    source: ['PERC Coffee', 'https://perccoffee.com/pages/deep-27'], coffee: 10, water: 160, range: [100, 250], total: 135, prep: RINSE,
    lines: [
      [0, 'Bloom', 'Wet all the coffee.', 30, 8],
      [60, 'Second pour', 'Slowly, into the middle.', 80, 10],
      [80, 'Third pour', 'The same again.', 120, 10],
      [100, 'Last pour', 'Up to the full weight, then let it drain.', 160, 10],
    ],
    finish: 'Pour it straight away. Small cups cool fast.',
  }),
  card({
    id: 'equator-origami', dripper: 'origami', by: 'Equator Coffees', name: 'The clean Origami', note: 'A bloom, a long pour and a short one.', temp: '96°C', time: '3 min', grind: 'Medium-fine', c40: 22,
    source: ['Equator Coffees', 'https://www.equatorcoffees.com/blogs/guides/origami'], coffee: 22, water: 370, range: [200, 450], total: 180,
    prep: 'Use a cone paper. Rinse it with plenty of water so the dripper gets hot, tip that out, add the coffee and zero the scale.',
    lines: [
      [0, 'Bloom', 'Start in the middle.', 50, 10],
      [30, 'Long pour', 'Circle slowly outwards. Stay off the edge of the paper.', 250, 50, 'Water on the edge makes the paper fold into the pleats.'],
      [120, 'Short pour', 'The same way, up to the full weight.', 370, 30],
    ],
    finish: 'Slower than three minutes? Grind coarser next time.',
  }),
  card({
    id: 'mills-origami', dripper: 'origami', by: 'Alexander Mills', name: 'The small Origami', note: 'One bloom, one pour, one small cup.', temp: '99°C', time: '2 min', grind: 'Medium-fine', c40: 20,
    source: ['Pull & Pour', 'https://pullandpourcoffee.com/origami-dripper-pour-over-recipe/'], coffee: 12.5, water: 200, range: [150, 400], total: 120,
    prep: 'This one uses a Wave paper. Rinse it, tip that water out, add the coffee and zero the scale.',
    lines: [
      [0, 'Bloom', 'Pour, then swirl the dripper gently a few times.', 40, 8],
      [40, 'One long pour', 'Slow circles, ending around the outside. Swirl once more.', 200, 35],
    ],
    finish: 'Swirl the server and pour.',
  }),
  card({
    id: 'equator-chemex', dripper: 'chemex', by: 'Equator Coffees', name: 'The Chemex for three', note: 'A bloom and three even pours. A jug to share.', temp: '96°C', time: '4 min 30', grind: 'Medium-coarse', c40: 28,
    source: ['Equator Coffees', 'https://www.equatorcoffees.com/blogs/guides/chemex'], coffee: 45, water: 720, range: [300, 900], total: 270,
    prep: 'Open the paper into a cone and put the side with three layers against the spout. Rinse it well, pour the water out, add the coffee and zero the scale.',
    lines: [
      [0, 'Bloom', 'Start in the middle and wet all the coffee.', 90, 15],
      [30, 'Second pour', 'Circle out and back in. Stay off the paper.', 300, 30],
      [90, 'Third pour', 'The same again.', 510, 30],
      [150, 'Last pour', 'Up to the full weight, then let it drain.', 720, 30],
    ],
    finish: 'Lift the paper out, swirl and pour.',
  }),
]
