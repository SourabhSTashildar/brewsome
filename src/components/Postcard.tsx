import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Image, Share2, Trash2 } from 'lucide-react'
import { SectionHead } from './SectionHead'
import { changed, drop, list, type Kept } from '../postcard/album'
import { canShare, download, fileName, share } from '../postcard/share'
import type { Bench } from '../useSetup'

const Preview = lazy(() => import('../postcard/Preview').then((m) => ({ default: m.Preview })))

function Album() {
  const [cards, setCards] = useState<(Kept & { url: string })[]>([])
  const [note, setNote] = useState('')
  useEffect(() => {
    let urls: string[] = []
    let over = false
    const read = () =>
      list().then((all) => {
        if (over) return
        const old = urls
        urls = []
        setCards(all.map((k) => {
          const url = URL.createObjectURL(k.blob)
          urls.push(url)
          return { ...k, url }
        }))
        setTimeout(() => old.forEach(URL.revokeObjectURL), 1000)
      })
    read()
    addEventListener(changed, read)
    return () => {
      over = true
      removeEventListener(changed, read)
      urls.forEach(URL.revokeObjectURL)
    }
  }, [])
  if (!cards.length) return null

  const again = async (k: Kept) => {
    const file = new File([k.blob], fileName(k.title), { type: 'image/jpeg' })
    try {
      if (canShare(file)) await share(file, k.caption)
      else {
        download(file, file.name)
        navigator.clipboard?.writeText(k.caption).catch(() => {})
      }
      setNote('')
    } catch {
      setNote('Sharing did not open. Try again in a moment.')
    }
  }
  return (
    <div className="mt-16">
      <h3 className="text-4xl sm:text-5xl">Your album</h3>
      <p className="mt-2">{cards.length === 1 ? 'One postcard' : `${cards.length} postcards`}, kept on this device only.</p>
      <p role="status">{note}</p>
      <ul className="-mx-5 mt-6 flex snap-x scroll-px-5 items-end gap-5 overflow-x-auto px-5 pb-4 sm:mx-0 sm:px-0">
        {cards.map((k) => (
          <li key={k.id} className="w-44 shrink-0 snap-start sm:w-56">
            <img src={k.url} alt={`Postcard: ${k.title}`} width={k.width} height={k.height} className="rounded-xl shadow-lg shadow-ink/20" />
            <div className="mt-2 flex items-center justify-between gap-1">
              <span className="min-w-0 text-sm leading-tight"><span className="block truncate font-semibold">{k.title}</span>{new Date(k.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
              <span className="flex shrink-0">
                <button type="button" className="grid size-11 cursor-pointer place-items-center" aria-label={`Share ${k.title} again`} onClick={() => again(k)}><Share2 size={18} /></button>
                <button type="button" className="grid size-11 cursor-pointer place-items-center" aria-label={`Delete ${k.title}`} onClick={() => confirm('Delete this postcard? It cannot be brought back.') && drop(k.id)}><Trash2 size={18} /></button>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Postcard({ bench, onMake }: { bench: Bench; onMake: () => void }) {
  const spot = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const { recipe: r, tweak, clicks } = bench
  // The samples cost nothing until someone scrolls towards them.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px' })
    io.observe(spot.current!)
    return () => io.disconnect()
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sample = useMemo(() => bench.current(), [r.id, tweak.amount, tweak.ratio, clicks])
  return (
    <section id="postcard" className="overflow-hidden bg-marigold py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <SectionHead title={'Good cup?\nSend a postcard.'} />
            <p className="mt-5 max-w-[44ch] text-lg leading-relaxed sm:text-xl">Your photo, your recipe, one card. Post it to Instagram as a story or a post, and keep every brew in your own album.</p>
            <button type="button" className="btn btn-ink mt-7 !min-h-14 text-lg" onClick={onMake}><Image size={20} /> Make a postcard</button>
            <p className="mt-4 max-w-[44ch]">Made on your device. We never see your photos.</p>
          </div>
          <div ref={spot} className="min-h-80">{near && <Suspense><Preview entry={sample} /></Suspense>}</div>
        </div>
        <Album />
      </div>
    </section>
  )
}
