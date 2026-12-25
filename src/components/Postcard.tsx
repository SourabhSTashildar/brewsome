import { Scene } from './Scene'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Image, Play, Share2, Trash2 } from 'lucide-react'
import { SectionHead } from './SectionHead'
import { changed, drop, list, type Kept } from '../postcard/album'
import { canShare, download, fileName, share } from '../postcard/share'
import { recipeOf } from '../own'
import type { Bench, Entry } from '../useSetup'

const Preview = lazy(() => import('../postcard/Preview').then((m) => ({ default: m.Preview })))

/** Every card made on this device, or the samples until there is one. */
function Album({ samples }: { samples: ReactNode }) {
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
  if (!cards.length) return samples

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
    <div>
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

/** What the postcards are and where they come from. One is always made from a brew or a recipe, never from nothing. */
export function Postcard({ bench, onMake }: { bench: Bench; onMake: (e: Entry) => void }) {
  const spot = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const { recipe: r, tweak, clicks, diary, own } = bench
  const last = diary.length ? diary[0] : null
  // The samples cost nothing until someone scrolls towards them.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px' })
    io.observe(spot.current!)
    return () => io.disconnect()
  }, [])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sample = useMemo(() => last ?? bench.current(), [last, r.id, r.dripper, tweak.amount, tweak.ratio, clicks, own])
  return (
    <section id="postcard" className="relative isolate overflow-hidden bg-marigold py-20 sm:py-32 sm:[@media(max-height:44rem)]:!py-16">
      <Scene kind="sunset" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid items-center gap-12 min-[56rem]:grid-cols-[1fr_1.1fr]">
          <div>
            <SectionHead title={'Good cup?\nSend the recipe.'} />
            <p className="mt-5 max-w-[44ch] text-lg leading-relaxed sm:text-xl">Every brew ends with a postcard: your photo and the exact recipe on one card, so a friend can make the same cup. Not brewing today? Send any recipe the same way.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {last ? (
                <>
                  <button type="button" className="btn btn-ink !min-h-14 text-lg" onClick={() => onMake(last)}><Image size={20} className="shrink-0" /> <span className="py-2 text-left leading-tight">Postcard of your last brew<span className="block text-sm font-medium">{recipeOf(last).name}, {new Date(last.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span></span></button>
                  <a href="#brew" className="btn btn-line !min-h-14">Brew another</a>
                </>
              ) : (
                <>
                  <a href="#brew" className="btn btn-ink !min-h-14 text-lg"><Play size={19} fill="currentColor" /> Pick a recipe</a>
                  <a href="#own" className="btn btn-line !min-h-14">Write my own recipe</a>
                </>
              )}
            </div>
            <p className="mt-4 max-w-[44ch]">Made on your device. We never see your photos.</p>
          </div>
          <div ref={spot} className="min-h-80 min-w-0"><Album samples={near && <Suspense><Preview entry={sample} /></Suspense>} /></div>
        </div>
      </div>
    </section>
  )
}
