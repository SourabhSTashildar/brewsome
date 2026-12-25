export const canShare = (file: File) => !!navigator.canShare?.({ files: [file] })

/** Copies the caption and opens the share sheet. Must be called straight from a tap. */
export async function share(file: File, caption: string): Promise<'shared' | 'cancelled'> {
  // Copy first: the sheet uses up the tap, and Android's Chrome then asks to see the clipboard.
  // A short wait only: Safari opens the sheet while the tap is still fresh.
  await Promise.race([navigator.clipboard?.writeText(caption).catch(() => {}), new Promise((r) => setTimeout(r, 300))])
  try {
    // Some Instagram versions only offer Story when the title is present and empty.
    await navigator.share({ files: [file], title: '' })
    return 'shared'
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled'
    throw e
  }
}

export function download(file: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = name
  // Some Android browsers ignore a link that is not on the page.
  a.hidden = true
  document.body.append(a)
  a.click()
  a.remove()
  // Phones may ask where to save, or ask permission, first. The file has to outlive that.
  setTimeout(() => URL.revokeObjectURL(a.href), 10 * 60_000)
}

export const fileName = (title: string) => `brewsome-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'postcard'}.jpg`
