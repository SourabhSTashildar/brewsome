import { useId, type ReactNode } from 'react'
import type { BrewState, MethodId } from '../recipes'
import type { DripperId } from '../drippers'
import { LOOK, ribs, rimLine } from './look'

const INK = '#35211a'
const GLASS = 'rgba(255,253,248,.55)'
const BREW = '#6b3a22'
const SLURRY = '#8a5636'
const WATER = '#bcdcf0'
const STEEL = '#d9dad4'
const line = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

type Parts = { s: BrewState; id: string }

/** Everything inside `shape` below `top` is filled with liquid. */
function Fill({ id, shape, top, bottom, color = BREW, children }: { id: string; shape: string; top: number; bottom: number; color?: string; children?: ReactNode }) {
  return (
    <>
      <clipPath id={id}>
        <path d={shape} />
      </clipPath>
      <path d={shape} fill={GLASS} />
      <g clipPath={`url(#${id})`}>
        <rect x="0" y={top} width="400" height={Math.max(0, bottom - top)} fill={color} />
        {children}
      </g>
    </>
  )
}

const Stream = ({ x = 200, from, to, color = BREW, w }: { x?: number; from: number; to: number; color?: string; w: number }) => (
  <rect x={x - w / 2} y={from} width={w} height={Math.max(0, to - from)} rx={w / 2} fill={color} />
)

/** Water, falling from the kettle's spout. */
const Pour = ({ to }: { to: number }) => (
  <>
    <rect x="196" y="-34" width="8" height={34 + Math.max(0, to)} rx="4" fill={WATER} />
    <rect x="198" y="-30" width="2.5" height={26 + Math.max(0, to)} rx="1.2" fill="#fff" opacity=".75" className="animate-flow" />
  </>
)

/** Gooseneck kettle, after the one in the reels. Tips in to pour and lifts away to wait. */
const Kettle = ({ pouring }: { pouring: boolean }) => (
  <g style={{ transform: pouring ? 'none' : 'translate(20px, -16px) rotate(9deg)', transformOrigin: '380px -20px', transition: 'transform .6s cubic-bezier(.3, .8, .3, 1)' }}>
    <path d="M356 22C286 26 304-84 246-88q-38-2-46 50" fill="none" stroke={INK} strokeWidth="19" strokeLinecap="round" />
    <path d="M356 22C286 26 304-84 246-88q-38-2-46 50" fill="none" stroke="#5d524b" strokeWidth="12" strokeLinecap="round" />
    <path d="M346-76h92l22 128H330z" fill="#5d524b" {...line} />
    <path d="M362-64l-12 100" stroke="#fffdf8" strokeWidth="5" strokeLinecap="round" opacity=".28" />
    <path d="M352-76q40-22 80 0z" fill={INK} {...line} />
    <circle cx="392" cy="-94" r="8" fill={INK} />
    <path d="M438-62q56-6 50 48-4 36-34 40" fill="none" {...line} strokeWidth="12" />
  </g>
)

/** Dripper and jug in one: an hourglass with a wooden collar. */
function Chemex({ s, id }: Parts) {
  const glass = 'M80 88L178 258q5 9 0 20C146 334 94 408 94 452q0 28 26 28h160q26 0 26-28C306 408 254 334 222 278q-5-11 0-20L320 88'
  const body = 'M180 274h40C254 334 306 408 306 452q0 28-26 28H120q-26 0-26-28C94 408 146 334 180 274z'
  const held = Math.max(0, s.poured - s.out)
  const slurry = 212 - Math.min(1, held * 2.1) * 84
  const coffee = 474 - s.out * 118
  const wide = (y: number) => ((262 - y) / 150) * 88 + 6
  return (
    <>
      <Fill id={`${id}a`} shape={body} top={coffee} bottom={482} />
      {s.out > 0 && s.out < 1 && <Stream from={290} to={coffee} w={4.5} />}
      <path d="M92 82q18-9 36 0t36 0 36 0 36 0 36 0 36 0L204 272h-8z" fill="#fffdf8" {...line} strokeWidth="2.5" />
      <Fill id={`${id}b`} shape="M104 106h192L205 266h-10z" top={slurry} bottom={280} color={SLURRY}>
        <rect y="212" width="400" height="70" fill={s.poured > 0 ? '#4a281a' : '#7d4c30'} />
      </Fill>
      {held > 0.02 && <ellipse cx="200" cy={slurry} rx={wide(slurry) - 2} ry="5" fill="#a9713f" />}
      {s.pouring && <Pour to={slurry + 3} />}
      <path d={glass} fill={GLASS} fillOpacity=".12" {...line} />
      <path d="M118 446q4-30 34-74" fill="none" stroke="#fffdf8" strokeWidth="7" strokeLinecap="round" opacity=".7" />
      <path d="M156 224q44 14 88 0l-18 43 20 45q-46-14-92 0l20-45z" fill="#b98450" {...line} />
      <path d="M173 266q27 9 54 0" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <circle cx="200" cy="280" r="8" fill="#e9d6b4" {...line} strokeWidth="3" />
    </>
  )
}

