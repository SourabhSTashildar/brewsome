import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { Point } from '../taste'

const QUICK: [string, Point, string][] = [
  ['Too strong', { x: 0, y: 0.6 }, 'left-1/2 top-3 -translate-x-1/2'],
  ['Sour', { x: -0.6, y: 0 }, 'left-3 top-1/2 -translate-y-1/2'],
  ['Just right', { x: 0, y: 0 }, 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'],
  ['Bitter', { x: 0.6, y: 0 }, 'right-3 top-1/2 -translate-y-1/2'],
  ['Thin', { x: 0, y: -0.6 }, 'bottom-3 left-1/2 -translate-x-1/2'],
]
const clamp = (n: number) => Math.max(-1, Math.min(1, n))

export function TastePad({ point, onChange }: { point: Point | null; onChange: (p: Point) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const place = (e: PointerEvent) => {
    const b = ref.current!.getBoundingClientRect()
    onChange({ x: clamp(((e.clientX - b.left) / b.width) * 2 - 1), y: clamp(1 - ((e.clientY - b.top) / b.height) * 2) })
  }
  const nudge = (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]
    if (!by) return
    e.preventDefault()
    const p = point ?? { x: 0, y: 0 }
    onChange({ x: clamp(p.x + by[0]), y: clamp(p.y + by[1]) })
  }
  return (
    <div
      ref={ref}
      tabIndex={0}
      role="group"
      aria-label="Taste map. Left is sour, right is bitter, up is strong, down is thin. Use the arrow keys, or the buttons inside."
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        place(e)
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && place(e)}
      onKeyDown={nudge}
      className="relative aspect-square w-full cursor-crosshair touch-none select-none rounded-3xl bg-milk font-semibold"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden="true">
        <circle cx="50" cy="50" r="14" fill="#ffe19a" />
        <path d="M50 17v19M50 64v19M21 50h15M64 50h14" stroke="#35211a" strokeOpacity=".22" strokeWidth=".5" strokeDasharray="1.5 1.5" />
      </svg>
      {QUICK.map(([label, at, place]) => (
        <button
          key={label}
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onChange(at)}
          className={`absolute ${place} min-h-11 cursor-pointer rounded-xl px-3 transition-colors hover:bg-butter`}
        >
          {label}
        </button>
      ))}
      {point && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute -ml-5 -mt-5 size-10 rounded-full border-4 border-milk bg-coffee shadow-lg shadow-ink/30"
          initial={{ left: `${(point.x + 1) * 50}%`, top: `${(1 - point.y) * 50}%`, scale: 0 }}
          animate={{ left: `${(point.x + 1) * 50}%`, top: `${(1 - point.y) * 50}%`, scale: 1 }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 34 }}
        />
      )}
    </div>
  )
}
