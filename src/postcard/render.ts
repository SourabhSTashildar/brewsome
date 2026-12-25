import { gridOf, SCATTER } from './collage'
import { dripper } from '../drippers'
import { handleOf } from '../people'
import { body, compose, display, fit, type Words } from './words'
import { roastName } from '../roast'
import { shortName } from '../grinders'
import { clock, grams, profile, recipe, type Recipe } from '../recipes'
import { layers, type Layer } from '../drinks'
import { linkToEntry, recipeOf } from '../own'
import type { Entry } from '../useSetup'

// Draws the postcard on a canvas, entirely on the visitor's device.
export type Format = 'story' | 'post'
export type Layout = 'postcard' | 'photo' | 'album' | 'print'
export type Color = keyof typeof COLORS
export type Design = { format: Format; layout: Layout; color: Color; title: string; message: string; beans: string; from: string; /** Which collage, when there are several photos. */ grid: number }
export type Photo = { image: CanvasImageSource; w: number; h: number; /** -1 to 1: which edge shows. */ x: number; y: number; zoom: number }

export const SIZE: Record<Format, [number, number]> = { story: [1080, 1920], post: [1080, 1350] }
export const COLORS = {
  marigold: { bg: '#f6b92f', ink: '#35211a', pop: '#fffdf8', name: 'Marigold' },
  river: { bg: '#bcd8c5', ink: '#35211a', pop: '#f6b92f', name: 'River' },
  sand: { bg: '#f0dcbb', ink: '#35211a', pop: '#f6b92f', name: 'Sand' },
  led: { bg: '#b9d9f7', ink: '#35211a', pop: '#ffe19a', name: 'Sky' },
  coffee: { bg: '#5a3020', ink: '#fff3d6', pop: '#f6b92f', name: 'Coffee' },
}
const INK = '#35211a'
const MILK = '#fffdf8'
const BUTTER = '#ffe19a'
export const HANDLE = '@brewsome.coffee'
export const SITE = 'brewsome.web.app'
/** Where a photo landed on the card, so it can be tapped and dragged. */
export type Spot = { i: number; x: number; y: number; w: number; h: number }

type C = CanvasRenderingContext2D

export const loadFonts = () => Promise.all([document.fonts.load(display(80)), document.fonts.load(body(40, 500)), document.fonts.load(body(40, 700))])

/** The display font's plus is a hairline: "1+3" would read as 13. */
const figures = (text: string) => (text.includes('+') ? (px: number) => body(px * 0.88, 700) : display)

function tilted(c: C, x: number, y: number, w: number, h: number, deg: number, draw: () => void) {
  c.save()
  c.translate(x + w / 2, y + h / 2)
  c.rotate((deg * Math.PI) / 180)
  c.translate(-w / 2, -h / 2)
  draw()
  c.restore()
}

function paper(c: C, w: number, h: number, fill = MILK) {
  c.save()
  c.shadowColor = 'rgba(53,33,26,.3)'
  c.shadowBlur = 44
  c.shadowOffsetY = 18
  c.fillStyle = fill
  c.fillRect(0, 0, w, h)
  c.restore()
}

function picture(c: C, x: number, y: number, w: number, h: number, photo: Photo | null, art: CanvasImageSource | null, fill: string) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()
  if (photo) {
    const k = Math.max(w / photo.w, h / photo.h) * photo.zoom
    const pw = photo.w * k
    const ph = photo.h * k
    c.drawImage(photo.image, x + (w - pw) / 2 + (photo.x * (pw - w)) / 2, y + (h - ph) / 2 + (photo.y * (ph - h)) / 2, pw, ph)
  } else {
    // No photo yet: the brewer in front of the sun, as on the site.
    c.fillStyle = fill
    c.fillRect(x, y, w, h)
    c.fillStyle = '#f6b92f'
    c.beginPath()
    c.arc(x + w / 2, y + h * 0.54, Math.min(w, h) * 0.44, 0, 7)
    c.fill()
    if (art) {
      const ah = h * 0.82
      const aw = ah * (380 / 446)
      c.drawImage(art, x + (w - aw) / 2, y + h * 0.09, aw, ah)
    }
  }
  c.restore()
}

