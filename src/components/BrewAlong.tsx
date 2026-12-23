import { spoken } from '../grinders'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react'
import { Brewer } from './Brewer'
import { brewAt, clock, grams, pourTarget } from '../recipes'
import type { Bench } from '../useSetup'

const LEAD_IN = 3 // seconds to pick up the kettle

/** Full-screen guided brew. The clock is wall time, so a locked phone cannot slow it. */
export function BrewAlong({ bench, onClose, onPostcard }: { bench: Bench; onClose: () => void; onPostcard: () => void }) {
  const { recipe: r, tweak, coffee, clicks, grinder } = bench
  const dialog = useRef<HTMLDialogElement>(null)
  const [t, setT] = useState(-LEAD_IN)
  const [running, setRunning] = useState(false)
  const [sound, setSound] = useState(true)
  const banked = useRef(-LEAD_IN)
  const audio = useRef<AudioContext | null>(null)

  const started = running || t > -LEAD_IN
  const done = t >= r.total
  const shown = Math.max(0, t)
  const index = r.steps.reduce((acc, s, i) => (shown >= s.at ? i : acc), 0)
  const step = r.steps[index]
  const nextAt = r.steps[index + 1]?.at ?? r.total
  const state = brewAt(r, tweak.ratio, shown)
  const espresso = r.method === 'espresso'
  const reading = Math.round((espresso ? state.out : state.poured) * tweak.amount)
  const target = pourTarget(step, tweak.ratio)
  const left = Math.max(0, Math.ceil(nextAt - shown))
  const pourEnds = step.pour ? step.at + step.pour.over : null
  const pouring = pourEnds !== null && shown < pourEnds

  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector<HTMLElement>('[data-main]')?.focus()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
      el.close()
      audio.current?.close()
      audio.current = null
    }
  }, [])

  useEffect(() => {
    if (!running) return
    const origin = Date.now() - banked.current * 1000
    const read = () => Math.min(r.total, (Date.now() - origin) / 1000)
    const id = window.setInterval(() => {
      const next = read()
      banked.current = next
      setT(next)
      if (next >= r.total) setRunning(false)
    }, 100)
    return () => window.clearInterval(id)
  }, [running, r.total])

  // Keep the screen awake while brewing. Browsers drop the lock when the tab is hidden, so ask again on return.
  useEffect(() => {
    if (!running || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let over = false
    const ask = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then((l) => (over ? void l.release() : (lock = l)), () => {})
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      over = true
      document.removeEventListener('visibilitychange', ask)
      lock?.release()
    }
  }, [running])

  const beep = useCallback((freq: number, length = 0.12) => {
    const ctx = audio.current
    if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + length)
  }, [])

  // Three soft ticks before each change, then a clear note on it.
  const second = Math.floor(t)
  useEffect(() => {
    if (!running && !done) return
    const marks = [...r.steps.map((s) => s.at), r.total]
    if (r.steps.some((s) => s.pour && s.at + s.pour.over === second) && !marks.includes(second)) {
      // A lower note: stop pouring.
      if (sound) beep(392, 0.5)
      navigator.vibrate?.([80, 60, 80])
    } else if (marks.includes(second)) {
      if (sound) beep(second === r.total ? 1046 : 784, 0.45)
      navigator.vibrate?.(120)
    } else if (sound && marks.some((m) => m - second > 0 && m - second <= 3)) beep(523)
    // Only a new second should make a sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [second])

  const jump = (to: number) => {
    banked.current = to
    setT(to)
  }
  const toggle = () => {
    if (!audio.current && 'AudioContext' in window) audio.current = new AudioContext()
    audio.current?.resume()
    setRunning(!running)
  }
  // Remount the interval's origin after a jump while running.
  const skip = () => {
    const wasRunning = running
    setRunning(false)
    jump(nextAt)
    if (wasRunning && nextAt < r.total) setTimeout(() => setRunning(true))
  }
  const toTaste = () => {
    onClose()
    setTimeout(() => document.getElementById('taste')?.scrollIntoView())
  }

  return (
    <dialog
      ref={dialog}
      aria-label={`${r.name}, guided brew`}
      // Browsers may force the dialog shut on a second Escape without asking.
      onKeyDown={(e) => {
        // The first Escape pauses; it should never throw away a brew in progress.
        if (e.key !== 'Escape' || !running) return
        e.preventDefault()
        setRunning(false)
      }}
      onClose={() => !dialog.current?.open && onClose()}
      onCancel={(e) => {
        // Android's back gesture arrives here.
        e.preventDefault()
        if (running) setRunning(false)
        else onClose()
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-butter text-ink"
    >
      <div className="mx-auto flex min-h-full max-w-7xl flex-col px-5 py-4 sm:px-8 sm:py-6">
        <div className="relative z-10 flex items-center justify-between gap-4">
          <p className="font-semibold">{r.name} <span className="font-normal">{grams(coffee)} g coffee, {Math.round(tweak.amount)} g {espresso ? 'in the cup' : 'water'}</span></p>
          <div className="flex gap-2">
            <button type="button" className="round" aria-pressed={sound} aria-label="Sound" onClick={() => setSound(!sound)}>{sound ? <Volume2 size={19} /> : <VolumeX size={19} />}</button>
            <button type="button" className="round" aria-label="Close guided brew" onClick={onClose}><X size={20} /></button>
          </div>
        </div>

        <div className="relative z-10 mt-4 flex gap-1.5" aria-hidden="true">
          {r.steps.map((s, i) => {
            const end = r.steps[i + 1]?.at ?? r.total
            return (
              <span key={s.title} className="h-2 overflow-hidden rounded-full bg-ink/15" style={{ flexGrow: Math.max(end - s.at, r.total * 0.05), flexBasis: 0 }}>
                <span className="block h-full origin-left rounded-full bg-ink" style={{ transform: `scaleX(${Math.min(1, Math.max(0, (shown - s.at) / (end - s.at)))})` }} />
              </span>
            )
          })}
        </div>

        <div className="grid flex-1 grid-rows-[minmax(0,1fr)_auto] items-center gap-4 py-4 wide:grid-cols-2 wide:grid-rows-1 lg:gap-16">
          <div className="relative grid h-full min-h-56 place-items-center wide:min-h-0">
            <div aria-hidden="true" className="absolute left-1/2 top-1/2 size-[min(80vw,44svh,36rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-marigold lg:size-[min(40vw,36rem)]" />
            <Brewer kettle={!espresso} method={r.method} state={state} flipped={shown >= (r.flipAt ?? 0)} time={clock(shown)} weight={`${reading} g`} className="relative h-[38svh] w-auto wide:h-[min(78svh,62vw)]" />
          </div>

          <div className="pb-2">
            {!started ? (
              <>
                <h2 className="text-5xl sm:text-7xl">Ready?</h2>
                <p className="mt-4 max-w-[44ch] text-lg leading-relaxed sm:text-xl">{r.prep}{clicks !== null && grinder && ` Grind: ${spoken(clicks, grinder)}.`} You get three seconds to pick up the kettle.</p>
              </>
            ) : t < 0 ? (
              <h2 className="text-8xl sm:text-9xl" aria-live="assertive">{Math.ceil(-t)}</h2>
            ) : done ? (
              <>
                <h2 className="text-5xl sm:text-7xl short:text-4xl" aria-live="polite">Done.</h2>
                <p className="mt-4 max-w-[44ch] text-lg leading-relaxed sm:text-xl">{r.finish}</p>
              </>
            ) : (
              <>
                <h2 className="text-5xl sm:text-7xl short:text-4xl" aria-live="polite">{step.title}</h2>
                <p className="mt-3 max-w-[40ch] text-lg leading-snug sm:text-2xl sm:leading-snug short:text-lg">{pourEnds !== null && !pouring ? 'Stop pouring. Let it work.' : step.text}</p>
                <div className="mt-5 min-h-24 sm:min-h-28 short:mt-2 short:min-h-20">
                  {pouring && target !== null ? (
                    <>
                      <p className="font-display text-6xl leading-none tabular-nums sm:text-7xl short:text-5xl">{reading} g<span className="ml-3 text-2xl sm:text-3xl">of {Math.round(target * tweak.amount)}</span></p>
                      <p className="mt-2">Match your scale to this as you pour.</p>
                    </>
                  ) : target !== null ? (
                    <p className="font-display text-3xl sm:text-4xl">Your scale should say {Math.round(target * tweak.amount)} g</p>
                  ) : espresso ? (
                    <>
                      <p className="font-display text-3xl sm:text-4xl">Stop when your scale says {Math.round(tweak.amount)} g</p>
                      <p className="mt-2">The drawing shows a textbook shot. Trust your own scale.</p>
                    </>
                  ) : null}
                </div>
                <p className="text-lg font-semibold tabular-nums">{r.steps[index + 1]?.title ?? 'Done'} in {left < 60 ? `${left} s` : clock(left)}</p>
              </>
            )}

            <div className="mt-5 flex flex-wrap gap-3 sm:mt-7">
              {done ? (
                <>
                  <button type="button" className="btn btn-ink !min-h-14 text-lg" onClick={onPostcard}>Make a postcard</button>
                  <button type="button" className="btn btn-line !min-h-14" onClick={toTaste}>How did it taste?</button>
                  <button type="button" className="min-h-11 cursor-pointer px-2 font-semibold underline underline-offset-4" onClick={() => jump(-LEAD_IN)}>Brew again</button>
                </>
              ) : (
                <>
                  <button type="button" data-main className="btn btn-ink !min-h-14 min-w-36 text-lg" onClick={toggle}>
                    {running ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                    {running ? 'Pause' : started ? 'Resume' : 'Start'}
                  </button>
                  {started && t >= 0 && (
                    <button type="button" className="btn btn-line !min-h-14" onClick={skip}><SkipForward size={19} /> Next step</button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  )
}
