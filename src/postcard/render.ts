import { shortName } from '../grinders'
import { clock, grams, one, profile, recipe } from '../recipes'
import type { Entry } from '../useSetup'

// Draws the postcard on a canvas, entirely on the visitor's device.
export type Format = 'story' | 'post'
export type Layout = 'postcard' | 'photo' | 'print'
export type Color = keyof typeof COLORS
export type Design = { format: Format; layout: Layout; color: Color; title: string; message: string; beans: string; from: string }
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

type C = CanvasRenderingContext2D
const display = (px: number) => `400 ${px}px Gloock, Georgia, serif`
const body = (px: number, weight = 500) => `${weight} ${px}px "Hanken Grotesk", system-ui, sans-serif`

export const loadFonts = () => Promise.all([document.fonts.load(display(80)), document.fonts.load(body(40, 500)), document.fonts.load(body(40, 700))])

/** Largest size at which the text fits on one line. */
/** The display font's plus is a hairline: "1+3" would read as 13. */
const figures = (text: string) => (text.includes('+') ? (px: number) => body(px * 0.88, 700) : display)

function fit(c: C, text: string, font: (px: number) => string, px: number, width: number, min = 24) {
  c.font = font(px)
  while (px > min && c.measureText(text).width > width) c.font = font((px -= 2))
  return px
}

function lines(c: C, text: string, width: number, max: number) {
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (let word of para.split(/\s+/)) {
      // A word longer than the line is broken rather than allowed off the card.
      while (c.measureText(word).width > width) {
        let n = word.length - 1
        while (n > 1 && c.measureText(word.slice(0, n)).width > width) n--
        if (line) out.push(line)
        out.push(word.slice(0, n))
        line = ''
        word = word.slice(n)
      }
      const next = line ? `${line} ${word}` : word
      if (c.measureText(next).width > width) {
        out.push(line)
        line = word
      } else line = next
    }
    out.push(line)
  }
  if (out.length <= max) return out
  let last = out[max - 1]
  while (last && c.measureText(`${last}…`).width > width) last = last.slice(0, -1)
  return [...out.slice(0, max - 1), `${last.replace(/[\s.,]+$/, '')}…`]
}

