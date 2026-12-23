// Burr travel per click, measured from zero (burrs touching).
// source 'maker': the manufacturer publishes the micron figure. 'listed': commonly cited by reviewers, not confirmed with the maker. 'custom': typed in by the visitor.
export type Grinder = { id: string; name: string; microns: number; perTurn?: number; source: 'maker' | 'listed' | 'custom' }

export const GRINDERS: Grinder[] = [
  { id: 'c40', name: 'Comandante C40', microns: 30, source: 'listed' },
  { id: 'c40-red', name: 'Comandante C40 Red Clix', microns: 15, source: 'listed' },
  { id: 'jx', name: '1Zpresso JX', microns: 25, perTurn: 30, source: 'listed' },
  { id: 'jx-pro', name: '1Zpresso JX-Pro', microns: 12.5, perTurn: 40, source: 'maker' },
  { id: 'j-ultra', name: '1Zpresso J-Ultra', microns: 8, perTurn: 100, source: 'maker' },
  { id: 'k-ultra', name: '1Zpresso K-Ultra', microns: 20, perTurn: 100, source: 'maker' },
  { id: 'k-max', name: '1Zpresso K-Max', microns: 22, source: 'listed' },
  { id: 'x-ultra', name: '1Zpresso X-Ultra', microns: 12.5, perTurn: 60, source: 'listed' },
  { id: 'k2', name: 'KINGrinder K2', microns: 18, source: 'listed' },
  { id: 'k6', name: 'KINGrinder K6', microns: 16, perTurn: 60, source: 'listed' },
]
