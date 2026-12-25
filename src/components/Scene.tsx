import type { CSSProperties } from 'react'

/*
 * The postcard themes, as backdrops for the site. Lighter and calmer than on the cards, because sections of words sit on them.
 * Only transforms move, on small strips, so phones do it on the graphics chip. Reduced motion holds everything still.
 */
type Kind = 'morning' | 'crema' | 'sunset' | 'backwater' | 'sky'

const v = (o: Record<string, string>) => o as CSSProperties

/** Four waves across a strip, so sliding it by a quarter looks endless. */
const CREST = (() => {
  let d = 'M0 40'
  for (let x = 0; x <= 400; x += 4) d += `L${x} ${(22 - Math.sin((x / 100) * Math.PI * 2) * 13 - Math.sin((x / 50) * Math.PI * 2 + 1) * 4).toFixed(1)}`
  return `${d}V41H0Z`
})()
const WATER = [
  { top: '9%', color: '#cee4d3', secs: 90 },
  { top: '27%', color: '#c4decb', secs: -70 },
  { top: '46%', color: '#bad8c3', secs: 60 },
  { top: '66%', color: '#b0d2bb', secs: -52 },
  { top: '85%', color: '#a6ccb3', secs: 44 },
]

/** Where it starts across the page, how far down, how big, and how long a crossing takes. */
const CLOUDS = [
  { x: 4, y: '-3%', size: 1, secs: 150 },
  { x: 62, y: '6%', size: 1.25, secs: 190 },
  { x: 30, y: '38%', size: 0.8, secs: 130 },
  { x: -14, y: '64%', size: 1.15, secs: 170 },
  { x: 74, y: '70%', size: 1, secs: 210 },
]

/** One ribbon of milk: fine lines that cross where it folds. */
const RIBBON = Array.from({ length: 30 }, (_, i) => {
  const t = i / 29
  let d = ''
  for (let x = 0; x <= 100; x += 4) {
    const s = x / 100
    d += `${x ? 'L' : 'M'}${x} ${(50 + Math.sin(s * 4.4) * 20 + (t - 0.5) * 62 * Math.sin(s * 3.1 + 0.6)).toFixed(1)}`
  }
  return { d, color: `rgb(${Math.round(255 - t * 58)} ${Math.round(249 - t * 105)} ${Math.round(232 - t * 142)} / .24)` }
})

const GLINTS = [[-6, 5, 13], [9, 14, 9], [-11, 25, 11], [4, 37, 15], [-3, 52, 10], [12, 68, 12], [-8, 84, 14]]

export function Scene({ kind, sea = '62%' }: { kind: Kind; /** How far down the sunset meets the water. */ sea?: string }) {
  return (
    <div aria-hidden="true" className={`scene scene-${kind}`}>
      {kind === 'sky' && CLOUDS.map((c) => (
        <i key={c.y} className="cloud" style={v({ '--x': `${c.x}vw`, top: c.y, '--size': `${c.size}`, '--secs': `${c.secs}s`, animationDelay: `${(-(c.x + 40) / 140 * c.secs).toFixed(0)}s` })} />
      ))}
      {kind === 'backwater' && WATER.map((w) => (
        <div key={w.top} className="water" style={{ top: w.top, color: w.color }}>
          <svg viewBox="0 0 400 40" preserveAspectRatio="none" style={v({ '--secs': `${Math.abs(w.secs)}s`, animationDirection: w.secs < 0 ? 'reverse' : 'normal' })}><path d={CREST} fill="currentColor" /></svg>
        </div>
      ))}
      {kind === 'crema' && (
        <svg className="ribbon" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
          {RIBBON.map((r) => <path key={r.d} d={r.d} stroke={r.color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />)}
        </svg>
      )}
      {kind === 'sunset' && (
        <>
          <div className="sun" style={{ height: sea }}><i /></div>
          <div className="sea" style={{ top: sea }}>
            {GLINTS.map(([x, y, w], i) => <i key={y} style={v({ top: `${y}%`, left: `calc(50% + ${x}%)`, width: `${w}rem`, '--secs': `${7 + (i % 3) * 2}s`, animationDelay: `${-i * 1.7}s` })} />)}
          </div>
        </>
      )}
    </div>
  )
}