/** Biggest title that wraps into the box. Returns the y below it. */
function title(c: C, text: string, x: number, y: number, width: number, px: number, max: number) {
  let set: string[] = []
  for (; ; px -= 4) {
    c.font = display(px)
    set = lines(c, text, width, 99)
    if (px <= 40 || (set.length <= max && text.split(/\s+/).every((w) => c.measureText(w).width <= width))) break
  }
  set = lines(c, text, width, max)
  set.forEach((l, i) => c.fillText(l, x, y + px * 0.8 + i * px * 1.02))
  return y + px * 0.8 + (set.length - 1) * px * 1.02 + px * 0.28
}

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
function chart(c: C, e: Entry, x: number, y: number, w: number, h: number, fill: string, ink: string, px: number) {
  const r = recipe(e.method)
  const line = profile(r, e.ratio)
  c.save()
  c.textAlign = 'left'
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
  for (let i = 1; i < line.length - (r.method === 'espresso' ? 0 : 1); i++) {
    if (line[i][1] <= line[i - 1][1]) continue
    const [px0, py] = at(line[i])
    const text = `${Math.round(line[i][1] * e.amount)} g`
    const tw = c.measureText(text).width
    // Ends over the corner, clear of the next pour's slope.
    const tx = Math.min(Math.max(x, edge + 12, px0 - tw + px), x + w - tw)
    if (tx < px0 + px * 2) {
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

export function rows(e: Entry): [string, string][] {
  const r = recipe(e.method)
  const espresso = r.method === 'espresso'
  return [
    ['Coffee', `${grams(e.coffee)} g`],
    [espresso ? 'In the cup' : 'Water', `${Math.round(e.amount)} g${r.topUp ? ` + ${Math.round(e.amount)}` : ''}`],
    ['Grind', e.clicks === null ? r.grind : e.setting ?? `${e.clicks} click${e.clicks === 1 ? '' : 's'}`],
    ['Heat', r.temp.replace('°', '\u200a°')],
    ['Time', r.time],
  ]
}

function sign(c: C, w: number, y: number, ink: string) {
  c.fillStyle = ink
  c.textAlign = 'center'
  c.font = body(36, 500)
  const lead = 'Brewed with '
  const a = c.measureText(lead).width
  c.font = body(40, 700)
  const b = c.measureText(HANDLE).width
  c.textAlign = 'left'
  c.fillText(HANDLE, (w - a - b) / 2 + a, y)
  c.font = body(36, 500)
  c.fillText(lead, (w - a - b) / 2, y)
}

export function draw(canvas: HTMLCanvasElement, d: Design, e: Entry, photo: Photo | null, art: CanvasImageSource | null) {
  const [W, H] = SIZE[d.format]
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  const c = canvas.getContext('2d')!
  const tone = COLORS[d.color]
  const r = recipe(e.method)
  const story = d.format === 'story'
  const date = new Date(e.date)
  const name = d.title.trim() || r.name
  const by = r.by ? `Recipe by ${r.by}` : ''
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.textBaseline = 'alphabetic'
  c.textAlign = 'left'
  c.fillStyle = tone.bg
  c.fillRect(0, 0, W, H)

  if (d.layout === 'postcard') {
    const ph = story ? 780 : 590
    const py = story ? 215 : 38
    tilted(c, 78, py, 924, ph, -2.2, () => {
      paper(c, 924, ph)
      picture(c, 26, 26, 924 - 52, ph - 52, photo, art, d.color === 'marigold' ? BUTTER : '#fff3d6')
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
      let ty = title(c, name, 46, 44, mid - 86, 76, 2)
      const facts = [d.beans.trim(), by].filter(Boolean)
      for (const f of facts) {
        fit(c, f, (p) => body(p, 700), 31, mid - 86)
        c.fillText(f, 46, (ty += 38))
      }
      ty += 22
      const from = d.from.trim()
      const bottom = from ? 420 : 474
      c.font = body(34, 500)
      const room = Math.max(1, Math.floor((bottom - ty) / 44))
      if (d.message.trim()) lines(c, d.message.trim(), mid - 86, room).forEach((l, i) => c.fillText(l, 46, ty + 34 + i * 44))
      if (from) {
        fit(c, from, display, 44, mid - 86)
        c.fillText(from, 46, 468)
      }

      stamp(c, 768, 36, 152, 2, tone.bg === '#5a3020' ? '#f6b92f' : tone.bg, art)
      postmark(c, 640, 118, 72, date)
      rows(e).forEach(([k, v], i) => {
        const ly = 278 + i * 49
        c.strokeStyle = 'rgba(53,33,26,.35)'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(mid + 36, ly + 12)
        c.lineTo(918, ly + 12)
        c.stroke()
        c.fillStyle = INK
        c.font = body(30, 500)
        c.fillText(k, mid + 36, ly)
        const value = k === 'Grind' && e.clicks !== null && e.grinder ? `${v}, ${shortName(e.grinder)}` : v
        c.textAlign = 'right'
        fit(c, value, figures(value), 38, 280)
        c.fillText(value, 918, ly)
        c.textAlign = 'left'
      })
      chart(c, e, 46, 496, 868, 124, '#f6b92f', INK, 28)
    })
    sign(c, W, story ? 1706 : 1316, tone.ink)
    return
  }

  if (d.layout === 'photo') {
    const y = story ? 900 : 598
    picture(c, 0, 0, W, y + 4, photo, art, d.color === 'marigold' ? BUTTER : '#fff3d6')
    c.fillStyle = tone.bg
    c.fillRect(0, y, W, H - y)
    stamp(c, 806, y - 130, 200, 5, d.color === 'marigold' ? '#d3e5d8' : '#f6b92f', art)
    c.fillStyle = tone.ink
    let ty = title(c, name, 70, y + 48, 690, story ? 112 : 96, story ? 2 : 1)
    ty = credits(c, d, by, 70, ty, 690, 34)
    const text = d.message.trim()
    if (text) {
      c.font = body(35, 500)
      const room = Math.max(1, Math.floor(((story ? 1345 : 886) - ty) / 46))
      lines(c, text, 940, Math.min(room, 4)).forEach((l) => c.fillText(l, 70, (ty += 46)))
    }
    big(c, e, 70, story ? 1455 : 1000, 940, tone.ink)
    chart(c, e, 70, story ? 1490 : 1036, 940, story ? 130 : 150, tone.pop, tone.ink, 30)
    sign(c, W, story ? 1722 : 1306, tone.ink)
    return
  }

  // Print: no photo, the brew itself is the picture.
  c.fillStyle = tone.ink
  const top = story ? 235 : 56
  stamp(c, 838, top, 172, 4, d.color === 'marigold' ? '#d3e5d8' : '#f6b92f', art)
  let ty = title(c, name, 70, top - 8, 730, story ? 168 : 138, 2)
  ty = credits(c, d, by, 70, ty, 730, 36)
  const text = d.message.trim()
  if (text) {
    c.font = body(38, 500)
    // Narrower while it runs beside the stamp.
    lines(c, text, ty > top + 190 ? 940 : 730, story ? 4 : 2).forEach((l) => c.fillText(l, 70, (ty += 50)))
  }
  const base = story ? 1370 : 960
  chart(c, e, 70, ty + 40, 940, base - ty - 40, tone.pop, tone.ink, 40)
  big(c, e, 70, story ? 1590 : 1190, 940, tone.ink)
  sign(c, W, story ? 1706 : 1296, tone.ink)
}

/** Beans, whose recipe, who from: wraps rather than running off the card. */
function credits(c: C, d: Design, by: string, x: number, y: number, width: number, px: number) {
  const text = [d.beans.trim(), by, d.from.trim()].filter(Boolean).join('. ')
  if (!text) return y
  c.font = body(px, 700)
  lines(c, text, width, 2).forEach((l) => c.fillText(l, x, (y += px * 1.2)))
  return y
}

/** Three figures across: coffee, water, grind. */
function big(c: C, e: Entry, x: number, y: number, w: number, ink: string) {
  const r = recipe(e.method)
  const [coffee, water, grind] = rows(e)
  const set: [string, string][] = [
    [coffee[1], 'coffee'],
    [water[1], r.method === 'espresso' ? 'in the cup' : r.temp === 'Cold' ? 'cold water' : `water, ${r.temp.toLowerCase().replace('°c', '°C')}`],
    [grind[1], e.clicks !== null && e.grinder ? shortName(e.grinder) : 'grind'],
  ]
  c.fillStyle = ink
  const col = w / 3
  let px = 84
  for (const [v] of set) px = Math.min(px, fit(c, v, figures(v), 84, col - 28))
  set.forEach(([v, k], i) => {
    c.font = figures(v)(px)
    c.fillText(v, x + i * col, y - 46)
    fit(c, k, (p) => body(p, 700), 32, col - 24)
    c.fillText(k, x + i * col, y)
  })
}

export function caption(d: Design, e: Entry) {
  const r = recipe(e.method)
  const link = `https://brewsome.web.app/?${new URLSearchParams({ brew: r.id, amount: String(one(e.amount)), ratio: String(Math.round(e.ratio * 100) / 100) })}`
  const list = rows(e).map(([k, v]) => `${k}: ${v}${k === 'Grind' && e.clicks !== null && e.grinder ? ` (${e.grinder})` : ''}`)
  return [
    [d.title.trim() || r.name, d.beans.trim()].filter(Boolean).join(', '),
    d.message.trim(),
    list.join('\n'),
    r.by ? `Recipe by ${r.by}` : '',
    `Brewed with ${HANDLE}\nBrew the same cup: ${link}`,
    `#brewsome #${r.method.replace(/-/g, '')} #homebrew`,
  ].filter(Boolean).join('\n\n')
}