function PourOver({ s, id, dripper }: Parts & { dripper: DripperId }) {
  const look = LOOK[dripper]
  const { rim, foot } = look
  // Everything inside follows the walls: the paper, the coffee and the water on top of it.
  const lip = rim - 18
  const tip = foot - 14
  const n = Math.max(4, Math.round(lip / 18.5) & ~1)
  const wave = lip / n
  const paper = `M${200 - lip} 92q${wave}-9 ${wave * 2} 0${`t${wave * 2} 0`.repeat(n - 1)}L${200 + tip} 268h${-tip * 2}z`
  const top = rim - 29
  const low = Math.max(6, foot - 16)
  const inside = `M${200 - top} 112h${top * 2}L${200 + low} 262h${-low * 2}z`
  const wall = (y: number) => 200 + rim - ((rim - foot) * (y - 122)) / 158
  const base = Math.max(82, foot + 14)
  const flask = 'M160 306v18c0 16-68 100-68 132q0 20 20 20h176q20 0 20-20c0-32-68-116-68-132v-18z'
  const held = Math.max(0, s.poured - s.out)
  const bed = 224
  const slurry = bed - Math.min(1, held * 2.1) * 92
  const coffee = 474 - s.out * 112
  const wide = (y: number) => ((262 - y) / 150) * (top - low) + low
  return (
    <>
      <Fill id={`${id}a`} shape={flask} top={coffee} bottom={480} />
      {s.out > 0 && s.out < 1 && <Stream from={292} to={coffee} w={4.5} />}
      {s.out > 0.03 && <ellipse cx="200" cy={coffee} rx={Math.min(104, 44 + (coffee - 324) * 0.46)} ry="5" fill={SLURRY} />}
      <path d={flask} fill="none" {...line} />
      <path d="M118 448q2-26 32-68" fill="none" stroke="#fffdf8" strokeWidth="7" strokeLinecap="round" opacity=".7" />

      {/* Handle first, so the cone sits over its ends. */}
      {look.handle !== false && <>
        <path d={`M${wall(151)} 151c66-12 70 66 ${wall(222) - wall(151) + 2} 71`} fill="none" {...line} strokeWidth="17" strokeLinecap="butt" />
        <path d={`M${wall(151) - 2} 151c68-12 72 66 ${wall(222) - wall(151) + 2} 71`} fill="none" stroke={look.grip ?? '#e9d6b4'} strokeWidth="10" />
      </>}
      <path d={paper} fill="#fffdf8" {...line} strokeWidth="2.5" />
      <Fill id={`${id}b`} shape={inside} top={slurry} bottom={280} color={SLURRY}>
        <rect y={bed} width="400" height="60" fill={s.poured > 0 ? '#4a281a' : '#7d4c30'} />
      </Fill>
      {held > 0.02 && <ellipse cx="200" cy={slurry} rx={wide(slurry) - 2} ry="5" fill="#a9713f" />}
      {s.poured > 0 && s.out < 0.1 && [172, 191, 214, 229].map((x, i) => <circle key={x} cx={200 + (x - 200) * Math.min(1, wide(slurry) / 60)} cy={slurry - 1 - (i % 2) * 2} r={3 + (i % 3)} fill="#c49468" />)}
      {s.pouring && <Pour to={slurry + 3} />}
      <path d={`M${200 - rim} 122h${rim * 2}L${200 + foot} 280h${-foot * 2}z`} fill={look.tint ?? GLASS} fillOpacity={look.tint ? 0.42 : 0.12} {...line} />
      <path d={ribs(look)} fill="none" stroke={INK} strokeWidth={look.ribs === 'fine' ? 1.8 : 2.5} opacity={look.ribs === 'pleats' ? 0.45 : 0.2} />
      {look.ribs === 'pleats' ? <path d={rimLine(rim)} fill={look.tint} {...line} /> : <rect x={188 - rim} y="112" width={rim * 2 + 24} height="15" rx="7.5" fill={look.tint ?? '#fffdf8'} fillOpacity={look.tint ? 1 : 0.85} {...line} />}
      {look.valve ? <>
        <rect x={200 - base} y="280" width={base * 2} height="26" rx="9" fill="#4b423d" {...line} />
        <rect x={200 + base - 10} y="287" width="38" height="11" rx="5.5" fill="#f6b92f" {...line} />
      </> : <>
        <path d={`M${200 - foot} 280h${foot * 2}v10h${-foot * 2}z`} fill={look.tint ?? '#fffdf8'} {...line} />
        <rect x={200 - base} y="288" width={base * 2} height="16" rx="8" fill={look.tint ?? '#fffdf8'} {...line} />
      </>}
    </>
  )
}

