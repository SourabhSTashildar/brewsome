import type { DripperId } from '../drippers'

type Ribs = 'swirl' | 'fine' | 'petals' | 'pleats' | 'short' | 'straight' | 'few' | 'none'
/** How a dripper is drawn. `rim` and `foot` are half its width at the top and bottom. */
export type Look = { rim: number; foot: number; ribs: Ribs; tint?: string; grip?: string; handle?: false; valve?: true }
const cone = { rim: 130, foot: 36 }
const flat = { rim: 120, foot: 84 }
const wedge = { rim: 126, foot: 66 }
const STEEL = '#d9dad4'
const CREAM = '#f3e3c6'

// Chemex is drawn on its own in Brewer.tsx; its entry only keeps this table complete.
export const LOOK: Record<DripperId, Look> = {
  v60: { ...cone, ribs: 'swirl' },
  neo: { ...cone, ribs: 'fine' },
  switch: { ...cone, ribs: 'swirl', valve: true, handle: false },
  'neo-switch': { ...cone, ribs: 'fine', valve: true, handle: false },
  mugen: { ...cone, ribs: 'few', tint: CREAM, grip: CREAM },
  'kalita-wave': { ...flat, ribs: 'few', tint: STEEL, grip: '#4b423d' },
  'kalita-102': { ...wedge, ribs: 'straight', tint: CREAM, grip: CREAM },
  'cafec-flower': { ...cone, ribs: 'petals', tint: '#f1c9b8', grip: '#f1c9b8' },
  'cafec-deep-27': { rim: 86, foot: 28, ribs: 'petals', tint: '#b9d9f7', handle: false },
  chemex: { ...cone, ribs: 'none' },
  origami: { ...cone, ribs: 'pleats', tint: '#bcd8c5', handle: false },
  april: { rim: 112, foot: 72, ribs: 'none', tint: '#fffdf8', handle: false },
  orea: { rim: 116, foot: 88, ribs: 'few', tint: '#c9c2bb', handle: false },
  clever: { ...wedge, ribs: 'straight', tint: '#b8aea6', grip: '#b8aea6', valve: true },
  melitta: { ...wedge, ribs: 'straight', tint: '#dc8f7c', grip: '#dc8f7c' },
  'bee-house': { ...wedge, foot: 58, ribs: 'none', tint: '#fffdf8', grip: '#fffdf8' },
  kono: { ...cone, ribs: 'short' },
  b75: { ...flat, foot: 78, ribs: 'fine', handle: false },
  stagg: { rim: 104, foot: 82, ribs: 'none', tint: '#6f6a64', handle: false },
  other: { ...cone, ribs: 'none', grip: '#e9d6b4' },
}

/** The lines on the wall, from rim to foot. */
export function ribs({ rim, foot, ribs: kind }: Look): string {
  if (kind === 'none') return ''
  if (kind === 'swirl') return 'M112 130c6 60 38 108 66 142M158 130c0 58 14 108 32 142M242 130c0 58-14 108-32 142M288 130c-6 60-38 108-66 142'
  const at = kind === 'few' ? [-0.5, 0, 0.5] : kind === 'petals' ? [-0.72, -0.3, 0.3, 0.72] : kind === 'short' ? [-0.8, -0.4, 0, 0.4, 0.8] : [-0.84, -0.63, -0.42, -0.21, 0, 0.21, 0.42, 0.63, 0.84]
  const from = kind === 'short' ? 212 : 130
  const wall = (y: number) => rim - ((rim - foot) * (y - 122)) / 158
  return at.map((u) => {
    const bend = kind === 'petals' ? u * 40 : 0
    return `M${200 + u * wall(from)} ${from}Q${200 + (u * (wall(from) + wall(272))) / 2 + bend} ${(from + 272) / 2} ${200 + u * wall(272)} 272`
  }).join('')
}

/** Origami's folded edge. */
export function rimLine(rim: number) {
  const n = 10
  const w = ((rim + 8) * 2) / n
  const top = Array.from({ length: n }, () => `l${w / 2}-13 ${w / 2} 13`).join('')
  return `M${192 - rim} 117${top}l-8 10H${200 - rim}z`
}
