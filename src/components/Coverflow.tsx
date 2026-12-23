import { useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { asset, FEED } from '../data'

const COUNT = FEED.length
const wrap = (i: number) => (i + COUNT) % COUNT

export function Coverflow() {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  const go = (step: number) => setActive((a) => wrap(a + step))
  const dragged = useRef(false)
  const cards = useRef<(HTMLAnchorElement | null)[]>([])

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Instagram posts"
      className="mt-10"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        const next = wrap(active + (e.key === 'ArrowLeft' ? -1 : 1))
        setActive(next)
        if (cards.current.includes(e.target as HTMLAnchorElement)) cards.current[next]?.focus({ preventScroll: true })
      }}
    >
      <motion.div
        className="relative mx-auto h-[min(85vw,28rem)] touch-pan-y select-none [perspective:1200px]"
        onPointerDownCapture={() => (dragged.current = false)}
        onPanStart={() => (dragged.current = true)}
        onPanEnd={(_, info) => {
          if (Math.abs(info.offset.x) > 40) go(info.offset.x < 0 ? 1 : -1)
        }}
      >
        {FEED.map((post, i) => {
          // Shortest signed distance from the centre card, so the row loops.
          let d = wrap(i - active)
          if (d > COUNT / 2) d -= COUNT
          const far = Math.abs(d)
          const centre = d === 0

          return (
            <motion.a
              key={post.url}
              ref={(el) => {
                cards.current[i] = el
              }}
              href={post.url}
              target="_blank"
              rel="noopener"
              draggable={false}
              tabIndex={centre ? 0 : -1}
              aria-hidden={!centre}
              aria-label={`${post.type === 'reel' ? 'Reel' : 'Post'} from ${post.date} on Instagram`}
              onClick={(e) => {
                // A side card comes to the centre first; only the centre one opens Instagram.
                // e.detail is 0 for keyboard activation, which is never a drag.
                if (dragged.current && e.detail !== 0) {
                  e.preventDefault()
                } else if (!centre) {
                  e.preventDefault()
                  setActive(i)
                }
              }}
              initial={false}
              animate={{
                x: `${d * 62}%`,
                rotateY: Math.sign(d) * -38,
                scale: centre ? 1 : 0.82 - (far - 1) * 0.08,
                opacity: far > 2 ? 0 : 1,
              }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 20 }}
              style={{ zIndex: 10 - far, pointerEvents: far > 2 ? 'none' : 'auto' }}
              className={`absolute inset-y-0 left-0 right-0 mx-auto block aspect-[4/5] h-full overflow-hidden rounded-2xl shadow-xl shadow-ink/25 ${post.landscape ? 'bg-marigold' : 'bg-ink'}`}
            >
              <img src={asset(post.img)} alt="" width={360} height={post.landscape ? 200 : 450} loading="lazy" decoding="async" draggable={false} className={`size-full ${post.landscape ? 'object-contain' : 'object-cover'}`} />
              {post.landscape ? (
                <span className="absolute inset-x-0 top-[7%] text-center font-display text-[clamp(2.4rem,9vw,3.6rem)] leading-none">{post.date.split(',')[0]}</span>
              ) : (
                <span className={`absolute bottom-3 left-3 rounded-lg bg-milk px-2.5 py-1 text-sm font-semibold ${centre ? '' : 'hidden'}`}>{post.date}</span>
              )}
              {post.type === 'reel' && (
                <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-milk" aria-hidden="true">
                  <svg viewBox="0 0 24 24" className="ml-0.5 size-4 fill-ink">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              )}
            </motion.a>
          )
        })}
      </motion.div>

      <div className="mt-8 flex items-center justify-center gap-6">
        {[
          { step: -1, label: 'Previous post', icon: <ArrowLeft size={20} /> },
          { step: 1, label: 'Next post', icon: <ArrowRight size={20} /> },
        ].map((b) => (
          <button
            key={b.step}
            type="button"
            aria-label={b.label}
            onClick={() => go(b.step)}
            className="round"
          >
            {b.icon}
          </button>
        ))}
      </div>
    </div>
  )
}