/** One photo, or several with a gap between them. */
function collage(c: C, x: number, y: number, w: number, h: number, photos: Photo[], grid: number, art: CanvasImageSource | null, fill: string, gap: string): Spot[] {
  if (photos.length < 2) {
    picture(c, x, y, w, h, photos[0] ?? null, art, fill)
    return photos.length ? [{ i: 0, x, y, w, h }] : []
  }
  c.fillStyle = gap
  c.fillRect(x, y, w, h)
  const g = 7
  return gridOf(photos.length, grid).map(([cx, cy, cw, ch], i) => {
    // The gap runs between photos, never around the outside.
    const l = x + cx * w + (cx > 0.001 ? g : 0)
    const t = y + cy * h + (cy > 0.001 ? g : 0)
    const r = x + (cx + cw) * w - (cx + cw < 0.999 ? g : 0)
    const b = y + (cy + ch) * h - (cy + ch < 0.999 ? g : 0)
    picture(c, l, t, r - l, b - t, photos[i], art, fill)
    return { i, x: l, y: t, w: r - l, h: b - t }
  })
}

function stamp(c: C, x: number, y: number, w: number, deg: number, fill: string, art: CanvasImageSource | null) {
  const h = w * 1.22
  const r = w / 22
  tilted(c, x, y, w, h, deg, () => {
    c.save()
    c.shadowColor = 'rgba(53,33,26,.25)'
    c.shadowBlur = 10
    c.shadowOffsetY = 4
    // Perforations: bites taken out of the edge.
    c.fillStyle = MILK
    c.beginPath()
    c.moveTo(0, 0)
    const side = (len: number, step: (d: number, bite: boolean) => void) => {
      const n = Math.round(len / (r * 3))
      const gap = len / n
      for (let i = 0; i < n; i++) step((i + 0.5) * gap, true)
      step(len, false)
    }
    side(w, (d, b) => (b ? c.arc(d, 0, r, Math.PI, 0, true) : c.lineTo(w, 0)))
    side(h, (d, b) => (b ? c.arc(w, d, r, -Math.PI / 2, Math.PI / 2, true) : c.lineTo(w, h)))
    side(w, (d, b) => (b ? c.arc(w - d, h, r, 0, Math.PI, true) : c.lineTo(0, h)))
    side(h, (d, b) => (b ? c.arc(0, h - d, r, Math.PI / 2, -Math.PI / 2, true) : c.lineTo(0, 0)))
    c.fill()
    c.restore()
    const m = w * 0.1
    c.fillStyle = fill
    c.fillRect(m, m, w - m * 2, h - m * 2)
    if (art) {
      const ah = h * 0.6
      c.drawImage(art, w / 2 - (ah * 0.852) / 2, h * 0.13, ah * 0.852, ah)
    }
    c.fillStyle = INK
    c.textAlign = 'center'
    c.font = display(w * 0.135)
    c.fillText('brewsome', w / 2, h * 0.86)
    c.textAlign = 'left'
  })
}

function postmark(c: C, x: number, y: number, r: number, date: Date) {
  c.save()
  c.translate(x, y)
  c.rotate(-0.22)
  c.globalAlpha = 0.72
  c.strokeStyle = c.fillStyle = INK
  c.lineWidth = r / 22
  for (const k of [1, 0.7]) {
    c.beginPath()
    c.arc(0, 0, r * k, 0, 7)
    c.stroke()
  }
  // Cancellation waves run over the stamp.
  for (let i = -1.5; i <= 1.5; i++) {
    c.beginPath()
    for (let t = 0; t <= 1; t += 0.05) c.lineTo(r * 1.08 + t * r * 1.9, i * r * 0.36 + Math.sin(t * 12) * r * 0.07)
    c.stroke()
  }
  c.textAlign = 'center'
  c.font = body(r * 0.33, 700)
  c.fillText(date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), 0, r * 0.04)
  c.font = body(r * 0.27, 700)
  c.fillText(String(date.getFullYear()), 0, r * 0.38)
  c.font = body(r * 0.2, 700)
  const word = 'BREWED BY HAND'
  for (let i = 0; i < word.length; i++) {
    const a = -Math.PI / 2 + (i - (word.length - 1) / 2) * 0.2
    c.save()
    c.rotate(a + Math.PI / 2)
    c.fillText(word[i], 0, -r * 0.78)
    c.restore()
  }
  c.restore()
}