function AeroPress({ s, id, flipped }: Parts & { flipped: boolean }) {
  if (!flipped) {
    const tube = 'M140 170h120v214H140z'
    const top = 384 - s.poured * 176
    return (
      <>
        <rect x="156" y="380" width="88" height="88" fill="#6f6a64" {...line} />
        <rect x="112" y="462" width="176" height="16" rx="8" fill="#6f6a64" {...line} />
        <Fill id={`${id}a`} shape={tube} top={s.poured ? top : 362} bottom={384} color={s.poured ? SLURRY : '#7d4c30'} />
        {s.pouring && <Pour to={top + 3} />}
        <path d={tube} fill="none" {...line} />
        <path d="M108 170h184" {...line} strokeWidth="12" stroke="#6f6a64" />
        {[214, 262, 310, 352].map((y) => (
          <path key={y} d={`M236 ${y}h24`} {...line} strokeWidth="2.5" opacity=".5" />
        ))}
      </>
    )
  }
  const cup = 'M122 372h156l-10 92q-2 12-14 12H146q-12 0-14-12z'
  const seal = 176 + s.plunge * 150
  // Nothing in the top until all the water is in.
  const open = s.poured < 1
  const top = open ? 326 - s.poured * 150 : seal
  const coffee = 476 - s.out * 82
  return (
    <>
      <Fill id={`${id}a`} shape={cup} top={coffee} bottom={480} />
      {s.out > 0 && s.out < 1 && [186, 200, 214].map((x) => <Stream key={x} x={x} from={360} to={coffee} color={BREW} w={3} />)}
      <path d={cup} fill="none" {...line} />
      <path d="M277 392q44 0 38 36-6 28-44 26" fill="none" {...line} />
      <rect x="146" y={top} width="108" height={Math.max(0, 344 - top)} fill={SLURRY} />
      {open && s.pouring && <Pour to={top + 3} />}
      <rect x="146" y="326" width="108" height="20" fill="#4a281a" />
      {!open && <>
      <rect x="158" y={seal - 150} width="84" height="142" fill="#8b8680" fillOpacity=".55" {...line} />
      <rect x="126" y={seal - 164} width="148" height="16" rx="8" fill="#6f6a64" {...line} />
      <rect x="144" y={seal - 12} width="112" height="14" rx="5" fill={INK} />
      </>}
      <path d="M142 150h116v196H142z" fill={GLASS} fillOpacity=".3" {...line} />
      <rect x="104" y="344" width="192" height="16" rx="8" fill="#6f6a64" {...line} />
    </>
  )
}

function FrenchPress({ s, id }: Parts) {
  const glass = 'M118 170h164v290q0 14-14 14H132q-14 0-14-14z'
  const top = 474 - s.poured * 236
  const mesh = 206 + s.plunge * 226
  const lift = (1 - s.plunge) * 92
  return (
    <>
      <Fill id={`${id}a`} shape={glass} top={s.poured ? top : 452} bottom={480} color={s.poured ? BREW : '#7d4c30'}>
        {s.poured > 0 && <rect y={s.plunge ? Math.max(top, mesh) : top} width="400" height={s.plunge ? 60 : 26} fill="#4a281a" />}
      </Fill>
      {s.pouring && <Pour to={top + 3} />}
      <path d={glass} fill="none" {...line} />
      {!s.pouring && s.poured > 0 && (
        <>
          <path d={`M200 ${150 - lift}V${mesh}`} {...line} strokeWidth="6" />
          <circle cx="200" cy={140 - lift} r="13" fill={INK} />
          <rect x="124" y={mesh} width="152" height="9" rx="4" fill={STEEL} {...line} strokeWidth="2.5" />
          <path d="M112 172q4-28 88-28t88 28z" fill={STEEL} {...line} />
        </>
      )}
      <path d="M282 206h34q24 0 24 24v150q0 24-24 24h-34" fill="none" {...line} strokeWidth="11" />
      <path d="M112 224h176M112 420h176M124 420v56M276 420v56" fill="none" {...line} strokeWidth="6" />
    </>
  )
}

