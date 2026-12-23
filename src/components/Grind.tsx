import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { CountingNumber } from '@animate-ui/react/primitives/texts/counting-number'
import { Effect } from '@animate-ui/react/primitives/effects/effect'
import { SectionHead } from './SectionHead'
import { GRINDERS, type Grinder } from '../grinders'

const CUSTOM = 'custom'
type Custom = { microns: string; perTurn: string }
type Side = { id: string; custom: Custom }

function resolve({ id, custom }: Side): Grinder | null {
  const preset = GRINDERS.find((g) => g.id === id)
  if (preset) return preset
  const microns = Number(custom.microns)
  if (!(microns > 0)) return null
  return { id: CUSTOM, name: 'your grinder', microns, perTurn: Number(custom.perTurn) > 0 ? Number(custom.perTurn) : undefined, source: 'custom' }
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const field = 'w-full rounded-xl border border-ink/20 bg-cream px-4 py-3 text-ink outline-none transition-colors focus:border-brass'

function GrinderPicker({ label, side, onChange }: { label: string; side: Side; onChange: (s: Side) => void }) {
  return (
    <div>
      <label className="block">
        <span className="eyebrow !text-[.62rem]">{label}</span>
        <select value={side.id} onChange={(e) => onChange({ ...side, id: e.target.value })} className={`${field} mt-2 cursor-pointer font-display text-xl`}>
          {GRINDERS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
          <option value={CUSTOM}>Another grinder…</option>
        </select>
      </label>
      {side.id === CUSTOM && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {(
            [
              ['microns', 'Microns per click'],
              ['perTurn', 'Clicks per turn (optional)'],
            ] as const
          ).map(([key, text]) => (
            <label key={key} className="block text-xs text-ink/60">
              {text}
              <input
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                value={side.custom[key]}
                onChange={(e) => onChange({ ...side, custom: { ...side.custom, [key]: e.target.value } })}
                className={`${field} mt-1`}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

function Dial({ clicks, perTurn }: { clicks: number | null; perTurn?: number }) {
  const reduce = useReducedMotion()
  const turn = perTurn ?? 60
  return (
    <div className="relative mx-auto grid size-72 place-items-center sm:size-80">
      {/* The knurled ring turns like a real adjustment dial. */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 300 300"
        className="absolute inset-0"
        animate={{ rotate: ((clicks ?? 0) / turn) * 360 }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 50, damping: 16 }}
      >
        <circle cx="150" cy="150" r="146" fill="none" stroke="#9c5f36" strokeOpacity=".35" />
        {Array.from({ length: 60 }, (_, i) => (
          <line key={i} x1="150" y1="10" x2="150" y2={i % 5 ? 20 : 30} stroke="#9c5f36" strokeOpacity={i % 5 ? 0.35 : 0.8} strokeWidth="2" transform={`rotate(${i * 6} 150 150)`} />
        ))}
        <circle cx="150" cy="44" r="5" fill="#9c5f36" />
      </motion.svg>
      <div className="text-center">
        <div className="font-display text-8xl leading-none tabular-nums text-brass">
          {clicks === null ? '–' : <CountingNumber number={clicks} transition={{ stiffness: 90, damping: 20 }} />}
        </div>
        <div className="eyebrow mt-3 !text-[.62rem] !text-ink/75">{clicks === 1 ? 'click' : 'clicks'} from zero</div>
      </div>
    </div>
  )
}

export function Grind() {
  const empty = { microns: '', perTurn: '' }
  const [from, setFrom] = useState<Side>({ id: 'c40', custom: empty })
  const [to, setTo] = useState<Side>({ id: 'jx-pro', custom: empty })
  const [value, setValue] = useState('22')

  const a = resolve(from)
  const b = resolve(to)
  const input = Math.max(0, Number(value) || 0)
  const microns = a ? input * a.microns : null
  const result = microns !== null && b ? Math.round(microns / b.microns) : null

  const step = (d: number) => setValue(String(Math.max(0, Math.round(input) + d)))
  const swap = () => {
    setFrom(to)
    setTo(from)
    if (result !== null) setValue(String(result))
  }
  const estimated = [a, b].some((g) => g?.source === 'listed')

  return (
    <section id="grind" className="relative overflow-hidden bg-sage py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHead eyebrow="Dial it in" title="Grind translator" sub="Recipe written for a grinder you don't own? Translate its clicks to yours." />

        <Effect fade blur slide={{ direction: 'up', offset: 40 }} inView inViewOnce>
          <div className="mt-14 grid items-center gap-10 rounded-[2rem] border border-brass/25 bg-cream/70 p-7 backdrop-blur sm:p-10 lg:grid-cols-2">
            <div className="space-y-6">
              <GrinderPicker label="The recipe uses" side={from} onChange={setFrom} />

              <div>
                <span className="eyebrow !text-[.62rem]">At this many clicks</span>
                <div className="mt-2 flex items-center gap-3">
                  <button type="button" onClick={() => step(-1)} aria-label="One click finer" className="size-12 shrink-0 cursor-pointer rounded-full border border-ink/25 text-2xl transition-colors hover:border-brass">
                    −
                  </button>
                  <input type="number" min={0} inputMode="numeric" aria-label="Clicks on the recipe grinder" value={value} onChange={(e) => setValue(e.target.value)} className={`${field} text-center font-display text-3xl`} />
                  <button type="button" onClick={() => step(1)} aria-label="One click coarser" className="size-12 shrink-0 cursor-pointer rounded-full border border-ink/25 text-2xl transition-colors hover:border-brass">
                    +
                  </button>
                </div>
              </div>

              <button type="button" onClick={swap} className="cursor-pointer rounded-full border border-brass/50 px-5 py-2 text-xs uppercase tracking-[.18em] text-brass transition-colors hover:bg-brass hover:text-paper">
                ⇅ Swap grinders
              </button>

              <GrinderPicker label="I grind on" side={to} onChange={setTo} />
            </div>

            <div className="text-center">
              <Dial clicks={result} perTurn={b?.perTurn} />
              <span className="sr-only" aria-live="polite">{result === null ? 'Enter microns per click to see a result.' : `${count(result, 'click')} on ${b?.name}`}</span>
              <p className="mt-6 min-h-7 font-display text-2xl italic text-ink/85">
                {result === null
                  ? 'Add microns per click to see a result.'
                  : b?.perTurn
                    ? `${count(Math.floor(result / b.perTurn), 'full turn')} + ${count(result % b.perTurn, 'click')}`
                    : `${count(result, 'click')} on ${b?.name}`}
              </p>
              {microns !== null && <p className="mt-2 text-sm text-ink/75">About {Math.round(microns)} µm of burr travel from zero</p>}
            </div>
          </div>
        </Effect>

        <p className="mt-6 max-w-[70ch] text-sm leading-relaxed text-ink/75">
          A starting point, not a promise: burr shapes differ, so taste and adjust. Sour or thin, go finer. Bitter or harsh, go coarser.
          {estimated && ' At least one of these grinders uses a commonly cited figure that we have not confirmed with its maker.'}
        </p>
      </div>
    </section>
  )
}
