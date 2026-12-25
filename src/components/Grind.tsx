import { Scene } from './Scene'
import { useRef, useState, type PointerEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeftRight, Minus, Plus } from 'lucide-react'
import { CountingNumber } from '@animate-ui/react/primitives/texts/counting-number'
import { GrinderSelect } from './GrinderSelect'
import { SectionHead } from './SectionHead'
import { NumberBox } from './NumberBox'
import { C40, findGrinder, reading, settle, spoken, steps, translate, turns, typedReading, unit, ZONES, type Grinder } from '../grinders'

const SCALE = 40 // C40 clicks shown on the bar
const COLORS = ['#b98a63', '#8a5636', '#c98a45', '#f6b92f', '#fff1c9']

/** The adjustment ring of the recipe's grinder. Turn it, type in it, or use the arrow keys. */
function Dial({ grinder: g, clicks, onChange }: { grinder: Grinder; clicks: number; onChange: (n: number) => void }) {
  const ring = useRef<HTMLDivElement>(null)
  const grip = useRef<{ angle: number; exact: number } | null>(null)
  const [turning, setTurning] = useState(false)
  const reduce = useReducedMotion()
  const max = limit(g)
  const min = g.dial ? g.min : 0
  // A dial with a fixed scale sweeps most of the way round, once.
  const degrees = 360 / (g.perTurn ?? (g.max ? (g.max - min) * 1.15 : 30))
  const set = (n: number) => onChange(Math.max(min, Math.min(max, Math.round(n))))
  const angle = (e: PointerEvent) => {
    const b = ring.current!.getBoundingClientRect()
    return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI
  }
  const drop = () => {
    grip.current = null
    setTurning(false)
  }
  return (
    <div className="mx-auto w-full max-w-60 lg:max-w-80">
      <div className="relative aspect-square">
        <div
          ref={ring}
          role="slider"
          tabIndex={0}
          aria-label="Setting on the recipe's grinder"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={clicks}
          aria-valuetext={spoken(clicks, g)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            grip.current = { angle: angle(e), exact: clicks }
            setTurning(true)
          }}
          onPointerMove={(e) => {
            const held = grip.current
            if (!held) return
            const now = angle(e)
            // Shortest way round, so crossing 180 degrees does not jump.
            const delta = ((now - held.angle + 540) % 360) - 180
            held.angle = now
            held.exact = Math.max(min, Math.min(max, held.exact + delta / degrees))
            set(held.exact)
          }}
          onPointerUp={drop}
          onPointerCancel={drop}
          onKeyDown={(e) => {
            const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]
            if (!by) return
            e.preventDefault()
            set(clicks + by)
          }}
          className={`absolute inset-0 touch-none rounded-full ${turning ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 300 300"
            className="size-full"
            initial={false}
            animate={{ rotate: (clicks - min) * degrees }}
            transition={reduce || turning ? { duration: 0 } : { type: 'spring', stiffness: 160, damping: 20 }}
          >
            <circle cx="150" cy="150" r="148" fill="#35211a" />
            {Array.from({ length: 60 }, (_, i) => (
              <line key={i} x1="150" y1="7" x2="150" y2={i % 5 ? 17 : 28} stroke="#ffe19a" strokeOpacity={i % 5 ? 0.45 : 1} strokeWidth="2.5" transform={`rotate(${i * 6} 150 150)`} />
            ))}
            <circle cx="150" cy="20" r="11" fill="#f6b92f" />
          </motion.svg>
        </div>
        <span aria-hidden="true" className="absolute -top-3 left-1/2 h-4 w-1.5 -translate-x-1/2 rounded-full bg-ink" />
        <div className="absolute inset-[15%] grid place-content-center rounded-full bg-milk text-center">
          <span className="font-display text-6xl leading-none lg:text-7xl">
            <NumberBox label="The recipe's setting" unit="" value={clicks} min={min} max={max} notation={{ show: (n) => reading(n, g), parse: (s) => typedReading(s, g) }} onChange={set} className="text-center" />
          </span>
          <span className="mt-2 font-semibold">{unit(clicks, g)}</span>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <button type="button" className="round" aria-label="One step finer" disabled={clicks <= min} onClick={() => set(clicks - 1)}><Minus size={18} /></button>
        <span className="text-[.95rem]">Turn or type</span>
        <button type="button" className="round" aria-label="One step coarser" disabled={clicks >= max} onClick={() => set(clicks + 1)}><Plus size={18} /></button>
      </div>
    </div>
  )
}

const limit = (g: Grinder | null) => (g ? (g.max ?? Math.round(steps(1100, g))) : 100)

export function Grind({ mine }: { mine: string }) {
  const [from, setFrom] = useState({ id: C40.id, custom: 0 })
  const [to, setTo] = useState({ id: mine === C40.id || mine === 'custom' ? 'jx-pro' : mine, custom: 0 })
  const [clicks, setClicks] = useState(22)
  const reduce = useReducedMotion()

  const a = findGrinder(from.id, from.custom)
  const b = findGrinder(to.id, to.custom)
  const found = a && b ? settle(translate(clicks, a, b), b) : null
  const result = found && found.at
  const position = a ? translate(clicks, a, C40) : null
  const zone = position === null ? null : ZONES.find((z) => position < z.to)!

  const changeFrom = (id: string, custom: number) => {
    const next = findGrinder(id, custom)
    // Same grind, new grinder: keep the setting where it was instead of keeping the number.
    if (a && next) setClicks(Math.min(limit(next), settle(translate(clicks, a, next), next).at))
    setFrom({ id, custom })
  }
  const swap = () => {
    setFrom(to)
    setTo(from)
    if (result !== null) setClicks(Math.min(limit(b), result))
  }

  return (
    <section id="grind" className="relative isolate overflow-hidden bg-river py-20 sm:py-32">
      <Scene kind="backwater" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHead title="Speak every grinder" tag="The Grind Translator!" sub="Recipe written for a grinder you don't own? Translate its setting to yours." />

        <div className="mt-10 grid items-end gap-x-3 gap-y-4 sm:mt-16 sm:grid-cols-[1fr_auto_1fr] sm:gap-x-6">
          <GrinderSelect label="The recipe uses" id={from.id} custom={from.custom} onChange={changeFrom} />
          <button type="button" onClick={swap} className="btn btn-line !min-h-12 order-last justify-self-start sm:order-none"><ArrowLeftRight size={18} /> Swap</button>
          <GrinderSelect label="I grind on" id={to.id} custom={to.custom} onChange={(id, custom) => setTo({ id, custom })} />
        </div>

        <div className="mt-8 grid items-center gap-6 sm:mt-12 sm:grid-cols-2 sm:gap-10">
          {a ? <Dial key={a.id} grinder={a} clicks={clicks} onChange={setClicks} /> : <p className="text-center text-xl font-semibold">Tell us the pour-over clicks first</p>}
          <div>
            <div className="text-center">
              <p className="font-display text-[clamp(6rem,17vw,14.5rem)] leading-[.9] tracking-[-.03em]">
                {result === null || !b ? '–' : b.dial ? <span className={reading(result, b).includes('+') ? 'plus' : ''}>{reading(result, b)}</span> : <CountingNumber number={result} transition={{ stiffness: 140, damping: 22 }} />}
              </p>
              <p className="mt-3 text-xl font-semibold">{result === null || !b ? 'Tell us your pour-over clicks first' : `${unit(result, b)} on ${b.id === 'custom' ? 'your grinder' : `the ${b.model}`}`}</p>
              <p className="mx-auto mt-1 min-h-7 max-w-[30ch] text-lg">
                {found && b && (found.short ? `That is as ${found.short} as it goes. The recipe wants it ${found.short === 'fine' ? 'finer' : 'coarser'}.` : turns(found.at, b))}
              </p>
              <span className="sr-only" aria-live="polite">{result !== null && b && `${spoken(result, b)} on ${b.name}. ${zone?.name}.`}</span>
            </div>
          </div>
        </div>

        <div className="mt-14">
          <p className="text-center font-display text-2xl sm:text-3xl">{zone?.name}</p>
          <div className="relative mt-5 flex h-5">
            {ZONES.slice(0, 5).map((z, i) => {
              const start = i ? ZONES[i - 1].to : 0
              return <span key={z.name} className="h-full first:rounded-l-full [&:nth-child(5)]:rounded-r-full" style={{ width: `${((z.to - start) / SCALE) * 100}%`, background: COLORS[i] }} />
            })}
            {position !== null && (
              <motion.span
                aria-hidden="true"
                className="absolute -top-2 -ml-1 h-9 w-2 rounded-full bg-ink ring-2 ring-river"
                initial={false}
                animate={{ left: `${Math.min(100, (position / SCALE) * 100)}%` }}
                transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 200, damping: 26 }}
              />
            )}
          </div>
          <div className="mt-3 flex justify-between text-sm font-medium"><span>Fine</span><span>Coarse</span></div>
        </div>

        <p className="mt-10 max-w-[68ch] leading-relaxed">
          A starting point, not a promise. We match grinders by grind size, using the charts at{' '}
          <a href="https://honestcoffeeguide.com" target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">Honest Coffee Guide</a>. Count hand grinders from zero, where the burrs just touch. Electric ones vary from unit to unit, so check yours against a brew you know.
        </p>
      </div>
    </section>
  )
}