/** The brew drawn as the scale saw it, with each pour's weight and time. */
function chart(c: C, e: Entry, x: number, y: number, w: number, h: number, fill: string, ink: string, px: number, art: CanvasImageSource | null = null) {
  const r = recipeOf(e)
  const line = profile(r, e.ratio)
  c.save()
  c.textAlign = 'left'
  if (r.drink) {
    // An espresso drink has no pours to plot, so show what is in the cup, to scale.
    const all = parts(r, e)
    const sum = all.reduce((n, l) => n + l.grams, 0)
    const top = y + Math.min(h * 0.2, px)
    const tall = y + h + px * 1.25 - top
    if (art && tall > px * 6) {
      // Room for the drink itself, with what is in it alongside.
      c.fillStyle = fill
      c.fillRect(x, top, w, tall)
      const ah = Math.min(tall * 1.02, w * 0.56)
      c.drawImage(art, x + w * 0.04, top + tall * 0.5 - ah * 0.56, ah * (380 / 446), ah)
      const lines = [...all].reverse().map((l) => `${Math.round(l.grams)} g ${l.name.toLowerCase()}`)
      if (r.drink.foam) lines.unshift(`${r.drink.foam} cm foam`)
      const left = x + w * 0.56
      const gap = Math.min(px * 1.9, (tall - px) / lines.length)
      c.fillStyle = ink === COLORS.coffee.ink ? INK : ink
      lines.forEach((l, i) => {
        fit(c, l, (p) => body(p, 700), Math.min(px * 1.25, gap * 0.8), w * 0.4)
        c.fillText(l, left, top + tall / 2 + (i - (lines.length - 1) / 2) * gap + px * 0.4)
      })
      c.restore()
      return
    }
    if (all.length === 1) {
      const text = `${grams(e.coffee)} g in, ${Math.round(e.amount)} g out`
      c.fillStyle = fill
      c.fillRect(x, top, w, tall)
      c.fillStyle = ink === COLORS.coffee.ink ? INK : ink
      c.textAlign = 'center'
      fit(c, text, display, px * 1.9, w - 40)
      c.fillText(text, x + w / 2, top + tall / 2 + px * 0.6)
      c.restore()
      return
    }
    let at = x
    for (const l of all) {
      const lw = (l.grams / sum) * w
      const lh = y + h + px * 1.25 - top
      c.fillStyle = l.color
      c.fillRect(at, top, lw, lh)
      c.strokeStyle = ink
      c.lineWidth = Math.max(3, px / 10)
      c.strokeRect(at, top, lw, lh)
      // A sliver is too thin for words; its row on the card still names it.
      if (lw > px * 4) {
        c.fillStyle = l.ink
        const size = fit(c, l.name, (p) => body(p, 700), px * 1.15, lw - px)
        c.fillText(l.name, at + px * 0.5, top + lh / 2 - px * 0.15)
        c.font = body(Math.min(size, px), 500)
        c.fillText(`${Math.round(l.grams)} g`, at + px * 0.5, top + lh / 2 + px * 1.05)
      }
      at += lw
    }
    c.restore()
    return
  }
  if (!line.length) {
    c.fillStyle = fill
    c.fillRect(x, y + h * 0.35, w, h * 0.65)
    c.fillStyle = ink
    fit(c, `${r.time}, no hurry`, display, px * 1.5, w - 40)
    c.fillText(`${r.time}, no hurry`, x + 20, y + h * 0.35 + (h * 0.65 + px) / 2)
    c.restore()
    return
  }
  const top = px * 1.5
  const at = ([t, v]: [number, number]) => [x + (t / r.total) * w, y + h - v * (h - top)] as const
  c.beginPath()
  line.forEach((p) => c.lineTo(...at(p)))
  c.lineTo(x + w, y + h)
  c.lineTo(x, y + h)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  c.beginPath()
  line.forEach((p) => c.lineTo(...at(p)))
  c.strokeStyle = ink
  c.lineWidth = Math.max(4, px / 9)
  c.lineJoin = c.lineCap = 'round'
  c.stroke()
  c.beginPath()
  c.moveTo(x, y + h)
  c.lineTo(x + w, y + h)
  c.stroke()
  c.fillStyle = ink
  c.font = body(px, 700)
  // Label each plateau where it starts; skip one that would run into its neighbour.
  let edge = -Infinity
  let floor = -Infinity
  for (let i = 1; i < line.length - 1; i++) {
    if (line[i][1] <= line[i - 1][1]) continue
    const [px0, py] = at(line[i])
    const text = `${Math.round(line[i][1] * e.amount)} g`
    const tw = c.measureText(text).width
    // Ends over the corner, clear of the next pour's slope.
    const tx = Math.min(Math.max(x, edge + 12, px0 - tw + px), x + w - tw)
    // Where the next pour's slope climbs past the foot of this label.
    const [from, to] = [line[i + 1], line[i + 2]]
    let slope = Infinity
    if (from && to && to[1] > from[1]) {
      const [[ax, ay], [bx, by]] = [at(from), at(to)]
      slope = ax + (bx - ax) * Math.min(1, (px * 0.4) / (ay - by))
    }
    if (tx < px0 + px * 2 && tx + tw < slope - 4) {
      c.fillText(text, tx, py - px * 0.4)
      edge = tx + tw
    }
    const start = clock(line[i - 1][0])
    const sw = c.measureText(start).width
    const sx = at(line[i - 1])[0]
    if (sx > floor + 14 && sx + sw < x + w - c.measureText(clock(r.total)).width - 14) {
      c.fillText(start, sx, y + h + px * 1.25)
      floor = sx + sw
    }
  }
  c.textAlign = 'right'
  c.fillText(clock(r.total), x + w, y + h + px * 1.25)
  c.restore()
}

