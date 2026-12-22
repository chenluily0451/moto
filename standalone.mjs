// Inline the Vite entry so a downloaded copy works without a server.
import { readFile, writeFile } from 'node:fs/promises'
const revision = process.env.CF_PAGES_COMMIT_SHA
if (revision && /^[0-9a-f]{40}$/i.test(revision)) {
  await writeFile('dist/version.txt', revision + '\n')
}

const html = await readFile('dist/index.html', 'utf8')
const script = html.match(/<script[^>]* src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link[^>]* href="([^"]+\.css)"[^>]*>/)
let js = await readFile('dist' + script[1], 'utf8')
for (const path of new Set(js.match(/\/assets\/[A-Za-z0-9_-]+\.jpg/g))) {
  const data = await readFile('dist' + path, 'base64')
  js = js.replaceAll(path, 'data:image/jpeg;base64,' + data)
}
const license = await readFile('public/three-LICENSE.txt', 'utf8')
const css = await readFile('dist' + style[1], 'utf8')
await writeFile(
  'dist/moto-rush.html',
  html
    .replace('</head>', '<!-- Three.js\n' + license + '-->\n</head>')
    .replace(script[0], () => '<script type="module">' + js + '</script>')
    .replace(style[0], () => '<style>' + css + '</style>'),
)