function Filter({ s, id }: Parts) {
  const upper = 'M150 168h100v112H150z'
  const lower = 'M144 336h112v118H144z'
  const held = Math.max(0, s.poured - s.out)
  const water = 252 - held * 74
  const coffee = 454 - s.out * 90
  return (
    <>
      <path d="M124 300h152v164q0 12-12 12H136q-12 0-12-12z" fill={STEEL} {...line} />
      <path d="M132 142h136v152H132z" fill={STEEL} {...line} />
      <rect x="118" y="290" width="164" height="16" rx="8" fill="#eceae2" {...line} />
      <path d={upper} fill="#fffdf8" />
      <Fill id={`${id}a`} shape={upper} top={water} bottom={252} color={SLURRY}>
        <rect y="250" width="400" height="40" fill="#4a281a" />
        <rect y="246" width="400" height="5" fill="#a9aaa4" />
      </Fill>
      <path d={upper} fill="none" {...line} strokeWidth="2.5" />
      <path d={lower} fill="#fffdf8" />
      {s.out > 0 && s.out < 1 && [180, 200, 220].map((x) => <Stream key={x} x={x} from={336} to={coffee} color={BREW} w={2.5} />)}
      <Fill id={`${id}b`} shape={lower} top={coffee} bottom={456} />
      <path d={lower} fill="none" {...line} strokeWidth="2.5" />
      {s.pouring && <Pour to={water + 3} />}
      {!s.pouring && s.out > 0 && (
        <>
          <path d="M122 142h156" {...line} strokeWidth="12" stroke="#b9bab3" />
          <circle cx="200" cy="126" r="10" fill={INK} />
        </>
      )}
    </>
  )
}

function Phin({ s, id, milk }: Parts & { milk: boolean }) {
  const glass = 'M132 312h136l-10 152q-1 12-13 12h-90q-12 0-13-12z'
  const chamber = 'M144 184h112v104H144z'
  const base = milk ? 446 : 476
  const water = 252 - Math.max(0, s.poured - s.out) * 62
  const coffee = base - s.out * 92
  return (
    <>
      <Fill id={`${id}a`} shape={glass} top={coffee} bottom={480}>
        {milk && <rect y="446" width="400" height="40" fill="#f3e2bd" />}
      </Fill>
      {s.out > 0 && s.out < 1 && [184, 200, 216].map((x) => <Stream key={x} x={x} from={304} to={coffee} w={2.5} />)}
      <path d={glass} fill="none" {...line} />
      <path d="M150 336l7 104" stroke="#fffdf8" strokeWidth="7" strokeLinecap="round" opacity=".6" />

      <path d="M144 214h-22q-14 0-14 14v14M256 214h22q14 0 14 14v14" fill="none" {...line} strokeWidth="8" />
      <path d="M136 172h128v118H136z" fill={STEEL} {...line} />
      {/* The side is cut away, to see the press sitting on the grounds. */}
      <path d={chamber} fill="#fffdf8" />
      <Fill id={`${id}b`} shape={chamber} top={water} bottom={252} color={SLURRY}>
        <rect y="250" width="400" height="40" fill="#4a281a" />
        <rect y="244" width="400" height="7" fill="#a9aaa4" />
        <rect x="196" y="216" width="8" height="30" fill="#a9aaa4" />
      </Fill>
      <path d={chamber} fill="none" {...line} strokeWidth="2.5" />
      <path d="M92 290h216q-6 16-26 16H118q-20 0-26-16z" fill="#eceae2" {...line} />
      {s.pouring && <Pour to={water + 3} />}
      {!s.pouring && s.poured === 1 && (
        <>
          <path d="M126 172q4-20 74-20t74 20z" fill="#b9bab3" {...line} />
          <circle cx="200" cy="142" r="10" fill={INK} />
        </>
      )}
    </>
  )
}

