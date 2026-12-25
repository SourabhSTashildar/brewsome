// The looks a postcard can have: a scene behind everything, and colours that belong with it. All drawn here, so nothing is downloaded.
type C = CanvasRenderingContext2D
export type Theme = {
  name: string
  /** One flat colour that stands in for the scene, behind words on a photo and between photos. */
  bg: string
  /** Words straight on the scene. */
  ink: string
  paper: string
  /** Words on the paper, and on `pop`. */
  pen: string
  /** The brew chart on the paper. */
  accent: string
  /** The brew chart on the scene. */
  pop: string
  stamp: string
  /** Stands in for a photo: a sun on this ground. */
  ground: string
  sun: string
  /** Calm when words sit straight on it: no fine lines that could cross them out. */
  scene: (c: C, w: number, h: number, calm?: boolean) => void
}

const down = (c: C, w: number, h: number, stops: [number, string][]) => {
  const g = c.createLinearGradient(0, 0, 0, h)
  stops.forEach(([at, color]) => g.addColorStop(at, color))
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}
const disc = (c: C, x: number, y: number, r: number) => {
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fill()
}
/** A soft blot. Gradients rather than blur, which Safari's canvas lacks. */
const glow = (c: C, x: number, y: number, r: number, rgb: string, a: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${rgb},${a})`)
  g.addColorStop(0.5, `rgba(${rgb},${a * 0.55})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
