import { Download, Share } from 'lucide-react'
import { SectionHead } from './SectionHead'
import { install, useInstall } from '../install'

/** Hidden once it is installed. */
export function Install() {
  const state = useInstall()
  if (state === 'installed') return null
  return (
    <section id="install" className="bg-sand py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 sm:px-8 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <SectionHead title="Keep it by the kettle" sub="Install Brewsome and it opens like any other app, full screen. The guides, timer and postcards work without internet." />
        <div className="text-lg leading-relaxed">
          {state === 'ready' && <button type="button" className="btn btn-ink !min-h-14 text-lg" onClick={install}><Download size={20} /> Install the app</button>}
          {state === 'ios' && <p>Tap <strong className="font-semibold">Share</strong> <Share size={19} className="inline align-[-.15em]" aria-hidden="true" /> in your browser, then <strong className="font-semibold">Add to Home Screen</strong>. It also keeps your postcards safe: Safari can clear a website's data if you don't visit for a week.</p>}
          {state === 'mac-safari' && <p>In Safari's menu bar, choose <strong className="font-semibold">File</strong>, then <strong className="font-semibold">Add to Dock</strong>.</p>}
          {state === 'manual' && <p>Open your browser's menu and choose <strong className="font-semibold">Install</strong> or <strong className="font-semibold">Add to Home screen</strong>. Firefox on a computer cannot install websites; Chrome, Edge, Brave and Safari can.</p>}
        </div>
      </div>
    </section>
  )
}
