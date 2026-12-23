// Last build step: puts the first screen into index.html, then writes the offline worker.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { build } from 'vite'

const out = 'node_modules/.prerender'
await build({ logLevel: 'warn', build: { ssr: 'src/prerender.tsx', outDir: out, emptyOutDir: true, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'prerender.mjs' } } } })
const { html } = await import(`../${out}/prerender.mjs`)
rmSync(out, { recursive: true, force: true })

// Both fonts of the first screen, so its text is painted once and does not shift when they arrive.
const fonts = readdirSync('dist').filter((f) => /^(gloock|hanken-grotesk)-latin-(400|wght).*woff2$/.test(f))
let page = readFileSync('dist/index.html', 'utf8')
page = page
  .replace('<div id="root"></div>', () => `<div id="root">${html()}</div>`)
  .replace('</title>', `</title>${fonts.map((f) => `\n    <link rel="preload" href="./${f}" as="font" type="font/woff2" crossorigin />`).join('')}`)
writeFileSync('dist/index.html', page)

// Link previews and install screenshots are never shown inside the app.
const files = readdirSync('dist').filter((f) => !/^(sw\.js|share\.png|shot-.*|\..*)$/.test(f))
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(readFileSync(`dist/${f}`))
writeFileSync('dist/sw.js', readFileSync('scripts/sw.template.js', 'utf8')
  .replace('__HASH__', hash.digest('hex').slice(0, 10))
  .replace('__FILES__', JSON.stringify(files.map((f) => (f === 'index.html' ? './' : `./${f}`)))))
console.log(`first screen written, ${files.length} files kept offline`)
