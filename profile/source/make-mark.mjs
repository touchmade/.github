// Draws the organization's avatar and the wordmark from the kit's own mark.
// Run: node profile/source/make-mark.mjs <path to the touchmade checkout>
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const kitFolder = process.argv[2]
const markSource = await readFile(
  `${kitFolder}/packages/ui/src/icons/brand-mark.tsx`,
  'utf8',
)

function readShape(name) {
  const afterName = markSource.split(`const ${name} =`)[1]

  return afterName.split("'")[1]
}

const pressedKey = readShape('PRESSED_KEY')
const letters = readShape('LETTERS')
const letterO = readShape('LETTER_O')

function drawKey(fill, down) {
  return `<g transform="translate(0 ${down})" fill="${fill}">
    <path d="${pressedKey}" stroke="${fill}" stroke-width="12" stroke-linejoin="round"/>
    <circle cx="69" cy="31" r="23"/>
  </g>`
}

function drawWordmark(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-924 -700 6085 712" width="410" height="48">
  <g transform="translate(-990.7 -766.7) scale(8.333)">${drawKey(color, 0)}</g>
  <path d="${letters}" fill="${color}"/>
  <path d="${letterO}" fill="none" stroke="${color}" stroke-width="104"/>
</svg>
`
}

// The side of the key, one thin slice under the other.
const sideSlices = []

for (const step of Array(24).keys()) {
  const down = 6 - step * 0.25
  const slice = drawKey('url(#side)', down)

  sideSlices.push(slice)
}

const avatar = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024">
  <defs>
    <radialGradient id="glow" cx="50%" cy="58%" r="58%">
      <stop offset="0" stop-color="#3b5cf0"/>
      <stop offset="0.55" stop-color="#1b2a78"/>
      <stop offset="1" stop-color="#08090c"/>
    </radialGradient>
    <linearGradient id="face" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#dfe4fb"/>
    </linearGradient>
    <linearGradient id="side" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
      <stop offset="0.3" stop-color="#8b9be6"/>
      <stop offset="1" stop-color="#4a5cb8"/>
    </linearGradient>
    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="3.5"/>
    </filter>
  </defs>
  <rect width="100" height="100" fill="url(#glow)"/>
  <g transform="translate(50 48.5) scale(0.7) translate(-50 -50)">
    <g filter="url(#shadow)" opacity="0.6">${drawKey('#02030a', 12)}</g>
    ${sideSlices.join('')}
    ${drawKey('url(#face)', 0)}
  </g>
</svg>`

const lightWordmark = drawWordmark('#0b0b0d')
const darkWordmark = drawWordmark('#f5f5f7')

await writeFile(new URL('avatar.svg', import.meta.url), avatar)
await writeFile(new URL('../wordmark-light.svg', import.meta.url), lightWordmark)
await writeFile(new URL('../wordmark-dark.svg', import.meta.url), darkWordmark)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
const avatarPicture = new URL('avatar.png', import.meta.url).pathname

await page.setContent(`<body style="margin:0">${avatar}</body>`)
await page.screenshot({ path: avatarPicture })
await browser.close()