/** The same scatter every time, so a card never changes between drawing and saving. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

export const THEMES = {
  morning: {
    name: 'Morning', bg: '#f6b92f', ink: '#35211a', paper: '#fffdf8', pen: '#35211a', accent: '#f6b92f', pop: '#fffdf8', stamp: '#d3e5d8', ground: '#ffe19a', sun: '#f6b92f',
    scene: (c, w, h) => {
      down(c, w, h, [[0, '#ffd979'], [0.55, '#f8c344'], [1, '#f3ae22']])
      // Sunrise: rings of light from the top corner.
      c.fillStyle = 'rgba(255,246,214,.2)'
      for (const r of [1.5, 1.18, 0.88, 0.6, 0.35]) disc(c, w * 0.92, h * 0.03, w * r)
    },
  },
  sky: {
    name: 'Clear sky', bg: '#a9cff5', ink: '#17304f', paper: '#fcfdff', pen: '#1d3350', accent: '#8dbff3', pop: '#fffdf4', stamp: '#ffd566', ground: '#cfe5fa', sun: '#ffd566',
    scene: (c, w, h) => {
      down(c, w, h, [[0, '#78b0ef'], [0.5, '#a9cff5'], [1, '#e2f0f8']])
      const roll = dice(11)
      for (const [x, y, s] of [[0.2, 0.05, 1.1], [0.92, 0.14, 1.25], [0.02, 0.42, 1], [1, 0.6, 1.1], [0.3, 0.97, 1.5], [0.85, 0.93, 1.2]]) {
        for (let i = 0; i < 16; i++) glow(c, x * w + (roll() - 0.5) * w * 0.46 * s, y * h + (roll() - 0.5) * w * 0.1 * s, w * (0.07 + roll() * 0.09) * s, '255,255,255', 0.5)
      }
    },
  },
  sunset: {
    name: 'Goa sunset', bg: '#f7a65a', ink: '#40190d', paper: '#fff9ee', pen: '#47200f', accent: '#f58f4b', pop: '#ffe9ae', stamp: '#ffc95c', ground: '#ffdca0', sun: '#f58f4b',
    scene: (c, w, h, calm) => {
      const sea = h * 0.6
      down(c, w, h, [[0, '#ffd583'], [0.34, '#fcb767'], [0.6, '#f79a58'], [0.601, '#f29a5c'], [1, '#f6b878']])
      // The sun goes down in slices, thinner and thinner.
      c.save()
      c.beginPath()
      c.rect(0, 0, w, sea)
      c.clip()
      c.fillStyle = '#ffe39c'
      const r = w * 0.42
      const y = sea - r * 0.5
      disc(c, w / 2, y, r)
      c.restore()
      if (calm) return
      for (let i = 0; i < 6; i++) {
        c.fillStyle = '#f9a35d'
        c.fillRect(0, sea - r * (0.06 + i * 0.16), w, r * (0.055 - i * 0.008))
      }
      const roll = dice(5)
      c.fillStyle = 'rgba(255,227,156,.55)'
      for (let i = 0; i < 26; i++) {
        const t = i / 26
        const wide = w * (0.36 - t * 0.12) * (0.4 + roll() * 0.9)
        const x = w / 2 - wide / 2 + (roll() - 0.5) * w * 0.12
        const y = sea + 12 + t * (h - sea)
        // Leaves room for the line at the foot of the card, in either size.
        if ((y > h * 0.855 && y < h * 0.91) || y > h * 0.94) continue
        c.fillRect(x, y, wide, 5 + t * 5)
      }
    },
  },
  backwater: {
    name: 'Backwater', bg: '#bcd8c5', ink: '#17362b', paper: '#fcfdf7', pen: '#1d3a2f', accent: '#8fc3a6', pop: '#fff2c4', stamp: '#f6c95a', ground: '#d8eadb', sun: '#f6c95a',
    scene: (c, w, h) => {
      c.fillStyle = '#d9ebdc'
      c.fillRect(0, 0, w, h)
      // Hills, then water, one behind the other.
      ;['#cce3d1', '#bfdbc7', '#b1d2bc', '#a5cab1', '#9ac3a8'].forEach((color, i) => {
        c.fillStyle = color
        c.beginPath()
        c.moveTo(0, h)
        const y = h * (0.1 + i * 0.185)
        for (let x = 0; x <= w; x += 12) c.lineTo(x, y + Math.sin(x / (w * (0.2 - i * 0.012)) + i * 2.1) * h * 0.028 + Math.sin(x / (w * 0.09) + i) * h * 0.007)
        c.lineTo(w, h)
        c.fill()
      })
    },
  },
  crema: {
    name: 'Crema', bg: '#f1dcba', ink: '#3b2216', paper: '#fffbf3', pen: '#3b2216', accent: '#dda667', pop: '#fff8e8', stamp: '#e9b77c', ground: '#f6e6cb', sun: '#dda667',
    scene: (c, w, h, calm) => {
      down(c, w, h, [[0, '#f8ebd3'], [1, '#ecd0a5']])
      // Milk folding into coffee: one ribbon, made of many fine lines.
      c.lineWidth = w / 260
      for (const [from, turn] of [[0.08, 0], [0.76, 2.2]]) {
        for (let i = 0; i < 46; i++) {
          const t = i / 45
          c.strokeStyle = `rgba(${Math.round(255 - t * 58)},${Math.round(249 - t * 105)},${Math.round(232 - t * 142)},${calm ? 0.28 : 0.62})`
          c.beginPath()
          for (let x = -20; x <= w + 20; x += 20) {
            const s = x / w
            c.lineTo(x, h * from + Math.sin(s * 4.4 + turn) * h * 0.055 + (t - 0.5) * h * 0.13 * Math.sin(s * 3.1 + turn + 0.6))
          }
          c.stroke()
        }
      }
    },
  },
  night: {
    name: 'Late cup', bg: '#223a56', ink: '#fdf1d6', paper: '#fff8e8', pen: '#1c2f49', accent: '#f6b92f', pop: '#ffd772', stamp: '#ffd772', ground: '#bfd3e8', sun: '#ffe7a6',
    scene: (c, w, h) => {
      down(c, w, h, [[0, '#17294a'], [0.6, '#27476a'], [1, '#35617c']])
      glow(c, w * 0.84, h * 0.07, w * 0.55, '255,231,166', 0.16)
      const roll = dice(23)
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(255,243,214,${0.12 + roll() * 0.3})`
        disc(c, roll() * w, roll() * roll() * h * 0.95, 1.4 + roll() * 2)
      }
    },
  },
} satisfies Record<string, Theme>
export type ThemeId = keyof typeof THEMES
export const FIRST: ThemeId = 'morning'
export const isTheme = (x: unknown): x is ThemeId => typeof x === 'string' && Object.hasOwn(THEMES, x)

/** A theme at thumbnail size: its scene, a print and a note. */
export function swatch(canvas: HTMLCanvasElement, id: ThemeId) {
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  const t: Theme = THEMES[id]
  const [w, h] = [1080, 1080]
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  t.scene(c, w, h)
  const card = (x: number, y: number, cw: number, ch: number, deg: number, inside: () => void) => {
    c.save()
    c.translate(x, y)
    c.rotate((deg * Math.PI) / 180)
    c.shadowColor = 'rgba(30,20,15,.3)'
    c.shadowBlur = 12
    c.fillStyle = t.paper
    c.fillRect(0, 0, cw, ch)
    c.shadowColor = 'transparent'
    inside()
    c.restore()
  }
  card(200, 180, 680, 470, -4, () => {
    c.fillStyle = t.ground
    c.fillRect(36, 36, 608, 398)
    c.fillStyle = t.sun
    disc(c, 340, 230, 145)
  })
  card(180, 560, 720, 360, 3, () => {
    c.fillStyle = t.pen
    c.fillRect(50, 56, 330, 50)
    c.fillStyle = t.stamp
    c.fillRect(560, 46, 110, 130)
    c.fillStyle = t.accent
    c.beginPath()
    c.moveTo(50, 310)
    for (const [x, y] of [[50, 270], [200, 240], [300, 240], [450, 200], [670, 200], [670, 310]]) c.lineTo(x, y)
    c.fill()
  })
}
