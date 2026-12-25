import { Scene } from './Scene'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Brewer } from './Brewer'
import { brewAt, clock, RECIPES } from '../recipes'
import { INSTAGRAM } from '../data'
import { useReduced } from '../useReduced'

const POUR = RECIPES[0]
const WATER = POUR.amount.start
// Open mid-bloom, so the first thing anyone sees is water hitting coffee.
const OPENING = 5

/** Scrolling through the hero brews a 300 g pour over, start to finish. */
export function Hero() {
  const reduce = useReduced()
  const section = useRef<HTMLElement>(null)
  const [t, setT] = useState(OPENING)

  // Scroll position drives the brew. Parallax goes through CSS variables, so React only redraws the brewer.
  useEffect(() => {
    if (reduce) return
    const el = section.current!
    let frame = 0
    const read = () => {
      frame = 0
      const p = Math.min(1, Math.max(0, scrollY / Math.max(1, el.offsetHeight - innerHeight)))
      el.style.setProperty('--p', p.toFixed(3))
      setT(Math.round((OPENING + Math.min(1, p * 1.06) * (POUR.total - OPENING)) * 2) / 2)
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    read()
    addEventListener('scroll', queue, { passive: true })
    return () => {
      removeEventListener('scroll', queue)
      cancelAnimationFrame(frame)
    }
  }, [reduce])
  const shift = (x: number, y = '0px'): CSSProperties => (reduce ? {} : { transform: `translate3d(calc(var(--mx, 0) * ${x}px), ${y}, 0)`, transition: 'transform .35s cubic-bezier(.2, .8, .3, 1)' })

  const now = reduce ? 110 : t
  const state = brewAt(POUR, POUR.ratio.start, now)
  const step = [...POUR.steps].reverse().find((s) => now >= s.at)!
  const done = now >= POUR.total

  return (
    <section
      ref={section}
      id="top"
      className={reduce ? 'relative bg-butter' : 'relative h-[210svh] bg-butter'}
      onPointerMove={(e) => e.pointerType === 'mouse' && e.currentTarget.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3))}
    >
      <div className="edges sticky top-0 isolate flex h-svh min-h-[30rem] wide:min-h-0 flex-col overflow-hidden pt-[calc(4.75rem+env(safe-area-inset-top))] pb-(--tabs) sm:pt-24 lg:pt-16 short:!pt-[calc(4rem+env(safe-area-inset-top))]">
        <Scene kind="morning" />
        <div className="mx-auto grid w-full max-w-7xl flex-1 grid-rows-[auto_1fr] px-5 sm:px-8 wide:grid-cols-[1.1fr_.9fr] wide:grid-rows-1 wide:items-center">
          <div style={reduce ? undefined : { transform: 'translate3d(0, calc(var(--p, 0) * var(--lift) * -1), 0)' }} className="relative z-10 [--lift:6px] lg:[--lift:14px]">
            <h1 className="text-[clamp(3.6rem,min(11.5vw,18svh),11rem)] short:text-[clamp(3.2rem,min(11.5vw,17svh),6rem)] leading-[.86] tracking-[-.025em]">
              <span className="block max-w-[6.2em]">
                {['Brew', 'some', 'good.'].map((w, i) => (
                  <span key={w} className="animate-rise inline-block" style={{ animationDelay: `${i * 90}ms` }}>
                    {w}{i < 2 && '\u00a0'}
                  </span>
                )).flatMap((el, i) => (i ? [<wbr key={`b${i}`} />, el] : [el]))}
              </span>
            </h1>
            <p className="mt-6 max-w-[40ch] [@media(max-height:24rem)]:hidden text-lg leading-snug sm:mt-11 short:!mt-4 short:!text-base short:!leading-snug sm:text-xl sm:leading-relaxed">
              Follow a recipe or write your own. We talk you through every pour, then you share it as a postcard.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 sm:mt-8 short:!mt-4">
              <a href="#brew" className="btn btn-ink">Start a brew</a>
              <a href={INSTAGRAM} target="_blank" rel="noopener" className="btn btn-line hidden sm:inline-flex [@media(max-height:24rem)]:!hidden">@brewsome.coffee</a>
            </div>
          </div>

          <div className="relative min-h-0 self-stretch">
            <div
              aria-hidden="true"
              style={shift(-34, 'calc(12% - var(--p, 0) * 34%)')}
              className="absolute left-1/2 top-1/2 -ml-[min(44vw,19rem)] -mt-[min(44vw,19rem)] size-[min(88vw,38rem)] rounded-full bg-marigold"
            />
            {/* The kettle reaches past the right of the drawing, so its height is also held to the window's width. */}
            {/* The caption has its own row, so it can never land on the scale, whatever the window size. */}
            <div style={shift(26)} className="absolute inset-0 flex flex-col items-center justify-end gap-4 pb-3 pt-2 sm:pb-6 lg:justify-center lg:py-3">
              <Brewer
                kettle
                method="pour-over"
                state={state}
                time={clock(now)}
                weight={`${Math.round(state.poured * WATER)} g`}
                className="h-full max-h-[min(50svh,105vw)] min-h-0 w-auto max-w-full wide:max-h-full lg:h-[min(84svh,50vw,50rem)]"
              />
              {!reduce && (
                <p aria-hidden="true" className="hidden shrink-0 items-baseline gap-3 whitespace-nowrap leading-none lg:flex">
                  <span className="font-display text-2xl leading-none">{done ? 'Sip.' : step.title}</span>
                  <span className="text-sm font-medium">{now <= OPENING ? 'Scroll to pour' : done ? 'Three minutes, well spent' : 'Keep scrolling'}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