/** Whose recipe it is. Your own may have started from someone else's. */
function credit(r: Recipe) {
  const from = r.own?.from ? recipe(r.own.from).by : undefined
  return r.by ? `Recipe by ${handleOf(r.by)}` : from ? `After a recipe by ${handleOf(from)}` : ''
}

const beansOf = (d: Design, e: Entry) => {
  const beans = d.beans.trim().replace(/\s+/g, ' ')
  if (!e.roast) return beans
  return beans ? `${beans}, ${roastName(e.roast).toLowerCase()}` : roastName(e.roast)
}

/** What went in the cup, scaled to the coffee used. */
const parts = (r: Recipe, e: Entry): Layer[] => layers(r.drink!, e.amount, e.coffee / (r.amount.start / r.ratio.start))

export function rows(e: Entry): [string, string][] {
  const r = recipeOf(e)
  const grind: [string, string] = ['Grind', e.clicks === null ? r.grind : e.setting ?? `${e.clicks} click${e.clicks === 1 ? '' : 's'}`]
  if (r.drink) {
    const all: [string, string][] = [['Coffee', `${grams(e.coffee)} g`], ...parts(r, e).map((l): [string, string] => [l.name, `${Math.round(l.grams)} g`]), grind]
    // The card has five lines.
    return all.length < 5 ? [...all, ['Shot', r.time]] : all
  }
  return [
    ...(r.dripper && r.dripper !== 'other' && (e.dripper || e.own) ? [['Brewer', dripper(r.dripper).name] as [string, string]] : []),
    ['Coffee', `${grams(e.coffee)} g`],
    ['Water', `${Math.round(e.amount)} g${r.topUp ? ` + ${Math.round(e.amount)}` : ''}`],
    grind,
    ['Heat', (e.heat ?? r.temp).replace('°', '\u200a°')],
    ['Time', r.time],
  ]
}

