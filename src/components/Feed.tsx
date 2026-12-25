import { Coverflow } from './Coverflow'
import { SectionHead } from './SectionHead'
import { Shoutout } from './Shoutout'
import { INSTAGRAM } from '../data'
import { PEOPLE, type Person } from '../people'

export function Feed() {
  return (
    <section id="feed" className="overflow-hidden bg-milk py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <SectionHead title="From the feed" sub="Swipe through, then tap the front one to open it." />
          <a href={INSTAGRAM} target="_blank" rel="noopener" className="btn btn-line">@brewsome.coffee</a>
        </div>
        <Coverflow />
        <div className="mt-14 border-t border-ink/20 pt-6">
          <h3 className="text-2xl">Recipe shout-outs</h3>
          <p className="mt-1 text-lg text-ink/80">The people whose recipes you can brew here.</p>
          <ul className="-mx-5 flex gap-x-6 overflow-x-auto whitespace-nowrap px-5 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-wrap lg:px-0">
            {(Object.keys(PEOPLE) as Person[]).map((p) => <li key={p}><Shoutout to={p} /></li>)}
          </ul>
        </div>
      </div>
    </section>
  )
}
