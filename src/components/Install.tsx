import { useBack } from '../useBack'
import { Scene } from './Scene'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, Ellipsis, EllipsisVertical, ExternalLink, Plus, Share, SquarePlus, X } from 'lucide-react'
import { SectionHead } from './SectionHead'
import { install, place, useInstall, type Place } from '../install'

type Step = [icon: typeof Share, text: ReactNode]
const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold">{children}</strong>
const STEPS: Record<Place, { intro: string; steps: Step[] }> = {
  ios: { intro: 'iPhones and iPads only let you do this part yourself. It takes three taps.', steps: [
    [Share, <>Tap <B>Share</B>, next to the web address. If you do not see it, tap the <B>three dots</B> first.</>],
    [SquarePlus, <>Scroll down and tap <B>Add to Home Screen</B>.</>],
    [Check, <>Tap <B>Add</B>. Brewsome is now next to your other apps.</>],
  ] },
  'ios-inside': { intro: 'You are inside another app, which cannot add things to your Home Screen. Open Brewsome in Safari first.', steps: [
    [Ellipsis, <>Tap the <B>three dots</B> at the top of the screen.</>],
    [ExternalLink, <>Tap <B>Open in browser</B>.</>],
    [Plus, <>Tap <B>Add to Home Screen</B> again there.</>],
  ] },
  android: { intro: 'Your browser wants you to do this from its menu.', steps: [
    [EllipsisVertical, <>Open the browser's <B>menu</B>, the three dots or lines.</>],
    [SquarePlus, <>Tap <B>Add to Home screen</B> or <B>Install app</B>.</>],
    [Check, <>Tap <B>Add</B> or <B>Install</B>.</>],
  ] },
  'android-inside': { intro: 'You are inside another app, which cannot add things to your Home Screen. Open Brewsome in Chrome and tap the button again there.', steps: [] },
  'mac-safari': { intro: 'Safari keeps this in its own menu.', steps: [
    [Share, <>In the menu bar at the top of the screen, click <B>File</B>.</>],
    [SquarePlus, <>Click <B>Add to Dock</B>, then <B>Add</B>.</>],
  ] },
  firefox: { intro: 'Firefox cannot do this for us here. Open Brewsome in Chrome, Edge or Safari and use the same button.', steps: [] },
  computer: { intro: 'Your browser wants you to do this yourself.', steps: [
    [EllipsisVertical, <>Open the browser's <B>menu</B>, at the top right.</>],
    [SquarePlus, <>Choose <B>Install Brewsome</B>. It may be under <B>Save and share</B> or <B>Apps</B>.</>],
  ] },
}

function Steps({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const state = useInstall()
  const [copied, setCopied] = useState('')
  const where = place()
  const { intro, steps } = STEPS[where]
  const url = `${location.origin}${location.pathname}`
  useBack(onClose)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  // The browser can make its offer while this is open, and then there is nothing left to explain.
  const now = state === 'ready'
  useEffect(() => {
    if (state === 'installed') onClose()
  })
  const copy = () => navigator.clipboard.writeText(url).then(() => setCopied('Link copied'), () => setCopied(url))
  return (
    <dialog ref={ref} aria-label="Add Brewsome to your Home Screen" onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => e.target === ref.current && onClose()} className="m-auto mb-0 max-h-dvh w-full max-w-lg overflow-y-auto rounded-t-3xl bg-milk text-ink backdrop:!bg-ink/50 sm:mb-auto sm:rounded-3xl">
      <div className="p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-3xl sm:text-4xl">{now ? 'Ready to add' : where.endsWith('inside') || where === 'firefox' ? 'One step first' : 'Add it in a few taps'}</h2>
          <button type="button" className="round" aria-label="Close" onClick={onClose}><X size={19} /></button>
        </div>
        {now ? (
          <button type="button" className="btn btn-ink mt-6 w-full !min-h-14 text-lg" onClick={() => install().then((r) => r !== 'steps' && onClose())}><SquarePlus size={20} /> Add it now</button>
        ) : (
          <>
            <p className="mt-3 text-lg leading-snug">{intro}</p>
            <ol className="mt-5 space-y-4">
              {steps.map(([Icon, text], i) => (
                <li key={i} className="flex items-center gap-4 text-lg leading-snug">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-marigold"><Icon size={23} aria-hidden="true" /></span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
            {where === 'android-inside' && <a className="btn btn-ink mt-6 w-full !min-h-14 text-lg" href={`intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`}><ExternalLink size={19} /> Open in Chrome</a>}
            {(where.endsWith('inside') || where === 'firefox') && <button type="button" className="btn btn-line mt-4 w-full" onClick={copy}><Copy size={18} /> <span aria-live="polite" className="min-w-0 break-all">{copied || 'Copy the link instead'}</span></button>}
          </>
        )}
      </div>
    </dialog>
  )
}

/** One button that adds Brewsome, or shows how when the browser will not allow it. */
export function AddButton({ className, children }: { className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const state = useInstall()
  if (state === 'installed') return null
  return (
    <>
      <button type="button" className={className} onClick={() => install().then((r) => r === 'steps' && setOpen(true))}>{children}</button>
      {open && <Steps onClose={() => setOpen(false)} />}
    </>
  )
}

/** Hidden once it is installed. */
export function Install() {
  const state = useInstall()
  if (state === 'installed') return null
  const phone = /ios|android/.test(place())
  return (
    <section id="install" className="relative isolate bg-[#cfe3f6] py-20 sm:py-28">
      <Scene kind="sky" />
      <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 sm:px-8 min-[56rem]:grid-cols-[1.3fr_1fr] min-[56rem]:gap-20">
        <SectionHead title="Keep it by the kettle" sub="Brewsome opens like any other app, full screen, and the guides, timer and postcards work without internet." />
        <div>
          <AddButton className="btn btn-ink !min-h-16 w-full text-lg sm:w-auto sm:!px-8"><SquarePlus size={21} /> {phone ? 'Add to Home Screen' : 'Add to this computer'}</AddButton>
          <p className="mt-3">Free, and no app store needed.</p>
        </div>
      </div>
    </section>
  )
}
