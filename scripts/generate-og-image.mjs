// Generates the 1200×630 default share image (og:image / twitter:image).
// Run with: npm run og-image   (re-run only when the logo or background changes)

import { mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public/og/default.jpg')
const WIDTH = 1200
const HEIGHT = 630

const background = await sharp(join(ROOT, 'assets-src/backgrounds/bg1.jpg'))
  .resize(WIDTH, HEIGHT, { fit: 'cover' })
  .blur(6)
  .toBuffer()

const veil = Buffer.from(
  `<svg width="${WIDTH}" height="${HEIGHT}"><rect width="100%" height="100%" fill="#8e7fa6" fill-opacity="0.7"/></svg>`,
)

const logo = await sharp(join(ROOT, 'public/logos/titlelogo.png')).resize({ width: 900 }).toBuffer()

await mkdir(dirname(OUT), { recursive: true })
await sharp(background)
  .composite([{ input: veil }, { input: logo, gravity: 'center' }])
  .jpeg({ quality: 85, mozjpeg: true })
  .toFile(OUT)

console.log(`Wrote ${OUT}`)
