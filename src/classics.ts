import type { Recipe } from './recipes'

// Well-known recipes, with the numbers their sources publish. Steps are in our own words.
// `estimated` marks clicks the source does not give, so the page can say they are ours.
const pour = (start: number) => ({ start, min: start - 4, max: start + 4, step: 1 })

export const CLASSICS: Recipe[] = [
  {
    id: 'kasuya-46', method: 'pour-over', by: 'Tetsu Kasuya', name: 'The 4:6 method', note: 'Five pours. The first two set sweetness, the last three set strength.', temp: '92°C', time: '3 min 30', grind: 'Coarse', c40: 30,
    source: { name: 'Hario', url: 'https://hario.co.uk/blogs/hario-ambassadors/hario-v60-recipe-interview-with-hario-ambassador-tetsu-kasuya' },
    ratio: pour(15), amount: { start: 300, min: 150, max: 600, step: 10, label: 'Water' },
    prep: 'Rinse the paper filter, tip that water out, add the coffee and zero the scale. Grind coarser than you normally would.',
    total: 210, out: [[8, 0], [45, 0.14], [90, 0.37], [130, 0.57], [160, 0.76], [205, 1]],
    steps: [
      { at: 0, title: 'First pour', text: 'Wet all the grounds.', why: 'A smaller first pour makes a sweeter cup. A bigger one makes it brighter.', pour: { to: 50 / 300, over: 10 } },
      { at: 45, title: 'Second pour', text: 'Slow circles. This completes the first 40 percent.', pour: { to: 0.4, over: 12 } },
      { at: 90, title: 'Third pour', text: 'The last 60 percent starts here.', why: 'More, smaller pours in this half make a stronger cup.', pour: { to: 0.6, over: 10 } },
      { at: 130, title: 'Fourth pour', text: 'Same again.', pour: { to: 0.8, over: 10 } },
      { at: 160, title: 'Fifth pour', text: 'Up to the full weight, then let it drain.', pour: { to: 1, over: 10 } },
    ],
    finish: 'Take the dripper off now, even if it is still dripping. The last drops are the harsh ones.',
  },
  {
    id: 'three-pour', method: 'pour-over', by: 'La Cabra', name: 'The three-pour', note: 'A bloom and two even pours. An easy one to repeat.', temp: '96°C', time: '3 min', grind: 'Medium-fine', c40: 22, estimated: true,
    source: { name: 'La Cabra', url: 'https://us.lacabra.com/pages/v60-brew-guide' },
    ratio: pour(250 / 15), amount: { start: 250, min: 150, max: 500, step: 10, label: 'Water' },
    prep: 'Rinse the paper filter, tip that water out, add the coffee and zero the scale.',
    total: 180, out: [[8, 0], [45, 0.14], [75, 0.45], [90, 0.55], [120, 0.78], [175, 1]],
    steps: [
      { at: 0, title: 'Bloom', text: 'Wet all the grounds, then wait.', pour: { to: 60 / 250, over: 12 } },
      { at: 45, title: 'Second pour', text: 'Steady circles from the middle outwards.', pour: { to: 155 / 250, over: 20 } },
      { at: 90, title: 'Third pour', text: 'Same again, up to the full weight. Let it drain.', pour: { to: 1, over: 20 } },
    ],
    finish: 'Swirl the server and pour.',
  },
  {
    id: 'hoffmann-v60', method: 'pour-over', by: 'James Hoffmann', name: 'The Ultimate V60', note: 'Two cups, two big pours, very hot water.', temp: '100°C', time: '3 min 30', grind: 'Medium-fine', c40: 22, estimated: true,
    source: { name: 'Hario USA', url: 'https://www.hario-usa.com/blogs/recipes-and-more-from-friends/james-hoffmann-uitimate-v60-technique' },
    ratio: pour(500 / 30), amount: { start: 500, min: 250, max: 700, step: 10, label: 'Water' },
    prep: 'Rinse the paper with water just off the boil. Add the coffee, make a small well in the middle and zero the scale.',
    total: 210, out: [[8, 0], [45, 0.07], [75, 0.32], [105, 0.6], [200, 1]],
    steps: [
      { at: 0, title: 'Bloom', text: 'Pour, then swirl the dripper until every ground is wet.', why: 'The swirl does the work of a spoon without tearing the paper.', pour: { to: 60 / 500, over: 10 } },
      { at: 45, title: 'Big pour', text: 'Reach 60 percent of the water in thirty seconds.', pour: { to: 0.6, over: 30 } },
      { at: 75, title: 'Slow pour', text: 'Gentler now. Keep the cone topped up to the end.', why: 'A full cone holds its heat.', pour: { to: 1, over: 30 } },
      { at: 105, title: 'Stir and swirl', text: 'Stir once each way with a spoon. Let it drop a little, then swirl.', why: 'This leaves a flat bed and no grounds stuck to the walls.' },
    ],
    finish: 'Look at the bed. Flat means it brewed evenly.',
  },
  {
    id: 'hoffmann-one-cup', method: 'pour-over', by: 'James Hoffmann', name: 'The one-cup V60', note: 'Five small pours, made for a single mug.', temp: 'Freshly boiled', time: '3 min', grind: 'Medium-fine', c40: 21, estimated: true,
    source: { name: 'Hario USA', url: 'https://www.hario-usa.com/blogs/recipes-and-more-from-friends/james-hoffmann-1-cup-v60-technique' },
    ratio: pour(250 / 15), amount: { start: 250, min: 180, max: 350, step: 10, label: 'Water' },
    prep: 'Rinse the paper filter, tip that water out, add the coffee and zero the scale.',
    total: 180, out: [[8, 0], [45, 0.1], [70, 0.3], [90, 0.48], [110, 0.66], [175, 1]],
    steps: [
      { at: 0, title: 'Bloom', text: 'Pour, then give it a gentle swirl.', pour: { to: 0.2, over: 10 } },
      { at: 45, title: 'Second pour', text: 'Slow and steady.', pour: { to: 0.4, over: 15 } },
      { at: 70, title: 'Third pour', text: 'Ten seconds of pouring, ten of rest.', why: 'Small pours keep a small brew hot.', pour: { to: 0.6, over: 10 } },
      { at: 90, title: 'Fourth pour', text: 'Same again.', pour: { to: 0.8, over: 10 } },
      { at: 110, title: 'Fifth pour', text: 'Up to the full weight. One last gentle swirl, then let it drain.', pour: { to: 1, over: 10 } },
    ],
    finish: 'It should finish around three minutes, but a little either way is normal.',
  },
  {
    id: 'hoffmann-aeropress', method: 'aeropress', by: 'James Hoffmann', name: 'The Ultimate AeroPress', note: 'Little coffee, no stirring, no fuss.', temp: '99°C', time: '3 min', grind: 'Fine side of medium', c40: 16, estimated: true, flipAt: 0,
    source: { name: 'AeroPrecipe', url: 'https://aeroprecipe.com/recipes/james-hoffmann-aeropress-recipe' },
    ratio: pour(200 / 11), amount: { start: 200, min: 100, max: 240, step: 10, label: 'Water' },
    prep: 'Set the AeroPress the right way up on your cup, paper in the cap. No need to rinse it. Add the coffee and zero the scale.',
    total: 180, out: [[12, 0], [150, 0.06], [180, 1]], plunge: [[150, 0], [180, 1]],
    steps: [
      { at: 0, title: 'Pour', text: 'All the water, wetting all the coffee.', pour: { to: 1, over: 10 } },
      { at: 10, title: 'Seal it', text: 'Rest the plunger a centimetre inside the top. Then wait.', why: 'The seal stops it dripping through.' },
      { at: 120, title: 'Swirl', text: 'Hold both parts and swirl gently. Let it settle for thirty seconds.' },
      { at: 150, title: 'Press', text: 'Gently, all the way down, over thirty seconds.' },
    ],
    finish: 'Written for light roasts. For darker coffee, start with cooler water.',
  },
  {
    id: 'wendelboe-aeropress', method: 'aeropress', by: 'Tim Wendelboe', name: 'The ninety-second AeroPress', note: 'Quick and clean, from the Oslo roaster.', temp: '96°C', time: '1 min 30', grind: 'Fine filter', c40: 18, flipAt: 0,
    source: { name: 'AeroPrecipe', url: 'https://aeroprecipe.com/recipes/tim-wendelboe' },
    ratio: pour(200 / 14), amount: { start: 200, min: 100, max: 240, step: 10, label: 'Water' },
    prep: 'Rinse the paper under the tap for ten seconds. Set the AeroPress the right way up on your cup, add the coffee and zero the scale.',
    total: 100, out: [[12, 0], [75, 0.06], [100, 1]], plunge: [[75, 0], [100, 1]],
    steps: [
      { at: 0, title: 'Pour', text: 'All the water, over all the coffee.', pour: { to: 1, over: 10 } },
      { at: 10, title: 'Stir and seal', text: 'Three stirs, back to front. Then put the plunger in to stop the drip.' },
      { at: 70, title: 'Stir again', text: 'Plunger out, three more stirs, no more than that.' },
      { at: 75, title: 'Press', text: 'Lean on it with your body weight.' },
    ],
    finish: 'Best with something light and fruity.',
  },
  {
    id: 'van-bunnik-aeropress', method: 'aeropress', by: 'Wendelien van Bunnik', name: 'The 2019 world champion', note: 'A strong, short brew that you top up with hot water.', temp: '92°C', time: '1 min 15', grind: 'Medium-coarse', c40: 28, estimated: true, flipAt: 0, topUp: true,
    source: { name: 'AeroPress', url: 'https://aeropress.com/blogs/w-a-c-aeropress-recipes/1st-wendelien-van-bunnik-the-netherlands-2019' },
    ratio: { start: 100 / 30, min: 100 / 30 - 0.5, max: 100 / 30 + 2, step: 0.5 }, amount: { start: 100, min: 50, max: 130, step: 10, label: 'Water in the AeroPress' },
    prep: 'Paper in the cap, AeroPress on a sturdy mug. Add the coffee, shake it level and zero the scale. Keep the kettle hot for later.',
    total: 75, out: [[12, 0], [45, 0.08], [75, 1]], plunge: [[45, 0], [75, 1]],
    steps: [
      { at: 0, title: 'Pour', text: 'Only half the water goes in now.', pour: { to: 1, over: 10 } },
      { at: 10, title: 'Stir', text: 'Ten stirs, in circles. Then put the plunger in gently.' },
      { at: 45, title: 'Press', text: 'Take it off the scale and press gently.' },
    ],
    finish: 'Now top it up with the same weight of hot water again, or a little more, until it tastes right.',
  },
  {
    id: 'hoffmann-french-press', method: 'french-press', by: 'James Hoffmann', name: 'The no-plunge French press', note: 'Ten patient minutes for a cup without the grit.', temp: '100°C', time: '9 min 30', grind: 'Medium-coarse', c40: 28, estimated: true,
    source: { name: 'Honest Coffee Guide', url: 'https://honestcoffeeguide.com/brew-recipes/james-hoffmann-french-press/' },
    ratio: pour(500 / 30), amount: { start: 500, min: 200, max: 1000, step: 20, label: 'Water' },
    prep: 'Add the coffee to the press and zero the scale. Keep two spoons ready.',
    total: 570, out: [], plunge: [[555, 0], [570, 0.25]],
    steps: [
      { at: 0, title: 'Pour', text: 'All the water, in about ten seconds.', pour: { to: 1, over: 10 } },
      { at: 10, title: 'Wait', text: 'Leave it until four minutes.' },
      { at: 240, title: 'Break the crust', text: 'Stir the top, then scoop off the foam and floating grounds with two spoons.' },
      { at: 270, title: 'Wait again', text: 'At least five more minutes. Eight is better.', why: 'The fine grit sinks, and the coffee cools to a temperature you can taste.' },
      { at: 555, title: 'Lower the plunger', text: 'Only to the surface. Do not push it down.', why: 'It is just a strainer here. Plunging stirs up everything that settled.' },
    ],
    finish: 'Pour slowly, and leave the last bit in the press.',
  },
]
