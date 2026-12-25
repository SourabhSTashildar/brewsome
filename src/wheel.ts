import { FAMILIES } from './flavours'
import { body, display } from './postcard/words'

export const WHEEL = { w: 1080, h: 1350, scale: 2 }
const INK = '#35211a'
const MILK = '#fffdf8'

/** Draws the tasting wheel, ready to save as a picture. */
export function drawWheel(canvas: HTMLCanvasElement) {
  const { w, h, scale } = WHEEL
  canvas.width = w * scale
  canvas.height = h * scale
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.scale(scale, scale)
  c.fillStyle = MILK
  c.fillRect(0, 0, w, h)
  c.fillStyle = INK
  c.textAlign = 'center'
  c.font = display(88)
  c.fillText('What can you taste?', w / 2, 122)
  c.font = body(31, 500)
  c.fillText('Slurp, then start in the middle and work outwards.', w / 2, 178)

  const [cx, cy] = [w / 2, 736]
  const [r0, r1, r2] = [128, 292, 508]
  const wedge = (a: number, b: number, from: number, to: number, fill: string) => {
    c.beginPath()
    c.arc(cx, cy, to, a, b)
    c.arc(cx, cy, from, b, a, true)
    c.closePath()
    c.fillStyle = fill
    c.fill()
    c.strokeStyle = MILK
    c.lineWidth = 3
    c.stroke()
  }
  /** Along the spoke, and never upside down. */
  const spoke = (text: string, angle: number, r: number, font: string, fill: string, align: 'center' | 'outer') => {
    const left = Math.cos(angle) < -1e-6
    c.save()
    c.translate(cx, cy)
    c.rotate(left ? angle + Math.PI : angle)
    c.font = font
    c.fillStyle = fill
    c.textAlign = align === 'center' ? 'center' : left ? 'right' : 'left'
    c.textBaseline = 'middle'
    c.fillText(text, left ? -r : r, 1)
    c.restore()
  }

  const step = (Math.PI * 2) / FAMILIES.length
  FAMILIES.forEach((f, i) => {
    const a = -Math.PI / 2 + i * step
    const ink = f.light ? MILK : INK
    wedge(a, a + step, r0, r1, f.color)
    spoke(f.name, a + step / 2, (r0 + r1) / 2 + 4, body(f.name.length > 8 ? 26 : 31, 700), ink, 'center')
    const one = step / f.notes.length
    f.notes.forEach((n, j) => {
      const b = a + j * one
      c.save()
      wedge(b, b + one, r1, r2, f.color)
      // Every other note a shade lighter, so neighbours stay apart.
      c.globalAlpha = f.light ? 0.1 : 0.32
      if (j % 2) wedge(b, b + one, r1, r2, MILK)
      c.restore()
      spoke(n, b + one / 2, r1 + 16, body(26, 600), ink, 'outer')
    })
  })
  c.fillStyle = '#f6b92f'
  c.beginPath()
  c.arc(cx, cy, r0 - 5, 0, 7)
  c.fill()
  c.fillStyle = INK
  c.textAlign = 'center'
  c.font = display(47)
  c.fillText('Start', cx, cy - 4)
  c.fillText('here', cx, cy + 42)
  // The watermark.
  c.globalAlpha = 0.7
  c.font = body(23, 600)
  c.fillText('@brewsome.coffee', cx, h - 38)
  c.globalAlpha = 1
}
