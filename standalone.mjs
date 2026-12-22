// Inline the Vite entry so a downloaded copy works without a server.
import { readFile, writeFile } from 'node:fs/promises'
const html = await readFile('dist/index.html', 'utf8')
const script = html.match(/<script[^>]* src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link[^>]* href="([^"]+\.css)"[^>]*>/)
const js = await readFile('dist' + script[1], 'utf8')
const css = await readFile('dist' + style[1], 'utf8')
await writeFile(
  'dist/moto-rush.html',
  html
    .replace(script[0], () => '<script type="module">' + js + '</script>')
    .replace(style[0], () => '<style>' + css + '</style>'),
)
