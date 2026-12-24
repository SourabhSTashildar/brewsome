import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, Download, ImagePlus, Send, X } from 'lucide-react'
import { caption, COLORS, draw, HANDLE, loadFonts, SIZE, type Color, type Design, type Format, type Layout, type Photo } from './render'
import { useArt } from './useArt'
import { canShare, download, fileName, share } from './share'
import { keep } from './album'
import { FromField } from './FromField'
import { rememberHandle, tidyHandle } from './handle'
import { recipe } from '../recipes'
import type { Entry } from '../useSetup'

const LAYOUTS: [Layout, string][] = [['postcard', 'Postcard'], ['photo', 'Big photo'], ['print', 'No photo']]
const FORMATS: [Format, string][] = [['story', 'Story'], ['post', 'Post']]
const clamp = (n: number, a = -1, b = 1) => Math.min(b, Math.max(a, n))

function Choice<T extends string>({ legend, options, value, onChange }: { legend: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className="mt-2 flex rounded-xl bg-sand/70 p-1">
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

const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="block font-semibold">{label}{children}</label>

function remembered() {
  try {
    return JSON.parse(localStorage.getItem('brewsome.postcard') ?? '{}') as Partial<Pick<Design, 'format' | 'layout' | 'color' | 'from'>>
  } catch {
    return {}
  }
}

export function Maker({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const [design, setDesign] = useState<Design>(() => {
    const m = remembered()
    return {
      format: m.format === 'post' ? 'post' : 'story',
      layout: LAYOUTS.some(([l]) => l === m.layout) ? m.layout! : 'postcard',
      color: m.color && m.color in COLORS ? m.color : 'marigold',
      from: typeof m.from === 'string' ? m.from : '',
      title: recipe(entry.method).name, message: entry.notes?.length ? `Tasted ${entry.notes.join(', ').toLowerCase()}.` : '', beans: entry.bean,
    }
  })
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [fonts, setFonts] = useState(false)
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)
  const [cut, setCut] = useState(false)
  const [edited, setEdited] = useState<string | null>(null)
  const { art, node } = useArt(entry.method)
  const words = edited ?? caption(design, entry)
  const id = useMemo(() => `${Date.now()}`, [])
  // The finished file, ready before the tap so the share sheet can open at once.
  const file = useRef<File | null>(null)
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
    const { format, layout, color, from } = design
    try {
      localStorage.setItem('brewsome.postcard', JSON.stringify({ format, layout, color, from }))
    } catch {
      // Private browsing: it just will not remember the style.
    }
  }, [design])

  const make = () =>
    new Promise<File>((resolve, reject) => {
      if (file.current) return resolve(file.current)
      canvas.current!.toBlob((b) => (b ? resolve((file.current = new File([b], fileName(design.title), { type: 'image/jpeg' }))) : reject(new Error('empty'))), 'image/jpeg', 0.92)
    })

  useEffect(() => {
    file.current = null
    const frame = requestAnimationFrame(() => canvas.current && setCut(draw(canvas.current, { ...design, from: tidyHandle(design.from) }, entry, photo, art).cut))
    const ready = setTimeout(() => canvas.current && make().catch(() => {}), 350)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(ready)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [design, photo, art, fonts, entry])

  const load = async (f?: File) => {
    if (!f) return
    const url = URL.createObjectURL(f)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      // Phone photos are huge; keep only what the card can use.
      const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight))
      const small = document.createElement('canvas')
      small.width = Math.round(img.naturalWidth * k)
      small.height = Math.round(img.naturalHeight * k)
      small.getContext('2d')!.drawImage(img, 0, 0, small.width, small.height)
      setPhoto({ image: small, w: small.width, h: small.height, x: 0, y: 0, zoom: 1 })
      if (design.layout === 'print') set({ layout: 'postcard' })
      setStatus('')
    } catch {
      setStatus('This browser could not open that picture. Try a JPG or PNG.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  // One finger moves the photo, two fingers zoom it.
  const touches = useRef(new Map<number, { x: number; y: number }>())
  const move = (id: number, x: number, y: number) => {
    const all = touches.current
    const was = all.get(id)
    if (!was || !photo) return
    const other = [...all].find(([k]) => k !== id)?.[1]
    const box = canvas.current!.getBoundingClientRect()
    all.set(id, { x, y })
    if (other) {
      const k = Math.hypot(x - other.x, y - other.y) / Math.max(1, Math.hypot(was.x - other.x, was.y - other.y))
      setPhoto((p) => p && { ...p, zoom: clamp(p.zoom * k, 1, 4) })
    } else {
      setPhoto((p) => p && { ...p, x: clamp(p.x + ((x - was.x) / box.width) * (2.4 / p.zoom)), y: clamp(p.y + ((y - was.y) / box.width) * (2.4 / p.zoom)) })
    }
  }

  const [w, h] = SIZE[design.format]
  const remember = (f: File) => {
    rememberHandle(tidyHandle(design.from))
    return keep({ id, blob: f, title: design.title.trim() || recipe(entry.method).name, date: new Date().toISOString(), caption: words, width: w, height: h }).then(() => true, () => false)
  }

  const send = async () => {
    try {
      const f = file.current ?? (await make())
      if (!canShare(f)) return save()
      if ((await share(f, words)) === 'cancelled') return
      const kept = await remember(f)
      setStatus(`Sent${kept ? ', and kept in your album' : ''}. Your caption is copied, with ${HANDLE} in it.`)
    } catch {
      setStatus('Sharing did not open. Save the picture instead, then add it in Instagram.')
    }
  }
  const save = async () => {
    try {
      const f = await make()
      download(f, f.name)
      navigator.clipboard?.writeText(words).catch(() => {})
      const kept = await remember(f)
      setStatus(`Saved${kept ? ', and kept in your album' : ''}. Your caption is copied too.`)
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
  const noPhoto = design.layout === 'print'

  return (
    <dialog
      ref={dialog}
      aria-label="Make a postcard"
      onCancel={(e) => {
        // The file picker's own cancel event bubbles up here too.
        if (e.target !== dialog.current) return
        e.preventDefault()
        onClose()
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-milk text-ink"
    >
      {node}
      <div className="flex h-full flex-col wide:grid wide:grid-cols-[1fr_1.4fr] wide:grid-rows-[auto_minmax(0,1fr)_auto] lg:grid-cols-[1fr_30rem]">
        <header className="flex items-center justify-between gap-4 px-5 pb-2 pt-[max(.75rem,env(safe-area-inset-top))] short:pb-1 short:pt-1 wide:col-start-2 lg:px-8 lg:pt-6">
          <h2 tabIndex={-1} className="outline-none text-3xl lg:text-4xl">Your postcard</h2>
          <button type="button" className="round" aria-label="Close" onClick={onClose}><X size={20} /></button>
        </header>

        <div className="grid h-[38dvh] shrink-0 place-items-center bg-sand/70 p-3 wide:col-start-1 wide:row-span-3 wide:row-start-1 wide:h-full lg:p-10">
          <canvas
            ref={canvas}
            width={w}
            height={h}
            role="img"
            aria-label={`Preview: ${design.title}, ${recipe(entry.method).name} recipe on a ${design.format === 'story' ? 'story' : 'post'} sized card`}
            onPointerDown={(e) => {
              if (!photo) return
              e.currentTarget.setPointerCapture(e.pointerId)
              touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
            }}
            onPointerMove={(e) => move(e.pointerId, e.clientX, e.clientY)}
            onPointerUp={(e) => touches.current.delete(e.pointerId)}
            onPointerCancel={(e) => touches.current.delete(e.pointerId)}
            className={`max-h-[calc(38dvh-1.5rem)] max-w-full wide:max-h-[calc(100dvh-1.5rem)] rounded-lg shadow-xl shadow-ink/25 lg:max-h-[calc(100dvh-5rem)] ${photo && !noPhoto ? 'cursor-move touch-none' : ''}`}
          />
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 wide:col-start-2 lg:px-8">
          <div>
            <input ref={picker} type="file" accept="image/*" className="hidden" onChange={(e) => { load(e.target.files?.[0]); e.target.value = '' }} />
            <button type="button" className="btn btn-line w-full" onClick={() => picker.current!.click()}><ImagePlus size={19} /> {photo ? 'Change the photo' : 'Add your photo'}</button>
            {photo && !noPhoto ? (
              <label className="mt-3 flex items-center gap-4 font-semibold">
                Zoom
                <input type="range" className="slider" min={1} max={4} step={0.02} value={photo.zoom} onChange={(e) => setPhoto({ ...photo, zoom: Number(e.target.value) })} />
              </label>
            ) : null}
            <p className="mt-2 text-[.95rem]">{photo && !noPhoto ? 'Drag the photo on the card to move it.' : 'It never leaves your phone or computer. We do not see it or store it.'}</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
            <Choice legend="Size" options={FORMATS} value={design.format} onChange={(format) => set({ format })} />
            <Choice legend="Style" options={LAYOUTS} value={design.layout} onChange={(layout) => set({ layout })} />
          </div>

          <fieldset>
            <legend className="font-semibold">Colour</legend>
            <div className="mt-2 flex gap-3">
              {(Object.keys(COLORS) as Color[]).map((k) => (
                <label key={k} title={COLORS[k].name} className="cursor-pointer rounded-full has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-coffee">
                  <input type="radio" name="colour" className="sr-only" aria-label={COLORS[k].name} checked={k === design.color} onChange={() => set({ color: k })} />
                  <span className={`grid size-11 place-items-center rounded-full ${k === design.color ? 'ring-2 ring-ink ring-offset-2 ring-offset-milk' : ''}`} style={{ background: COLORS[k].bg, color: COLORS[k].ink }}>{k === design.color && <Check size={18} />}</span>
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
        </div>

        <footer className="border-t border-ink/15 px-5 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 wide:col-start-2 lg:px-8 lg:pb-6">
          <p role="status" className={`mb-2.5 ${status ? '' : 'short:hidden'} text-[.95rem] leading-snug`}>{status || (design.format === 'story' ? `Add the Mention sticker for ${HANDLE} to your story and we will see it.` : `We copy the caption for you. Paste it in Instagram and ${HANDLE} is tagged.`)}</p>
          <div className="flex gap-3 [&>.btn]:!px-3">
            {shareable && <button type="button" className="btn btn-ink flex-1" onClick={send}><Send size={18} /> Share</button>}
            <button type="button" className={`btn flex-1 ${shareable ? 'btn-line' : 'btn-ink'}`} onClick={save}><Download size={18} /> Save picture</button>
          </div>
        </footer>
      </div>
    </dialog>
  )
}
