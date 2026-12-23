// Finished postcards, kept in this browser's own database. Nothing here is ever uploaded.
export type Kept = { id: string; blob: Blob; title: string; date: string; caption: string; width: number; height: number }

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('brewsome', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('postcards', { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

async function run<T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('postcards', mode)
      const req = act(tx.objectStore('postcards'))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export const changed = 'brewsome:album'
const tell = () => dispatchEvent(new Event(changed))

// Stored as plain bytes: Safari refuses Blobs in private windows.
type Row = Omit<Kept, 'blob'> & { bytes: ArrayBuffer }
export const list = () =>
  run<Row[]>('readonly', (s) => s.getAll()).then(
    (all) => all.sort((a, b) => b.date.localeCompare(a.date)).map(({ bytes, ...k }): Kept => ({ ...k, blob: new Blob([bytes], { type: 'image/jpeg' }) })),
    () => [],
  )
export async function keep({ blob, ...k }: Kept) {
  const row: Row = { ...k, bytes: await blob.arrayBuffer() }
  await run('readwrite', (s) => s.put(row))
  tell()
}
export const drop = (id: string) => run('readwrite', (s) => s.delete(id)).then(tell)
