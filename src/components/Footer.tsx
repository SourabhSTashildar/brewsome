import { INSTAGRAM } from '../data'

export function Footer() {
  return (
    <footer className="overflow-hidden bg-marigold pt-16">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 font-semibold sm:px-8">
        <span>© {new Date().getFullYear()} Brewsome, Goa</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          {['Brew', 'Recipes', 'Log', 'Postcard', 'Wheel', 'Grind', 'Feed', 'About'].map((l) => <a key={l} href={`#${l.toLowerCase()}`} className="min-w-11 py-2.5 underline-offset-4 hover:underline">{l}</a>)}
          <a href={INSTAGRAM} target="_blank" rel="noopener" className="py-2.5 underline-offset-4 hover:underline">Instagram</a>
        </nav>
      </div>
      <p aria-hidden="true" className="-mb-[.16em] mt-10 select-none text-center font-display text-[21.5vw] leading-[.9] tracking-[-.03em]">brewsome</p>
    </footer>
  )
}
