// Fits whatever people type onto a card: any length, any script, emoji included.
type C = CanvasRenderingContext2D
export const display = (px: number) => `400 ${px}px Gloock, Georgia, serif`
export const body = (px: number, weight = 500) => `${weight} ${px}px "Hanken Grotesk", system-ui, sans-serif`

// The display font only covers Latin. Other scripts look better in a bold sans than in a thin fallback.
const OTHER_SCRIPT = /[\u0370-\u1fff\u2e80-\ud7ff\uf900-\ufdff\ufe70-\uffdc]/
const EMOJI = /\p{Extended_Pictographic}/u
const RTL = /^[^A-Za-z\u0900-\ud7ff]*[\u0590-\u08ff]/
const heading = (text: string) => (OTHER_SCRIPT.test(text) ? (px: number) => body(px * 0.84, 700) : display)
/** Tall scripts and emoji need more air between lines. */
const leading = (text: string, tight: number) => (OTHER_SCRIPT.test(text) ? Math.max(tight, 1.32) : EMOJI.test(text) ? Math.max(tight, 1.2) : tight)

/** What a reader sees as single characters, so an emoji family is never cut in half. */
const letters = (s: string) => ('Segmenter' in Intl ? [...new Intl.Segmenter().segment(s)].map((x) => x.segment) : Array.from(s))

/** Sets the largest size at which the text fits on one line. */
export function fit(c: C, text: string, font: (px: number) => string, px: number, width: number, min = 24) {
  c.font = font(px)
  while (px > min && c.measureText(text).width > width) c.font = font((px -= 2))
  return px
}

/** Wraps text. `widthAt` lets early lines be narrower, to run beside the stamp. */
function wrap(c: C, text: string, widthAt: (line: number) => number) {
  const out: string[] = []
  const width = () => widthAt(out.length)
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (c.measureText(next).width <= width()) {
        line = next
        continue
      }
      if (line) out.push(line)
      line = ''
      // A word longer than a line (a link, or a script without spaces) is broken rather than run off the card.
      for (const l of letters(word)) {
        if (line && c.measureText(line + l).width > width()) {
          out.push(line)
          line = ''
        }
        line += l
      }
    }
    if (line) out.push(line)
  }
  return out
}

function shorten(c: C, text: string, width: number) {
  const l = letters(text)
  while (l.length && c.measureText(`${l.join('')}…`).width > width) l.pop()
  return `${l.join('').replace(/[\s.,]+$/, '')}…`
}

export type Words = { title: string; /** Beans, then whose recipe. */ facts: string[]; message: string; from: string }
type Box = {
  width: number
  /** Width and depth of the part that sits beside the stamp. */
  beside?: { width: number; depth: number }
  height: number
  title: [min: number, max: number]
  text: [min: number, max: number]
}
export type Block = { height: number; /** Some of the message did not fit. */ cut: boolean; paint: (x: number, y: number) => void }

const tidy = (s: string) => s.replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim()

/** Lays out the words, shrinking step by step until they fit the box. */
export function compose(c: C, w: Words, box: Box): Block {
  const message = tidy(w.message)
  const STEPS = 14

  const attempt = (step: number, note: string, force: boolean) => {
    const k = step / STEPS
    const size = ([min, max]: [number, number]) => max + (min - max) * k
    const rows: { text: string; font: string; y: number }[] = []
    let y = 0
    let ok = true
    const widthAt = (top: number) => (box.beside && top < box.beside.depth ? box.beside.width : box.width)

    const tp = size(box.title)
    const face = heading(w.title)
    const tl = tp * leading(w.title, 1.02)
    c.font = face(tp)
    let title = wrap(c, w.title, (i) => widthAt(i * tl))
    const most = step === STEPS ? 3 : 2
    if (title.length > most || w.title.split(/\s+/).some((x) => !OTHER_SCRIPT.test(x) && c.measureText(x).width > widthAt(0))) ok = step === STEPS && title.length <= most
    if (force && title.length > most) title = [...title.slice(0, most - 1), shorten(c, title[most - 1], widthAt((most - 1) * tl))]
    title.forEach((text, i) => rows.push({ text, font: c.font, y: tp * (tl > tp * 1.1 ? 0.92 : 0.8) + i * tl }))
    y = title.length * tl + tp * 0.08

    const mp = size(box.text)
    const fp = Math.min(mp, box.text[1] * 0.94)
    const add = (text: string, px: number, weight: number, max = Infinity) => {
      c.font = body(px, weight)
      const lh = px * leading(text, 1.26)
      const from = y
      let set = wrap(c, text, (i) => widthAt(from + i * lh))
      if (set.length > max) set = [...set.slice(0, max - 1), shorten(c, set[max - 1], widthAt(from + (max - 1) * lh))]
      set.forEach((l, i) => rows.push({ text: l, font: c.font, y: from + (i + 0.8) * lh }))
      y += set.length * lh
    }
    // One line when they fit together, otherwise one each.
    c.font = body(fp, 700)
    const together = w.facts.join('. ')
    const facts = c.measureText(together).width <= widthAt(y) ? [together] : w.facts
    facts.filter(Boolean).forEach((f) => add(f, fp, 700, 3))

    const sign = w.from ? mp * 1.5 : 0
    if (note) {
      y += mp * 0.3
      if (force) add(note, mp, 500, Math.max(1, Math.floor((box.height - sign - y) / (mp * leading(note, 1.26)))))
      else add(note, mp, 500)
    }
    if (w.from) {
      y += mp * 0.24
      const px = fit(c, w.from, (p) => body(p, 700), Math.round(mp * 1.08), box.width, 20)
      rows.push({ text: w.from, font: c.font, y: y + px })
      y += px * 1.25
    }
    return { rows, height: y, ok: ok && y <= box.height }
  }

  let got = attempt(0, message, false)
  for (let i = 1; !got.ok && i <= STEPS; i++) got = attempt(i, message, false)
  let cut = false
  if (!got.ok && message.includes('\n')) {
    // Short lines waste the width: run them together before cutting anything.
    const flat = message.replaceAll('\n', ' / ')
    for (let i = 0; !got.ok && i <= STEPS; i++) got = attempt(i, flat, false)
  }
  if (!got.ok) {
    got = attempt(STEPS, message.replaceAll('\n', ' / '), true)
    cut = got.rows.some((r) => r.text.endsWith('…'))
  }
  return {
    height: got.height,
    cut,
    paint: (x, y) => {
      for (const r of got.rows) {
        c.font = r.font
        c.direction = RTL.test(r.text) ? 'rtl' : 'ltr'
        c.textAlign = 'left'
        c.fillText(r.text, x, y + r.y)
      }
      c.direction = 'ltr'
    },
  }
}
