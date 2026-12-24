/**
 * Turns the user's NameMC Minecraft skin screenshot into a styled portrait asset.
 * Usage: node scripts/process_skin.mjs [path-to-skin-screenshot.png]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INPUT = process.argv[2]
if (!INPUT) {
  console.error('用法: node scripts/process_skin.mjs <你的皮肤截图路径.png>')
  process.exit(1)
}
const OUTPUT = path.join(ROOT, 'public', 'images', 'portrait.png')

const W = 1000
const H = 1200
const BG = [8, 10, 12]
const LIME = [166, 226, 46]
const CYAN = [94, 214, 200]
const src = PNG.sync.read(fs.readFileSync(INPUT))
const out = new PNG({ width: W, height: H })

const set = (x, y, c, a = 1) => {
  x = Math.round(x); y = Math.round(y)
  if (x < 0 || x >= W || y < 0 || y >= H) return
  const i = (y * W + x) * 4
  out.data[i] = out.data[i] * (1 - a) + c[0] * a
  out.data[i + 1] = out.data[i + 1] * (1 - a) + c[1] * a
  out.data[i + 2] = out.data[i + 2] * (1 - a) + c[2] * a
  out.data[i + 3] = 255
}
const rect = (x, y, w, h, c, a = 1) => {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, c, a)
}
const frame = (x, y, w, h, c, a = 1, t = 2) => {
  rect(x, y, w, t, c, a); rect(x, y + h - t, w, t, c, a)
  rect(x, y, t, h, c, a); rect(x + w - t, y, t, h, c, a)
}
const glow = (cx, cy, r, c, strength) => {
  for (let y = Math.max(0, cy - r); y < Math.min(H, cy + r); y++) {
    for (let x = Math.max(0, cx - r); x < Math.min(W, cx + r); x++) {
      const d = Math.hypot(x - cx, y - cy)
      if (d < r) set(x, y, c, (1 - d / r) ** 2 * strength)
    }
  }
}

// 1. Dark background + fine grid + ambient light behind the character
rect(0, 0, W, H, BG)
for (let x = 0; x < W; x += 40) rect(x, 0, 1, H, [255, 255, 255], 0.028)
for (let y = 0; y < H; y += 40) rect(0, y, W, 1, [255, 255, 255], 0.028)
glow(500, 560, 380, CYAN, 0.16)
glow(540, 780, 260, LIME, 0.07)

// 2. Composite the Minecraft skin, removing the NameMC checkerboard background
const checker = [[34, 37, 41], [30, 32, 36]]
const isBg = (r, g, b) => checker.some(([cr, cg, cb]) =>
  Math.abs(r - cr) <= 4 && Math.abs(g - cg) <= 4 && Math.abs(b - cb) <= 4
)
const scale = 2
const ox = Math.round((W - src.width * scale) / 2)
const oy = Math.round((H - src.height * scale) / 2) - 40

for (let y = 0; y < src.height; y++) {
  for (let x = 0; x < src.width; x++) {
    const i = (y * src.width + x) * 4
    const r = src.data[i], g = src.data[i + 1], b = src.data[i + 2]
    if (isBg(r, g, b)) continue
    const px = ox + x * scale
    const py = oy + y * scale
    rect(px, py, scale, scale, [r, g, b])
  }
}

// 3. Subtle scanline pass over the character area
for (let y = oy; y < oy + src.height * scale; y += 8) {
  rect(ox, y, src.width * scale, 1, BG, 0.09)
}

// 4. Voxel platform + technical HUD accents
const baseY = oy + src.height * scale - 12
const blocks = [
  [0, [24, 34, 30]], [1, [30, 44, 34]], [2, [40, 60, 38]],
  [3, [64, 102, 48]], [4, [70, 110, 48]], [5, [40, 60, 38]],
  [6, [30, 44, 34]], [7, [24, 34, 30]],
]
for (let k = 0; k < 3; k++) {
  for (let i = 0; i < blocks.length; i++) {
    const bx = 240 + i * 65 + (k % 2) * 8
    const by = baseY + k * 14
    rect(bx, by, 60, 12, blocks[i][1], 0.85 - k * 0.18)
    rect(bx, by, 60, 2, LIME, 0.35 - k * 0.1)
  }
}

// HUD frame & coordinate ticks
frame(36, 36, 44, 44, LIME, 0.75)
rect(48, 48, 12, 12, LIME, 0.9)
frame(W - 80, 36, 44, 44, [220, 230, 220], 0.25)
for (let y = 120; y < 1080; y += 24) {
  rect(W - 40, y, y % 120 === 0 ? 16 : 7, 2, [210, 225, 215], 0.25)
}
for (let i = 0; i < 26; i++) {
  const x = 70 + (i * 97) % 860
  const y = 90 + (i * 173) % 1000
  if (x > ox - 40 && x < ox + src.width * scale + 40 && y > oy && y < oy + src.height * scale) continue
  rect(x, y, i % 5 === 0 ? 8 : 4, i % 5 === 0 ? 8 : 4, i % 4 === 0 ? LIME : CYAN, 0.25 + (i % 3) * 0.12)
}
rect(36, H - 56, 140, 2, LIME, 0.6)

fs.writeFileSync(OUTPUT, PNG.sync.write(out))
console.log('portrait written:', OUTPUT, `${src.width}x${src.height} -> ${W}x${H}`)