function Espresso({ s, id }: Parts) {
  const glass = 'M136 326h128l-14 138q-2 12-14 12h-72q-12 0-14-12z'
  const coffee = 474 - s.out * 104
  const flowing = s.out > 0 && s.out < 1
  return (
    <>
      <path d="M72 40h256v76q0 14-14 14H86q-14 0-14-14z" fill={STEEL} {...line} />
      <circle cx="288" cy="84" r="20" fill="#fffdf8" {...line} />
      <path d="M288 84l8-12" {...line} />
      <circle cx="112" cy="84" r="8" fill={s.out < 1 ? '#8fc6ff' : '#fffdf8'} {...line} strokeWidth="2.5" />
      <path d="M124 152H20" {...line} strokeWidth="20" />
      <path d="M122 130h156v28q0 16-16 16H138q-16 0-16-16z" fill="#b9bab3" {...line} />
      <path d="M176 174v18M224 174v18" {...line} strokeWidth="13" />
      {flowing && [176, 224].map((x) => <path key={x} d={`M${x} 196Q${x} 280 ${x < 200 ? 192 : 208} ${coffee}`} fill="none" stroke={SLURRY} strokeWidth="4.5" strokeLinecap="round" />)}
      <Fill id={`${id}a`} shape={glass} top={coffee} bottom={480} color="#4a281a">
        <rect y={coffee} width="400" height={s.out * 20} fill="#c98a45" />
      </Fill>
      <path d={glass} fill="none" {...line} />
    </>
  )
}

function ColdBrew({ id }: Parts) {
  const jar = 'M130 176h140q26 14 26 44v232q0 24-24 24H128q-24 0-24-24V220q0-30 26-44z'
  return (
    <>
      <Fill id={`${id}a`} shape={jar} top={232} bottom={480}>
        <rect y="434" width="400" height="50" fill="#4a281a" />
      </Fill>
      <path d={jar} fill="none" {...line} />
      <rect x="122" y="140" width="156" height="38" rx="8" fill={STEEL} {...line} />
      <path d="M150 262v110" stroke="#fffdf8" strokeWidth="9" strokeLinecap="round" opacity=".5" />
    </>
  )
}

type Props = {
  method: MethodId
  dripper?: DripperId
  state: BrewState
  flipped?: boolean
  time?: string
  weight?: string
  /** Leave out the scale, for small sizes where its digits could not be read. */
  bare?: boolean
  kettle?: boolean
  /** Phin only: condensed milk in the glass. */
  milk?: boolean
  className?: string
}

/** A brewer on a scale, drawn at one moment of the brew. */
export function Brewer({ method, dripper = 'v60', state: now, flipped = false, time, weight, bare = false, kettle = false, milk = false, className }: Props) {
  const id = useId()
  // Without a kettle in the picture there is nothing for the water to come from.
  const state = kettle ? now : { ...now, pouring: false }
  const p = { s: state, id }
  return (
    <svg viewBox={bare ? '10 34 380 446' : kettle ? '-20 -146 440 702' : '0 0 400 556'} className={className} aria-hidden="true" overflow="visible">
      {kettle && <Kettle pouring={state.pouring} />}
      {!bare && state.out > 0.5 && method !== 'espresso' && (
        <g fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" opacity=".45">
          {[0, 1].map((i) => (
            <path key={i} d={`M${342 + i * 22} ${400 - i * 14}c-14-16 14-26 0-46`} className="animate-steam" style={{ animationDelay: `${i * 0.9}s` }} />
          ))}
        </g>
      )}
      {method === 'pour-over' && (dripper === 'chemex' ? <Chemex {...p} /> : <PourOver {...p} dripper={dripper} />)}
      {method === 'aeropress' && <AeroPress {...p} flipped={flipped} />}
      {method === 'french-press' && <FrenchPress {...p} />}
      {method === 'filter' && <Filter {...p} />}
      {method === 'phin' && <Phin {...p} milk={milk} />}
      {method === 'espresso' && <Espresso {...p} />}
      {method === 'cold-brew' && <ColdBrew {...p} />}

      {!bare && (
        <>
      <rect x="52" y="478" width="296" height="70" rx="14" fill="#1f1512" />
      <path d="M66 490h268" stroke="#fffdf8" strokeOpacity=".18" strokeWidth="2" strokeLinecap="round" />
      <g fill="#8fc6ff" fontFamily="var(--font-sans)" fontWeight="600" fontSize="29" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <text x="76" y="529">{time}</text>
        <text x="324" y="529" textAnchor="end">{weight}</text>
      </g>
        </>
      )}
    </svg>
  )
}