function sign(c: C, w: number, y: number, ink: string, plate?: string) {
  if (plate) {
    // Over a photo the line needs a plain ground to be read.
    c.fillStyle = plate
    c.beginPath()
    c.roundRect(w / 2 - 330, y - 54, 660, 80, 40)
    c.fill()
  }
  c.fillStyle = ink
  c.textAlign = 'center'
  c.font = body(36, 500)
  const lead = 'Brewed with '
  const a = c.measureText(lead).width
  c.font = body(40, 700)
  const b = c.measureText(SITE).width
  c.textAlign = 'left'
  c.fillText(SITE, (w - a - b) / 2 + a, y)
  c.font = body(36, 500)
  c.fillText(lead, (w - a - b) / 2, y)
}

/** Draws the card. Says so if part of the message had to be left off. */
export function draw(canvas: HTMLCanvasElement, d: Design, e: Entry, photos: Photo[], art: CanvasImageSource | null, back: Photo | null = null): { cut: boolean; spots: Spot[] } {
  const [W, H] = SIZE[d.format]
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  const c = canvas.getContext('2d')!
  const tone = COLORS[d.color]
  const r = recipeOf(e)
  const story = d.format === 'story'
  const date = new Date(e.date)
  const name = d.title.trim().replace(/\s+/g, ' ') || r.name
  let cut = false
  const words: Words = { title: name, facts: [beansOf(d, e), d.layout !== 'postcard' && rows(e)[0][0] === 'Brewer' ? `Made in the ${rows(e)[0][1]}` : '', credit(r)].filter(Boolean), message: d.message, from: d.from.trim() }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.textBaseline = 'alphabetic'
  c.textAlign = 'left'
  c.fillStyle = tone.bg
  c.fillRect(0, 0, W, H)
  if (back) picture(c, 0, 0, W, H, back, null, tone.bg)
  const plate = back ? tone.bg : undefined
  /** Words that sit straight on the card get a sheet of its colour behind them. */
  const sheet = (y: number, h: number) => {
    if (!back) return
    c.globalAlpha = 0.93
    c.fillStyle = tone.bg
    c.beginPath()
    c.roundRect(34, y, W - 68, h, 28)
    c.fill()
    c.globalAlpha = 1
  }
  let spots: Spot[] = []

  if (d.layout === 'postcard') {
    const ph = story ? 780 : 590
    const py = story ? 215 : 38
    tilted(c, 78, py, 924, ph, -2.2, () => {
      paper(c, 924, ph)
      // The note covers the bottom of the print, so several photos share the part that shows.
      const seen = photos.length > 1 ? (story ? 935 : 560) - py - 26 - 12 : ph - 52
      spots = collage(c, 26, 26, 924 - 52, seen, photos, d.grid, art, d.color === 'marigold' ? BUTTER : '#fff3d6', MILK).map((s) => ({ ...s, x: s.x + 78, y: s.y + py }))
    })
    const h = 690
    const y = story ? 935 : 560
    tilted(c, 60, y, 960, h, 1, () => {
      paper(c, 960, h)
      const mid = 500
      c.strokeStyle = 'rgba(53,33,26,.35)'
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(mid, 46)
      c.lineTo(mid, 474)
      c.stroke()

      c.fillStyle = INK
      const from = words.from
      const note = compose(c, { ...words, from: '' }, { width: mid - 82, height: (from ? 412 : 470) - 44, title: [44, 76], text: [25, 34] })
      note.paint(46, 44)
      cut = note.cut
      if (from) {
        // Handles stay in the plain font: the display one hides underscores.
        const px = fit(c, from, from.startsWith('@') ? (p) => body(p, 700) : (p) => (/^[\u0000-\u024f]+$/.test(from) ? display(p) : body(p * 0.86, 700)), from.startsWith('@') ? 38 : 44, mid - 86, 20)
        c.fillText(from, 46, 456 + px * 0.25)
      }

      stamp(c, 768, 36, 152, 2, tone.bg === '#5a3020' ? '#f6b92f' : tone.bg, art)
      postmark(c, 640, 118, 72, date)
      const list = rows(e)
      const [first, gap, small] = list.length > 5 ? [264, 42, 34] : [278, 49, 38]
      list.forEach(([k, v], i) => {
        const ly = first + i * gap
        c.strokeStyle = 'rgba(53,33,26,.35)'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(mid + 36, ly + (gap > 45 ? 12 : 9))
        c.lineTo(918, ly + (gap > 45 ? 12 : 9))
        c.stroke()
        c.fillStyle = INK
        c.font = body(gap > 45 ? 30 : 28, 500)
        c.fillText(k, mid + 36, ly)
        const value = k === 'Grind' && e.clicks !== null && e.grinder ? `${v}, ${shortName(e.grinder)}` : v
        c.textAlign = 'right'
        fit(c, value, figures(value), small, 280)
        c.fillText(value, 918, ly)
        c.textAlign = 'left'
      })
      chart(c, e, 46, 496, 868, 124, '#f6b92f', INK, 28)
    })
    sign(c, W, story ? 1706 : 1316, tone.ink, plate)
    return { cut, spots }
  }

  if (d.layout === 'photo') {
    // The photo is as tall as the words allow: little to say means more picture.
    const foot = story ? 1296 : 846
    const note = compose(c, words, { width: 940, beside: { width: 700, depth: 96 }, height: foot - 44 - (story ? 690 : 460), title: [48, story ? 112 : 96], text: [27, 36] })
    const y = Math.round(Math.min(story ? 1060 : 690, foot - 44 - note.height))
    cut = note.cut
    spots = collage(c, 0, 0, W, y + (back ? 0 : 4), photos, d.grid, art, d.color === 'marigold' ? BUTTER : '#fff3d6', tone.bg)
    if (!back) {
      c.fillStyle = tone.bg
      c.fillRect(0, y, W, H - y)
    }
    sheet(y + 14, (story ? 1764 : 1336) - y - 14)
    stamp(c, 806, y - 150, 200, 5, d.color === 'marigold' ? '#d3e5d8' : '#f6b92f', art)
    c.fillStyle = tone.ink
    note.paint(70, y + 44)
    big(c, e, 70, story ? 1455 : 1000, 940, tone.ink)
    chart(c, e, 70, story ? 1490 : 1036, 940, story ? 130 : 150, tone.pop, tone.ink, 30)
    sign(c, W, story ? 1722 : 1306, tone.ink)
    return { cut, spots }
  }

  if (d.layout === 'album') {
    // Prints scattered on a table, with the recipe on a note below.
    const card = story ? 580 : 500
    const foot = story ? 1640 : 1262
    const note = foot - card
    const [ax, ay, aw, ah] = story ? [50, 215, 980, note - 215 + 20] : [90, 26, 900, note - 26 + 16]
    const prints = SCATTER[Math.max(1, photos.length)]
    prints.forEach(([px, py, pw, ph, deg], i) => {
      const [w, h] = [pw * aw, ph * ah]
      const [x, y] = [ax + px * aw - w / 2, ay + py * ah - h / 2]
      tilted(c, x, y, w, h, deg, () => {
        paper(c, w, h)
        const m = 20
        picture(c, m, m, w - m * 2, h - m * 2 - 22, photos[i] ?? null, art, d.color === 'marigold' ? BUTTER : '#fff3d6')
        if (photos[i]) spots.push({ i, x: x + m, y: y + m, w: w - m * 2, h: h - m * 2 - 22 })
      })
    })
    tilted(c, 60, note, 960, card, 0.8, () => {
      paper(c, 960, card)
      stamp(c, 790, -46, 140, 6, tone.bg === '#5a3020' ? '#f6b92f' : tone.bg, art)
      c.fillStyle = INK
      const text = compose(c, words, { width: 868, beside: { width: 710, depth: 130 }, height: card - (story ? 320 : 284), title: [40, story ? 84 : 62], text: [25, 32] })
      text.paint(46, 34)
      cut = text.cut
      big(c, e, 46, card - (story ? 196 : 158), 868, INK, story ? 70 : 58)
      chart(c, e, 46, card - (story ? 178 : 146), 868, story ? 124 : 100, '#f6b92f', INK, story ? 27 : 24)
    })
    sign(c, W, story ? 1722 : 1318, tone.ink, plate)
    return { cut, spots }
  }

  // Print: no photo, the brew itself is the picture.
  const top = story ? 235 : 56
  sheet(top - 28, (story ? 1744 : 1330) - top + 28)
  c.fillStyle = tone.ink
  stamp(c, 838, top, 172, 4, d.color === 'marigold' ? '#d3e5d8' : '#f6b92f', art)
  const base = story ? 1370 : 960
  const note = compose(c, words, { width: 940, beside: { width: 730, depth: 226 }, height: base - top - (story ? 440 : 370), title: [56, story ? 168 : 138], text: [29, 38] })
  note.paint(70, top - 8)
  const ty = top - 8 + note.height
  chart(c, e, 70, ty + 40, 940, base - ty - 40, tone.pop, tone.ink, 40, art)
  big(c, e, 70, story ? 1590 : 1190, 940, tone.ink)
  sign(c, W, story ? 1706 : 1296, tone.ink)
  return { cut: note.cut, spots }
}

