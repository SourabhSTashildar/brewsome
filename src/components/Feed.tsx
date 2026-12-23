import { Effect } from '@animate-ui/react/primitives/effects/effect'
import { Magnetic } from '@animate-ui/react/primitives/effects/magnetic'
import { Coverflow } from './Coverflow'
import { SectionHead } from './SectionHead'
import { INSTAGRAM } from '../data'

export function Feed() {
  return (
    <section id="feed" className="relative overflow-hidden bg-paper py-28 text-ink sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHead
          eyebrow="Instagram"
          title="From the feed"
          sub="The latest from @brewsome.coffee. Swipe through, then tap the front frame to open it."
        />

        <Effect fade blur slide={{ direction: 'up', offset: 36 }} inView inViewOnce>
          <Coverflow />
        </Effect>

        <div className="mt-14 flex justify-center">
          <Magnetic strength={0.4} className="inline-block">
            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noopener"
              className="inline-block rounded-full border border-ink/30 px-9 py-3.5 text-sm uppercase tracking-[.18em] transition-colors hover:bg-ink hover:text-cream"
            >
              View all on Instagram
            </a>
          </Magnetic>
        </div>
      </div>
    </section>
  )
}
