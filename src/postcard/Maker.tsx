import { useBack } from '../useBack'
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { GRIDS, MOST, type Cell } from './collage'
import { ArrowLeft, AtSign, Check, Copy, Download, Image as Wallpaper, ImagePlus, Send, Trash2, X } from 'lucide-react'
import { caption, draw, HANDLE, loadFonts, SIZE, type Design, type Format, type Layout, type Photo, type Spot } from './render'
import { FIRST, isTheme, swatch, THEMES, type ThemeId } from './themes'
import { useArt } from './useArt'
import { canShare, download, fileName, share } from './share'
import { keep } from './album'
import { FromField } from './FromField'
import { rememberHandle, tidyHandle } from './handle'
import { recipeOf } from '../own'
import { insideApp } from '../install'
import type { Entry } from '../useSetup'

const LAYOUTS: [Layout, string][] = [['postcard', 'Postcard'], ['photo', 'Big photo'], ['album', 'Scrapbook'], ['print', 'No photo']]
const FORMATS: [Format, string][] = [['story', 'Story'], ['post', 'Post']]
const clamp = (n: number, a = -1, b = 1) => Math.min(b, Math.max(a, n))

function Choice<T extends string>({ legend, options, value, onChange }: { legend: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className={`mt-2 rounded-xl bg-sand/70 p-1 ${options.length > 3 ? 'grid grid-cols-2 min-[26rem]:grid-cols-4 sm:grid-cols-2 lg:grid-cols-4' : 'flex'}`}>
        {options.map(([id, label]) => (
          <label key={id} className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg px-2 text-center font-semibold has-focus-visible:outline-3 has-focus-visible:outline-coffee ${id === value ? 'bg-ink text-milk' : ''}`}>
            <input type="radio" name={legend} className="sr-only" checked={id === value} onChange={() => onChange(id)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A collage at thumbnail size. */
const Mini = ({ cells }: { cells: Cell[] }) => (
  <svg viewBox="0 0 40 32" className="h-8 w-10" aria-hidden="true">
    {cells.map(([x, y, w, h], i) => <rect key={i} x={x * 40 + 1} y={y * 32 + 1} width={w * 40 - 2} height={h * 32 - 2} rx="2" fill="currentColor" />)}
  </svg>
)

/** A small copy of a photo, for choosing which one to move. */
function Thumb({ photo }: { photo: Photo }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!.getContext('2d', { willReadFrequently: true })!
    const k = Math.max(112 / photo.w, 112 / photo.h)
    c.drawImage(photo.image, (112 - photo.w * k) / 2, (112 - photo.h * k) / 2, photo.w * k, photo.h * k)
  }, [photo.image, photo.w, photo.h])
  return <canvas ref={ref} width={112} height={112} className="size-14 rounded-lg" />
}

/** What a theme looks like, small. */
function Swatch({ id }: { id: ThemeId }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => swatch(ref.current!, id), [id])
  return <canvas ref={ref} width={240} height={240} className="aspect-square w-full rounded-xl" />
}

const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="block font-semibold">{label}{children}</label>

function remembered() {
  try {
    return JSON.parse(localStorage.getItem('brewsome.postcard') ?? '{}') as Partial<Pick<Design, 'format' | 'layout' | 'theme' | 'from' | 'grid'>>
  } catch {
    return {}
  }
}

export function Maker({ entry, onSent, onClose }: { entry: Entry; /** Shared or saved, not just looked at. */ onSent: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [design, setDesign] = useState<Design>(() => {
    const m = remembered()
    return {
      format: m.format === 'post' ? 'post' : 'story',
      layout: LAYOUTS.some(([l]) => l === m.layout) ? m.layout! : 'postcard',
      theme: isTheme(m.theme) ? m.theme : FIRST,
      from: typeof m.from === 'string' ? m.from : '', grid: Number.isInteger(m.grid) ? m.grid! : 0,
      title: recipeOf(entry).name, message: entry.notes?.length ? `Tasted ${entry.notes.join(', ').toLowerCase()}.` : '', beans: entry.bean,
    }
  })
  const [photos, setPhotos] = useState<Photo[]>([])
  const [back, setBack] = useState<Photo | null>(null)
  /** Which picture dragging and zooming acts on. */
  const [active, setActive] = useState<number | 'back'>(0)
  const spots = useRef<Spot[]>([])
  const backPicker = useRef<HTMLInputElement>(null)
  const [fonts, setFonts] = useState(false)
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)
  const [cut, setCut] = useState(false)
  const [edited, setEdited] = useState<string | null>(null)
  const { art, node } = useArt(entry)
  const words = edited ?? caption(design, entry)
  const id = useMemo(() => `${Date.now()}`, [])
  // The finished file, ready before the tap so the share sheet or download can start at once.
  const [ready, setReady] = useState<{ file: File; url: string } | null>(null)
  const now = useRef(ready)
  // Goes up with every change, so a slow phone can never hand over an older picture.
  const version = useRef(0)
  /** The picture on its own, to press and hold, when a download does not start. */
  const [hold, setHold] = useState('')
  const [tried, setTried] = useState(false)
  /** The album really has this picture. */
  const [inAlbum, setInAlbum] = useState(false)
  const set = (patch: Partial<Design>) => setDesign((d) => ({ ...d, ...patch }))

  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('h2')!.focus()
    document.documentElement.style.overflow = 'hidden'
    loadFonts().finally(() => setFonts(true))
    return () => {
      document.documentElement.style.overflow = ''
      el.close()
    }
  }, [])

  useEffect(() => {
    const { format, layout, theme, from, grid } = design
    try {
      localStorage.setItem('brewsome.postcard', JSON.stringify({ format, layout, theme, from, grid }))
    } catch {
      // Private browsing: it just will not remember the style.
    }
  }, [design])

  const make = () =>
    new Promise<File>((resolve, reject) => {
      if (now.current) return resolve(now.current.file)
      const mine = version.current
      canvas.current!.toBlob((b) => {
        if (!b) return reject(new Error('empty'))
        const file = new File([b], fileName(design.title), { type: 'image/jpeg' })
        if (mine === version.current) setReady((now.current = { file, url: URL.createObjectURL(file) }))
        resolve(file)
      }, 'image/jpeg', 0.92)
    })
  // Kept long after it was replaced: a phone may still be asking where to save it.
  useEffect(() => {
    if (!ready) return
    return () => void setTimeout(() => URL.revokeObjectURL(ready.url), 10 * 60_000)
  }, [ready])

  useEffect(() => {
    version.current++
    setReady((now.current = null))
    const frame = requestAnimationFrame(() => {
      if (!canvas.current) return
      const done = draw(canvas.current, { ...design, from: tidyHandle(design.from) }, entry, photos, art, back)
      spots.current = done.spots
      setCut(done.cut)
    })
    const ready = setTimeout(() => canvas.current && make().catch(() => {}), 350)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(ready)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, photos, back, art, fonts, entry])

  /** Opens a picture and shrinks it. Null when the browser cannot. */
  const open = async (f: File): Promise<Photo | null> => {
    const url = URL.createObjectURL(f)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      // Phone photos are huge; keep only what the card can use.
      const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight))
      const small = document.createElement('canvas')
      small.width = Math.round(img.naturalWidth * k)
      small.height = Math.round(img.naturalHeight * k)
      small.getContext('2d', { willReadFrequently: true })!.drawImage(img, 0, 0, small.width, small.height)
      return { image: small, w: small.width, h: small.height, x: 0, y: 0, zoom: 1 }
    } catch {
      return null
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  const BROKEN = 'This browser could not open that picture. Try a JPG or PNG.'
  const load = async (files: File[]) => {
    const room = MOST - photos.length
    const added: Photo[] = []
    // One at a time: four phone photos at once can be too much for a small phone.
    for (const f of files.slice(0, room)) {
      const p = await open(f)
      if (p) added.push(p)
    }
    if (added.length) {
      setPhotos((all) => [...all, ...added].slice(0, MOST))
      setActive(photos.length)
      if (design.layout === 'print') set({ layout: 'postcard' })
    }
    setStatus(added.length < Math.min(files.length, room) ? BROKEN : files.length > room ? `A card holds ${MOST} photos, so we took the first ${room}.` : '')
  }
  const loadBack = async (f?: File) => {
    if (!f) return
    const p = await open(f)
    if (p) {
      setBack(p)
      setActive('back')
    }
    setStatus(p ? '' : BROKEN)
  }
  const change = (what: number | 'back', edit: (p: Photo) => Photo) =>
    what === 'back' ? setBack((p) => p && edit(p)) : setPhotos((all) => all.map((p, i) => (i === what ? edit(p) : p)))
  const removePhoto = (i: number) => {
    setPhotos((all) => all.filter((_, j) => j !== i))
    setActive(0)
  }
  const forward = (i: number) => {
    setPhotos((all) => all.map((p, j) => (j === i - 1 ? all[i] : j === i ? all[i - 1] : p)))
    setActive(i - 1)
  }

  const noPhoto = design.layout === 'print'
  const chosen = active === 'back' ? back : noPhoto ? null : photos[active] ?? null
  /** Which picture is under the finger. */
  const at = (x: number, y: number) => {
    const box = canvas.current!.getBoundingClientRect()
    const k = SIZE[design.format][0] / box.width
    const [cx, cy] = [(x - box.left) * k, (y - box.top) * k]
    // The last one drawn lies on top.
    return [...spots.current].reverse().find((s) => cx >= s.x && cx <= s.x + s.w && cy >= s.y && cy <= s.y + s.h)?.i
  }
  // One finger moves the photo, two fingers zoom it.
  const touches = useRef(new Map<number, { x: number; y: number }>())
  const move = (id: number, x: number, y: number) => {
    const all = touches.current
    const was = all.get(id)
    if (!was || !chosen) return
    const other = [...all].find(([k]) => k !== id)?.[1]
    const box = canvas.current!.getBoundingClientRect()
    all.set(id, { x, y })
    if (other) {
      const k = Math.hypot(x - other.x, y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y))
      change(active, (p) => ({ ...p, zoom: clamp(p.zoom * k, 1, 4) }))
    } else {
      // The photo stays under the finger: movement is measured against how much of it is hidden.
      const [cw, ch] = SIZE[design.format]
      const spot = active === 'back' ? { w: cw, h: ch } : spots.current.find((s) => s.i === active)
      if (!spot) return
      change(active, (p) => {
        const k = Math.max(spot.w / p.w, spot.h / p.h) * p.zoom
        const slack = (size: number, box: number) => Math.max(1, (size * k - box) / 2)
        const scale = cw / box.width
        return { ...p, x: clamp(p.x + ((x - was.x) * scale) / slack(p.w, spot.w)), y: clamp(p.y + ((y - was.y) * scale) / slack(p.h, spot.h)) }
      })
    }
  }

  const [w, h] = SIZE[design.format]
  // What would be lost by closing. Style, theme and name are remembered anyway.
  const work = [photos.length ? photos : 0, back, edited, design.title, design.message, design.beans]
  const safe = useRef(work)
  const settle = () => { safe.current = work }
  const leave = () => {
    if (work.every((w, i) => w === safe.current[i]) || confirm('Close this postcard? You have not shared or saved it, so your changes will be lost.')) onClose()
  }
  const goBack = () => {
    if (hold) setHold('')
    else leave()
  }
  useBack(goBack)
  const remember = (f: File) => {
    onSent()
    rememberHandle(tidyHandle(design.from))
    return keep({ id, blob: f, title: design.title.trim() || recipeOf(entry).name, date: new Date().toISOString(), caption: words, width: w, height: h }).then(() => true, () => false)
  }

  const send = async () => {
    try {
      const f = await make()
      if (!canShare(f)) return await toHold(f)
      if ((await share(f, words)) === 'cancelled') return
      settle()
      const kept = await remember(f)
      setStatus(`Sent${kept ? ', and kept in your album' : ''}. Your caption is copied, with ${HANDLE} in it.`)
    } catch {
      setStatus('Sharing did not open. Save the picture instead, then add it in Instagram.')
    }
  }
  /** Shows the picture itself. Written out in full, because some apps will not save a picture that only lives in memory. */
  const toHold = async (f: File) => {
    const kept = await remember(f)
    setInAlbum(kept)
    if (kept) settle()
    const reader = new FileReader()
    reader.onload = () => setHold(String(reader.result))
    reader.onerror = () => setStatus('That did not work. Try a smaller photo.')
    reader.readAsDataURL(f)
  }
  /** Runs on a tap of the Save link. When the file is ready the browser downloads it by itself, straight from the tap. */
  const save = async (e: MouseEvent) => {
    const inside = insideApp()
    if (!ready || inside) e.preventDefault()
    navigator.clipboard?.writeText(words).catch(() => {})
    try {
      const f = await make()
      if (inside) return await toHold(f)
      // Into the album first, so nothing is lost whatever the download does.
      const kept = await remember(f)
      if (!ready) download(f, f.name)
      settle()
      setTried(true)
      setStatus(`Look in your downloads${kept ? '. It is in your album here too' : ''}. Your caption is copied.`)
    } catch {
      setStatus('That did not work. Try a smaller photo.')
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(words)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setStatus('Could not copy. Select the caption and copy it by hand.')
    }
  }
  const shareable = typeof File !== 'undefined' && canShare(new File([''], 'a.jpg', { type: 'image/jpeg' }))
  const [gave, setGave] = useState(false)
  const giveName = async () => {
    try {
      await navigator.clipboard.writeText(HANDLE)
      setGave(true)
      setTimeout(() => setGave(false), 2000)
    } catch {
      setStatus(`Could not copy. Type ${HANDLE} by hand.`)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Make a postcard"
      onCancel={(e) => {
        // The file picker's own cancel event bubbles up here too.
        if (e.target !== dialog.current) return
        e.preventDefault()
        goBack()
      }}
      onClose={(e) => {
        // Forced shut by the browser: open it again and ask.
        if (e.target !== dialog.current || dialog.current.open) return
        dialog.current.showModal()
        goBack()
      }}
      className="edges m-0 h-dvh max-h-none w-screen max-w-none bg-milk text-ink"
    >
      {node}
      <div className="flex h-full flex-col wide:grid wide:grid-cols-[1fr_1.4fr] wide:grid-rows-[auto_minmax(0,1fr)_auto] lg:grid-cols-[1fr_30rem]">
        <header className="flex items-center justify-between gap-4 px-5 pb-2 pt-[max(.75rem,env(safe-area-inset-top))] short:pb-1 short:pt-1 wide:col-start-2 lg:px-8 lg:pt-6">
          <h2 tabIndex={-1} className="outline-none text-3xl lg:text-4xl">Your postcard</h2>
          <button type="button" className="round" aria-label="Close" onClick={leave}><X size={20} /></button>
        </header>

        <div className="grid h-[38dvh] shrink-0 place-items-center bg-sand/70 p-3 wide:col-start-1 wide:row-span-3 wide:row-start-1 wide:h-full lg:p-10">
          <canvas
            ref={canvas}
            width={w}
            height={h}
            role="img"
            aria-label={`Preview: ${design.title}, ${recipeOf(entry).name} recipe on a ${design.format === 'story' ? 'story' : 'post'} sized card`}
            onPointerDown={(e) => {
              if (!touches.current.size) {
                const hit = at(e.clientX, e.clientY)
                const next = hit ?? (back ? 'back' : active)
                if (next !== active) setActive(next)
                if (!(next === 'back' ? back : photos[next])) return
              }
              e.currentTarget.setPointerCapture(e.pointerId)
              touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
            }}
            onPointerMove={(e) => move(e.pointerId, e.clientX, e.clientY)}
            onPointerUp={(e) => touches.current.delete(e.pointerId)}
            onPointerCancel={(e) => touches.current.delete(e.pointerId)}
            className={`max-h-[calc(38dvh-1.5rem)] max-w-full wide:max-h-[calc(100dvh-1.5rem)] rounded-lg shadow-xl shadow-ink/25 lg:!max-h-[calc(100dvh-5rem)] ${(photos.length && !noPhoto) || back ? 'cursor-move touch-none' : ''}`}
          />
        </div>

        <div className="relative min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 wide:col-start-2 lg:px-8">
          <div>
            <input ref={picker} type="file" accept="image/*" multiple aria-label="Photos" className="hidden" onChange={(e) => { load([...(e.target.files ?? [])]); e.target.value = '' }} />
            <input ref={backPicker} type="file" accept="image/*" aria-label="Background picture" className="hidden" onChange={(e) => { loadBack(e.target.files?.[0]); e.target.value = '' }} />
            <div className="flex flex-wrap gap-2">
              {photos.length < MOST && <button type="button" className="btn btn-line flex-1 whitespace-nowrap !px-4" onClick={() => picker.current!.click()}><ImagePlus size={19} /> {photos.length ? 'Add more photos' : 'Add photos'}</button>}
              <button type="button" className="btn btn-line flex-1 whitespace-nowrap !px-4" onClick={() => backPicker.current!.click()}><Wallpaper size={19} /> {back ? 'Change background' : 'Background'}</button>
            </div>
            {(photos.length > 0 || back) && (
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Pictures on the card">
                {photos.map((p, i) => (
                  <button key={i} type="button" aria-pressed={active === i} aria-label={`Photo ${i + 1}`} onClick={() => { setActive(i); if (noPhoto) set({ layout: 'postcard' }) }} className={`cursor-pointer rounded-xl p-0.5 ${active === i ? 'ring-3 ring-coffee' : ''}`}><Thumb photo={p} /></button>
                ))}
                {back && <button type="button" aria-pressed={active === 'back'} aria-label="Background" onClick={() => setActive('back')} className={`relative cursor-pointer rounded-xl p-0.5 ${active === 'back' ? 'ring-3 ring-coffee' : ''}`}><Thumb photo={back} /><span className="absolute inset-x-0.5 bottom-0.5 rounded-b-lg bg-ink/85 text-center text-xs font-semibold text-milk">Back</span></button>}
              </div>
            )}
            {photos.length > 1 && !noPhoto && design.layout !== 'album' && (
              <fieldset className="mt-4">
                <legend className="font-semibold">Collage</legend>
                <div className="mt-2 flex gap-2">
                  {GRIDS[photos.length].map((g, i) => {
                    const on = i === (GRIDS[photos.length][design.grid] ? design.grid : 0)
                    return (
                      <label key={g.name} title={g.name} className={`grid min-h-12 flex-1 cursor-pointer place-items-center rounded-xl p-2 has-focus-visible:outline-3 has-focus-visible:outline-coffee ${on ? 'bg-ink text-marigold' : 'bg-sand/70 text-ink/60'}`}>
                        <input type="radio" name="collage" className="sr-only" aria-label={g.name} checked={on} onChange={() => set({ grid: i })} />
                        <Mini cells={g.cells} />
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            )}
            {chosen ? (<>
              <label className="mt-3 flex items-center gap-4 font-semibold">
                Zoom
                <input type="range" className="slider" min={1} max={4} step={0.02} value={chosen.zoom} onChange={(e) => { const zoom = Number(e.target.value); change(active, (p) => ({ ...p, zoom })) }} />
              </label>
              <div className="mt-1 flex flex-wrap gap-x-5">
                {typeof active === 'number' && active > 0 && <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold underline underline-offset-4" onClick={() => forward(active)}><ArrowLeft size={17} /> Move it earlier</button>}
                <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold underline underline-offset-4" onClick={() => { if (active === 'back') { setBack(null); setActive(0) } else removePhoto(active) }}><Trash2 size={16} /> {active === 'back' ? 'Remove background' : 'Remove this photo'}</button>
              </div>
            </>) : null}
            <p className="mt-2 text-[.95rem]">{chosen ? (photos.length > 1 ? 'Tap a photo on the card, then drag to move it.' : 'Drag the picture on the card to move it.') : 'Up to four. They never leave your phone or computer.'}</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <Choice legend="Size" options={FORMATS} value={design.format} onChange={(format) => set({ format })} />
            <Choice legend="Style" options={LAYOUTS} value={design.layout} onChange={(layout) => set({ layout })} />
          </div>

          <fieldset>
            <legend className="font-semibold">Theme</legend>
            <div className="mt-2 grid grid-cols-3 gap-2.5 min-[40rem]:grid-cols-6">
              {(Object.keys(THEMES) as ThemeId[]).map((k) => (
                <label key={k} className="cursor-pointer rounded-2xl p-1 text-center text-sm font-semibold leading-tight has-checked:bg-ink has-checked:text-milk has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee">
                  <input type="radio" name="theme" className="sr-only" checked={k === design.theme} onChange={() => set({ theme: k })} />
                  <Swatch id={k} />
                  <span className="block py-1.5">{THEMES[k].name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <Field label="Title"><input className="field mt-2 font-medium" maxLength={40} value={design.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <div>
            <Field label="Message"><textarea className="field mt-2 font-medium" rows={3} maxLength={160} placeholder="How it tasted, where you were" value={design.message} onChange={(e) => set({ message: e.target.value })} /></Field>
            <p role="status" className="text-[.95rem]">{cut && <span className="mt-2 block">That is more than this style can hold. The caption has all of it.</span>}</p>
          </div>
          <Field label="Beans"><input className="field mt-2 font-medium" maxLength={50} placeholder="Roaster and coffee" value={design.beans} onChange={(e) => set({ beans: e.target.value })} /></Field>
          <FromField value={design.from} onChange={(from) => set({ from })} />
          <div>
            <Field label="Caption"><textarea className="field mt-2 text-base font-medium" rows={6} value={words} onChange={(e) => setEdited(e.target.value)} /></Field>
            <div className="mt-2 flex gap-5">
              <button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold underline underline-offset-4" onClick={copy}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? 'Copied' : 'Copy caption'}</button>
              {edited !== null && <button type="button" className="min-h-11 cursor-pointer font-semibold underline underline-offset-4" onClick={() => setEdited(null)}>Undo my edits</button>}
            </div>
          </div>
          <div className="rounded-2xl bg-butter p-4">
            <h3 className="font-sans text-lg font-semibold">Tag us in Instagram</h3>
            <p className="mt-1 leading-snug">{design.format === 'story' ? 'Instagram lets only you add this. In your story, tap the sticker button, choose Mention and paste our name.' : `Paste the caption: ${HANDLE} is in it, so we are tagged. To share the post with us, tap Tag people, then Invite collaborators, and paste our name.`}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-line !min-h-11 !px-4" onClick={giveName}>{gave ? <Check size={17} /> : <AtSign size={17} />} {gave ? 'Copied' : 'Copy our name'}</button>
            </div>
          </div>
        </div>

        <footer className="border-t border-ink/15 px-5 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 wide:col-start-2 lg:px-8 lg:pb-6">
          <p role="status" className={`mb-2.5 ${status ? '' : 'short:hidden'} text-[.95rem] leading-snug`}>{status || (design.format === 'story' ? `In Instagram, add a Mention sticker for ${HANDLE} and we will see it.` : `We copy the caption for you. Paste it in Instagram and ${HANDLE} is tagged.`)}</p>
          <div className="flex gap-3 [&>.btn]:!px-3">
            {shareable && <button type="button" className="btn btn-ink flex-1" onClick={send}><Send size={18} /> Share</button>}
            <a role="button" href={ready?.url ?? '#'} download={ready?.file.name} className={`btn flex-1 ${shareable ? 'btn-line' : 'btn-ink'}`} onClick={save} onKeyDown={(e) => { if (e.key === ' ') { e.preventDefault(); e.currentTarget.click() } }}><Download size={18} /> Save picture</a>
          </div>
          {tried && <button type="button" className="mt-1 min-h-11 w-full cursor-pointer font-semibold underline underline-offset-4" onClick={() => make().then(toHold, () => setStatus('That did not work. Try a smaller photo.'))}>Nothing downloaded? Save it another way</button>}
        </footer>
      </div>
      {hold && (
        <div role="region" aria-label="Your picture" className="absolute inset-0 z-10 flex flex-col bg-butter px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(.75rem,env(safe-area-inset-top))]">
          <div className="flex items-start justify-between gap-4">
            <p tabIndex={-1} ref={(el) => el?.focus()} className="max-w-[44ch] text-lg leading-snug outline-none">
              <strong className="font-semibold">{matchMedia('(pointer: coarse)').matches ? 'Press and hold the picture, then save it.' : 'Right-click the picture, then save it.'}</strong>
              {insideApp() ? ' No menu? This app blocks saving. Open Brewsome in Chrome or Safari from the three dots at the top.' : inAlbum ? ' It is in your album here too, so you can always come back for it.' : ' We could not keep a copy here, so save it before you close this.'}
            </p>
            <button type="button" className="round" aria-label="Back to your postcard" onClick={() => setHold('')}><X size={20} /></button>
          </div>
          <div className="mt-3 grid min-h-0 flex-1 place-items-center"><img src={hold} alt="Your finished postcard" className="max-h-full min-h-0 max-w-full rounded-lg shadow-xl shadow-ink/25 [-webkit-touch-callout:default]" /></div>
        </div>
      )}
    </dialog>
  )
}
