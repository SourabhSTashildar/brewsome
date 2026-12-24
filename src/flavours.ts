// Our own tasting wheel. The SCA's wheel may not be altered or watermarked, so nothing here is taken from its layout or wording.
export type Family = { name: string; color: string; light?: boolean; notes: string[] }
export const FAMILIES: Family[] = [
  { name: 'Floral', color: '#f2b8c1', notes: ['Jasmine', 'Rose', 'Orange blossom', 'Hibiscus', 'Chamomile'] },
  { name: 'Citrus', color: '#f8d24a', notes: ['Lemon', 'Lime', 'Orange', 'Grapefruit', 'Tangerine'] },
  { name: 'Juicy', color: '#f4a261', notes: ['Peach', 'Apple', 'Mango', 'Pineapple', 'Grape'] },
  { name: 'Berry', color: '#b8405c', light: true, notes: ['Strawberry', 'Blueberry', 'Raspberry', 'Blackcurrant', 'Cherry'] },
  { name: 'Winey', color: '#7d3f5d', light: true, notes: ['Red wine', 'Cider', 'Rum', 'Raisin', 'Fig'] },
  { name: 'Spice', color: '#b3502a', light: true, notes: ['Cinnamon', 'Clove', 'Cardamom', 'Black pepper', 'Nutmeg'] },
  { name: 'Roasty', color: '#43291e', light: true, notes: ['Toast', 'Malt', 'Smoke', 'Tobacco', 'Burnt sugar'] },
  { name: 'Nut, cocoa', color: '#83502f', light: true, notes: ['Dark chocolate', 'Milk chocolate', 'Almond', 'Hazelnut', 'Peanut'] },
  { name: 'Sweet', color: '#e5a63b', notes: ['Honey', 'Caramel', 'Jaggery', 'Vanilla', 'Maple syrup'] },
  { name: 'Earthy', color: '#9db27e', notes: ['Black tea', 'Fresh herbs', 'Cut grass', 'Cedar', 'Damp earth'] },
]
