// Instagram handles of the people whose recipes we use. Each was checked against the author's own site,
// or against a profile that names them. Look-alikes exist: @jameshoffmann is not the coffee one.
export const PEOPLE = {
  'Tetsu Kasuya': 'tetsukasuya',
  'La Cabra': 'lacabracoffee',
  'James Hoffmann': 'jimseven',
  'Tim Wendelboe': 'timwendelboe',
  'Wendelien van Bunnik': 'wendeliendrinkscoffee',
  'Nguyen Coffee Supply': 'nguyencoffeesupply',
  CoffeeGeek: 'coffeegeek',
  'Coava Coffee': 'coavacoffee',
  'Vietnam Ca-phe Project': 'vncapheproject',
  'Hungry Huy': 'hungryhuy',
  'The Coffee Chronicler': 'thecoffeechronicler',
  'Ozone Coffee': 'ozonecoffeeuk',
  'Madcap Coffee': 'madcapcoffee',
  'Klatch Coffee': 'klatchcoffee',
  Wildkaffee: 'wildkaffee',
  'Quality Life': 'qualitylife.coffee',
  'Caffe Luxxe': 'caffeluxxe',
  'PT’s Coffee': 'pts.coffee',
  'MUYU Coffee': 'muyucoffeeroasters',
  'PERC Coffee': 'perccoffeeroasters',
  'Equator Coffees': 'equatorcoffees',
  'Alexander Mills': 'alexander.mills',
} as const
export type Person = keyof typeof PEOPLE

export const handleOf = (p: Person) => `@${PEOPLE[p]}`
export const profileOf = (p: Person) => `https://www.instagram.com/${PEOPLE[p]}/`
