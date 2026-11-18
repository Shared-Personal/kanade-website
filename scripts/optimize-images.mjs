// Converts original images in assets-src/ into optimized .webp files in public/.
//
// assets-src/ mirrors public/ exactly, so an original and its webp share a path:
//   assets-src/media/events/<event>/banner.jpg  ->  public/media/events/<event>/banner.webp
//
// Originals stay in git but are never deployed (Vite only copies public/).
//
// Usage:
//   npm run optimize-images                     convert new or changed originals
//   npm run optimize-images -- --force          re-encode everything
//   npm run optimize-images -- media/events     only paths containing this text

import { mkdir, stat } from 'node:fs/promises'
import { resolve, dirname, join, extname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { glob } from 'glob'
import sharp from 'sharp'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const SRC = join(ROOT, 'assets-src')
const OUT = join(ROOT, 'public')

const IMAGE_EXTS = '{jpg,jpeg,png,JPG,JPEG,PNG}'

// Folders not listed here (e.g. logos/) are archive-only and are never converted.
const TARGETS = [
  { pattern: `backgrounds/*.${IMAGE_EXTS}`, maxWidth: 1920, quality: 80 },
  { pattern: `media/members/**/*.${IMAGE_EXTS}`, maxWidth: 1200, quality: 82 },
  { pattern: `media/events/**/*.${IMAGE_EXTS}`, maxWidth: 1600, quality: 82 },
]

const args = process.argv.slice(2)
const force = args.includes('--force')
// Used by `prebuild`: CI checkouts give every file the same mtime, so the
// up-to-date check is meaningless there, and the committed .webp files are already final.
const skipInCi = args.includes('--skip-in-ci')
const inCi = Boolean(process.env.CI || process.env.CF_PAGES)
const filter = args.find(a => !a.startsWith('--'))?.replaceAll('\\', '/')

const fmtKB = (bytes) => `${(bytes / 1024).toFixed(0)}K`
const toPosix = (p) => p.replaceAll('\\', '/')

async function mtimeOrZero(path) {
  try {
    return (await stat(path)).mtimeMs
  } catch {
    return 0
  }
}

async function convert(srcAbs, maxWidth, quality) {
  const rel = relative(SRC, srcAbs)
  const dstAbs = join(OUT, rel.slice(0, -extname(rel).length) + '.webp')
  const relPosix = toPosix(rel)

  const srcStat = await stat(srcAbs)
  if (!force && (await mtimeOrZero(dstAbs)) >= srcStat.mtimeMs) {
    return 'skipped'
  }

  await mkdir(dirname(dstAbs), { recursive: true })
  const image = sharp(srcAbs)
  const meta = await image.metadata()
  const pipeline = image.rotate()
  if (meta.width && meta.width > maxWidth) {
    pipeline.resize({ width: maxWidth, withoutEnlargement: true })
  }
  await pipeline.webp({ quality, effort: 6 }).toFile(dstAbs)

  const dstStat = await stat(dstAbs)
  const savings = ((1 - dstStat.size / srcStat.size) * 100).toFixed(0)
  console.log(`  ${relPosix}  ${fmtKB(srcStat.size)} -> public/${toPosix(relative(OUT, dstAbs))} ${fmtKB(dstStat.size)}  (-${savings}%)`)
  return 'converted'
}

async function main() {
  if (skipInCi && inCi) {
    console.log('optimize-images: CI detected, skipping (committed .webp files are used as-is).')
    return
  }
  console.log(`Optimizing assets-src/ -> public/${force ? '  (--force)' : ''}${filter ? `  (filter: ${filter})` : ''}\n`)
  let converted = 0
  let skipped = 0
  let failed = 0

  for (const { pattern, maxWidth, quality } of TARGETS) {
    let files = await glob(pattern, { cwd: SRC, absolute: true, nodir: true })
    if (filter) files = files.filter(f => toPosix(relative(SRC, f)).includes(filter))
    if (files.length === 0) continue

    console.log(`[${pattern}]  (${files.length} files, maxW=${maxWidth}, q=${quality})`)
    for (const f of files.sort()) {
      try {
        const result = await convert(f, maxWidth, quality)
        if (result === 'converted') converted++
        else skipped++
      } catch (e) {
        failed++
        console.warn(`  ! ${toPosix(relative(SRC, f))} — ${e.message}`)
      }
    }
    console.log()
  }

  console.log(`Done. ${converted} converted, ${skipped} already up to date${failed ? `, ${failed} failed` : ''}.`)
  if (skipped && !force) console.log('Use --force to re-encode up-to-date images.')
  if (failed) process.exit(1)
}

main().catch(e => {
  console.error(e)
  process.exit(1)
})