/** Three figures across: coffee, water, grind. */
function big(c: C, e: Entry, x: number, y: number, w: number, ink: string, size = 84) {
  const r = recipeOf(e)
  const all = rows(e)
  const row = (name: string) => all.find(([k]) => k === name)!
  const coffee = row('Coffee')
  const water = row(r.drink ? 'Espresso' : 'Water')
  const grind = row('Grind')
  const set: [string, string][] = [
    [coffee[1], 'coffee'],
    [water[1], r.drink ? 'espresso' : r.temp === 'Cold' ? 'cold water' : `water, ${(e.heat ?? r.temp).toLowerCase().replace('°c', '°C')}`],
    [grind[1], e.clicks !== null && e.grinder ? shortName(e.grinder) : 'grind'],
  ]
  c.fillStyle = ink
  const col = w / 3
  let px = size
  for (const [v] of set) px = Math.min(px, fit(c, v, figures(v), size, col - 28))
  set.forEach(([v, k], i) => {
    c.font = figures(v)(px)
    c.fillText(v, x + i * col, y - size * 0.55)
    fit(c, k, (p) => body(p, 700), Math.min(32, size * 0.42), col - 24)
    c.fillText(k, x + i * col, y)
  })
}

export function caption(d: Design, e: Entry) {
  const r = recipeOf(e)
  const link = `https://${SITE}/?${linkToEntry(e)}`
  const list = rows(e).map(([k, v]) => `${k}: ${v}${k === 'Grind' && e.clicks !== null && e.grinder ? ` (${e.grinder})` : ''}`)
  return [
    [d.title.trim() || r.name, beansOf(d, e)].filter(Boolean).join(', '),
    d.message.trim(),
    list.join('\n'),
    // Nobody can look your own recipe up, so the caption carries it.
    r.own ? r.steps.map((s) => `${clock(s.at)} ${s.title}${s.pour ? `, to ${Math.round(Number(s.pour.to) * e.amount)} g` : ''}`).join('\n') : '',
    r.by ? `Recipe by ${r.by} (${handleOf(r.by)})` : credit(r),
    `Brewed with https://${SITE}\nMake the same cup: ${link}`,
    `Shared with ${HANDLE}`,
    `#brewsome #${r.method.replace(/-/g, '')} #homebrew`,
  ].filter(Boolean).join('\n\n')
}
