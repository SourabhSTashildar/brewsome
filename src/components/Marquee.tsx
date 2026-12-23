import { useEffect, useRef, useState } from 'react'
import { useAnimationFrame, useReducedMotion } from 'motion/react'

const WORDS = ['pour over', 'espresso', 'aeropress', 'french press', 'cold brew', 'moka pot', 'single origin', 'slow mornings']
const UNIT = WORDS.map((w) => `${w}  ✦  `).join('')
const HEIGHT = 170
const SPEED = 45 // px per second

export function Marquee() {
  const box = useRef<HTMLDivElement>(null)
  const probe = useRef<SVGTextElement>(null)
  const path = useRef<SVGTextPathElement>(null)
  const offset = useRef(0)
  const [size, setSize] = useState({ width: 1280, unit: 1600 })
  const reduce = useReducedMotion()

  // The viewBox follows the real width, so the type never shrinks on phones.
  useEffect(() => {
    const measure = () => {
      const width = box.current?.clientWidth
      const unit = probe.current?.getComputedTextLength()
      if (width && unit) setSize({ width, unit })
    }
    const observer = new ResizeObserver(measure)
    if (box.current) observer.observe(box.current)
    document.fonts.ready.then(measure)
    return () => observer.disconnect()
  }, [])

  useAnimationFrame((_, delta) => {
    if (reduce) return
    offset.current = (offset.current + (delta / 1000) * SPEED) % size.unit
    path.current?.setAttribute('startOffset', String(-offset.current))
  })

  const { width, unit } = size
  const curve = `M 0 55 Q ${width / 2} 165 ${width} 55`
  const text = UNIT.repeat(Math.ceil((width * 1.2) / unit) + 1)

  return (
    <div ref={box} className="relative overflow-hidden border-y border-brass/20 bg-blush" aria-hidden="true">
      <svg width="100%" height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} className="block font-display text-3xl italic sm:text-4xl">
        <path id="marquee-curve" d={curve} fill="none" />
        <text ref={probe} visibility="hidden" xmlSpace="preserve">
          {UNIT}
        </text>
        <text className="fill-ink/80" xmlSpace="preserve">
          <textPath ref={path} href="#marquee-curve">
            {text}
          </textPath>
        </text>
      </svg>
    </div>
  )
}
