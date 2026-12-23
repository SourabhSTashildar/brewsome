import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Image, Trash2 } from 'lucide-react'
import { Parallax } from './Parallax'
import { SectionHead } from './SectionHead'
import { asset, FEED } from '../data'
import { grams, recipe, spoken } from '../recipes'
import { judge, type Point } from '../taste'
import type { Bench, Entry } from '../useSetup'

const QUICK: [string, Point, string][] = [
  ['Too strong', { x: 0, y: 0.6 }, 'left-1/2 top-3 -translate-x-1/2'],
  ['Sour', { x: -0.6, y: 0 }, 'left-3 top-1/2 -translate-y-1/2'],
  ['Just right', { x: 0, y: 0 }, 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'],
  ['Bitter', { x: 0.6, y: 0 }, 'right-3 top-1/2 -translate-y-1/2'],
  ['Thin', { x: 0, y: -0.6 }, 'bottom-3 left-1/2 -translate-x-1/2'],
]
const clamp = (n: number) => Math.max(-1, Math.min(1, n))
const DJANGO = FEED.find((p) => p.img === 'img-08.jpg')

type Props = { bench: Bench; onPostcard: (e: Entry) => void }

function Pad({ point, onChange }: { point: Point | null; onChange: (p: Point) => void }) {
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

function Diary({ bench, onPostcard }: Props) {
  const { diary, removeEntry } = bench
  const [all, setAll] = useState(false)
  if (!diary.length) return null
  return (
    <div className="mt-20">
      <h3 className="text-4xl sm:text-5xl">Your brew diary</h3>
      <p className="mt-3 text-ink/80">Kept in this browser only. Nobody else can see it, and clearing your browser data clears it too.</p>
      <ul className="mt-6">
        {(all ? diary : diary.slice(0, 5)).map((e) => (
          <li key={e.id} className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-ink/20 py-4 sm:grid-cols-[7rem_1.2fr_1.6fr_1fr_auto]">
            <span className="hidden text-sm font-medium sm:block">{new Date(e.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            <span className="min-w-0">
              <span className="block font-display text-xl">{recipe(e.method).name}</span>
              {e.bean && <span className="block truncate text-sm">{e.bean}</span>}
            </span>
            <span className="col-start-1 text-sm sm:col-start-auto sm:text-base">
              {grams(e.coffee)} g to {Math.round(e.amount)} g{e.clicks !== null && `, ${e.setting ?? `${e.clicks} clicks`} on ${e.grinder}`}
            </span>
            <span className="col-start-1 font-semibold sm:col-start-auto">{e.verdict}</span>
            <span className="col-start-2 row-span-3 row-start-1 flex gap-2 self-center sm:col-start-auto sm:row-span-1 sm:row-start-auto">
              <button type="button" className="round" aria-label={`Make a postcard of ${recipe(e.method).name}`} onClick={() => onPostcard(e)}><Image size={17} /></button>
              <button type="button" className="round" aria-label={`Delete ${recipe(e.method).name} entry`} onClick={() => removeEntry(e.id)}><Trash2 size={17} /></button>
            </span>
          </li>
        ))}
      </ul>
      {diary.length > 5 && <button type="button" className="mt-2 cursor-pointer font-semibold underline underline-offset-4" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${diary.length}`}</button>}
    </div>
  )
}

export function Taste({ bench, onPostcard }: Props) {
  const { recipe: r, tweak, grinder, current, addEntry, setTweak } = bench
  const [point, setPoint] = useState<Point | null>(null)
  const [bean, setBean] = useState('')
  const [saved, setSaved] = useState('')
  const [last, setLast] = useState<Entry | null>(null)
  const advice = point && judge(point, r, tweak, grinder)
  const changes = !!advice && Object.keys(advice.next).length > 0

  const choose = (p: Point) => {
    setPoint(p)
    setSaved('')
  }
  const save = () => {
    if (!advice) return
    const entry: Entry = {
      ...current(), bean: bean.trim(), verdict: advice.verdict,
    }
    addEntry(entry)
    setLast(entry)
    if (changes) setTweak(advice.next)
    setSaved(changes ? `Saved. Your next ${spoken(r)} is already adjusted.` : 'Saved. Brew it exactly like that again.')
    setPoint(null)
  }

  return (
    <section id="taste" className="overflow-hidden bg-sand py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr_17rem] lg:gap-12">
          <div className="lg:col-span-2">
            <SectionHead title="So, how was it?" sub={`Put the dot where your ${spoken(r)} landed. We will tell you what to change, and update your recipe to match.`} />
          </div>

          {DJANGO && (
            <Parallax speed={0.12} className="order-last mx-auto mt-12 w-60 lg:mt-0 lg:order-none lg:row-span-2 lg:w-auto">
              <a href={DJANGO.url} target="_blank" rel="noopener" className="block rotate-3 rounded-2xl bg-milk p-2.5 shadow-xl shadow-ink/20 transition-transform hover:rotate-0">
                <img src={asset(DJANGO.img)} width="360" height="640" loading="lazy" alt="Django, a curly brown dog, standing on a Goan beach and inspecting a coffee dripper" className="rounded-lg" />
                <span className="block px-1 pb-1 pt-3 text-center font-semibold">Django the Judge, on duty</span>
              </a>
            </Parallax>
          )}

          <div>
            <Pad point={point} onChange={choose} />
            <p className="mt-3 text-center text-[.95rem]">Tap a word, or drag anywhere in between.</p>
          </div>

          <div className="flex flex-col lg:min-h-80 justify-center" aria-live="polite">
            {advice ? (
              <>
                <h3 className="text-4xl sm:text-5xl">{advice.verdict}</h3>
                <ul className="mt-4 space-y-2 text-lg leading-relaxed">
                  {advice.lines.map((l) => <li key={l}>{l}</li>)}
                </ul>
                <label className="mt-6 block font-semibold">
                  Which beans? (optional)
                  <input className="field mt-2 font-medium" value={bean} maxLength={60} onChange={(e) => setBean(e.target.value)} />
                </label>
                <button type="button" className="btn btn-ink mt-4 self-start" onClick={save}>{changes ? 'Save and adjust my recipe' : 'Save to my diary'}</button>
              </>
            ) : saved ? (
              <>
                <h3 className="text-4xl sm:text-5xl">Noted.</h3>
                <p className="mt-4 text-lg">{saved}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {last && <button type="button" className="btn btn-ink" onClick={() => onPostcard(last)}><Image size={18} /> Make a postcard</button>}
                  <a href="#brew" className="btn btn-line">Back to the recipe</a>
                </div>
              </>
            ) : (
              <p className="max-w-[34ch] font-display text-2xl leading-snug sm:text-3xl">Sour means under-brewed. Bitter means over-brewed. Thin or heavy comes down to how much coffee you used.</p>
            )}
          </div>
        </div>
        <Diary bench={bench} onPostcard={onPostcard} />
      </div>
    </section>
  )
}
