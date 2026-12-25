import { Scene } from './Scene'
import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { SectionHead } from './SectionHead'
import { asset, OWNER } from '../data'

export function About() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const reduce = useReducedMotion()
  const imgY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-10%', '0%'])

  return (
    <section id="about" className="relative isolate bg-sand py-24 sm:py-32 sm:[@media(max-height:44rem)]:!py-16">
      <Scene kind="crema" />
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 min-[56rem]:grid-cols-[.8fr_1.2fr] min-[56rem]:gap-24">
        <div ref={ref} className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl bg-ink">
          <motion.img
            src={asset('img-03.jpg')}
            alt="A pour over dripping into a glass server on a scale"
            loading="lazy"
            style={{ y: imgY, scale: 1.2 }}
            className="absolute inset-0 size-full origin-top object-cover object-top"
          />
        </div>
        <div>
          <SectionHead title="A diary of slow mornings" />
          <div className="mt-7 max-w-[56ch] space-y-5 text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
            <p>Brewsome is a home-brewing diary from Goa: the beans, the gear, the mistakes and the occasional perfect pour.</p>
            <p>Brews by <a href={OWNER.url} target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">{OWNER.handle}</a>.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
