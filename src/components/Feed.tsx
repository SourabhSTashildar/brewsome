import { Coverflow } from './Coverflow'
import { SectionHead } from './SectionHead'
import { INSTAGRAM } from '../data'

export function Feed() {
  return (
    <section id="feed" className="overflow-hidden bg-milk py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <SectionHead title="From the feed" sub="Swipe through, then tap the front one to open it." />
          <a href={INSTAGRAM} target="_blank" rel="noopener" className="btn btn-line">@brewsome.coffee</a>
        </div>
        <Coverflow />
      </div>
    </section>
  )
}
