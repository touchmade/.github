// Films the front page's real controls in five brand colors.
// Run: node profile/source/make-hero.mjs <path to the touchmade checkout>
// Needs the built website (apps/preview/dist) and img2webp.
import { execFileSync } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const kitFolder = resolve(process.argv[2])
const { openBuiltSite } = await import(
  `${kitFolder}/apps/preview/built-site/open-built-site.mjs`
)

const framesFolder = fileURLToPath(new URL('frames/', import.meta.url))
const COLORS = ['Blue', 'Violet', 'Green', 'Orange', 'Pink']

// Only the dark stage stays, so its round corners are see-through.
const STAGE_ONLY = `
  html, body, body * { background-color: transparent; }
  body * { visibility: hidden !important; }
  #front-bench, #front-bench * { visibility: visible !important; }
  #front-bench { background: #08090c !important; box-shadow: inset 0 0 0 1px #ffffff2e !important; }
`

const SIZES = [
  { name: 'hero', width: 1440, height: 900 },
  { name: 'hero-phone', width: 720, height: 1400 },
]

await mkdir(framesFolder, { recursive: true })

const site = await openBuiltSite(`${kitFolder}/apps/preview/dist`)

for (const size of SIZES) {
  const page = await site.browser.newPage({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 1.25,
  })

  await page.goto(site.address)
  await page.waitForTimeout(4000)

  const frames = []

  for (const color of COLORS) {
    await page.getByLabel(color, { exact: true }).click()
    await page.mouse.move(0, 0)
    await page.waitForTimeout(1500)

    const stageOnly = await page.addStyleTag({ content: STAGE_ONLY })
    const frame = `${framesFolder}${size.name}-${color}.png`

    await page.locator('#front-bench').screenshot({ path: frame, omitBackground: true })
    await stageOnly.evaluate(function removeStyle(styleTag) {
      styleTag.remove()
    })
    frames.push(frame)
  }

  const animation = fileURLToPath(new URL(`../${size.name}.webp`, import.meta.url))

  execFileSync('img2webp', ['-loop', '0', '-lossy', '-q', '82', '-d', '1800', ...frames, '-o', animation])
  await page.close()
}

await site.close()
await rm(framesFolder, { recursive: true })
