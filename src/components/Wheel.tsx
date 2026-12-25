import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { SectionHead } from './SectionHead'
import { FAMILIES } from '../flavours'
import { loadFonts } from '../postcard/render'
import { canShare, download } from '../postcard/share'
import { drawWheel, WHEEL } from '../wheel'

export function Wheel() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const file = useRef<Promise<File | null>>(null)
  const [note, setNote] = useState('')
  /** Draws once, whether it was scrolled to or tapped first. Made early because phones only share while a tap is fresh. */
  const make = () =>
    (file.current ??= loadFonts().catch(() => {}).then(() => new Promise<File | null>((done) => {
      const el = canvas.current
      if (!el) return done(null)
      drawWheel(el)
      el.toBlob((b) => done(b && new File([b], 'brewsome-tasting-wheel.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.92)
    })))
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      make()
    }, { rootMargin: '600px' })
    io.observe(canvas.current!)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const save = async () => {
    setNote('')
    const f = await make()
    if (!f) {
      file.current = null
      return setNote('That did not work. Please try again.')
    }
    // On an iPhone a download lands in Files; the share sheet can put it in Photos.
    if (matchMedia('(pointer: coarse)').matches && canShare(f)) {
      try {
        return await navigator.share({ files: [f] })
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    download(f, f.name)
    setNote('Saved to your downloads.')
  }
  return (
    <section id="wheel" className="bg-butter py-20 sm:py-28 sm:[@media(max-height:44rem)]:!py-16">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 min-[56rem]:grid-cols-[1fr_1.1fr] min-[56rem]:gap-20">
        <div>
          <SectionHead title={'Put a name\nto the taste'} sub="Fruity or nutty? Which fruit? Start with the big word in the middle, then move outwards until one fits. There are no wrong answers." />
          <button type="button" className="btn btn-ink mt-7 !min-h-14 text-lg" onClick={save}><Download size={20} /> Save the wheel</button>
          <p role="status" className="mt-3 min-h-6">{note}</p>
          <p>Prefer the trade's own? The <a href="https://sca.coffee/research" target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">Specialty Coffee Association</a> publishes the Coffee Taster's Flavor Wheel.</p>
          <details className="mt-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">Read it as a list</summary>
            <dl className="mt-2 space-y-2">
              {FAMILIES.map((f) => <div key={f.name}><dt className="inline font-semibold">{f.name}: </dt><dd className="inline">{f.notes.join(', ').toLowerCase()}.</dd></div>)}
            </dl>
          </details>
        </div>
        <canvas ref={canvas} width={WHEEL.w} height={WHEEL.h} role="img" aria-label="Brewsome tasting wheel: ten families of coffee flavour, with five notes each" className="mx-auto h-auto w-full max-w-xl rounded-2xl bg-milk shadow-xl shadow-ink/15" />
      </div>
    </section>
  )
}
