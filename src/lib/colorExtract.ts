// ===== 主题色提取（中位切分法 Median Cut）=====
import type { ColorPalette } from '../types'

interface RGB { r: number; g: number; b: number }

const MAX_SIZE = 100 // 缩放上限，加速处理

/** 将图片缩放到小尺寸并取得像素数组 */
function getImagePixels(img: HTMLImageElement): RGB[] {
  const ratio = Math.min(MAX_SIZE / img.naturalWidth, MAX_SIZE / img.naturalHeight, 1)
  const w = Math.max(1, Math.round(img.naturalWidth * ratio))
  const h = Math.max(1, Math.round(img.naturalHeight * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)
  const pixels: RGB[] = []
  // 隔行抽样进一步加速
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a < 125) continue // 跳过透明像素
    pixels.push({ r: data[i], g: data[i + 1], b: data[i + 2] })
  }
  return pixels
}

function medianCut(pixels: RGB[], depth: number): RGB[] {
  if (pixels.length === 0) return []
  if (depth === 0) {
    // 取平均色
    const sum = pixels.reduce(
      (acc, p) => ({ r: acc.r + p.r, g: acc.g + p.g, b: acc.b + p.b }),
      { r: 0, g: 0, b: 0 },
    )
    return [{ r: sum.r / pixels.length, g: sum.g / pixels.length, b: sum.b / pixels.length }]
  }
  // 找最大色差通道
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0
  for (const p of pixels) {
    rMin = Math.min(rMin, p.r); rMax = Math.max(rMax, p.r)
    gMin = Math.min(gMin, p.g); gMax = Math.max(gMax, p.g)
    bMin = Math.min(bMin, p.b); bMax = Math.max(bMax, p.b)
  }
  const rRange = rMax - rMin, gRange = gMax - gMin, bRange = bMax - bMin
  let channel: keyof RGB = 'r'
  let maxRange = rRange
  if (gRange > maxRange) { channel = 'g'; maxRange = gRange }
  if (bRange > maxRange) { channel = 'b'; maxRange = bRange }
  pixels.sort((a, b) => a[channel] - b[channel])
  const mid = pixels.length >> 1
  return [...medianCut(pixels.slice(0, mid), depth - 1), ...medianCut(pixels.slice(mid), depth - 1)]
}

function toHex({ r, g, b }: RGB): string {
  const h = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

/** 计算相对亮度（用于判断文字黑白） */
export function relativeLuminance(hex: string): number {
  const c = hex.replace('#', '')
  const r = parseInt(c.slice(0, 2), 16) / 255
  const g = parseInt(c.slice(2, 4), 16) / 255
  const b = parseInt(c.slice(4, 6), 16) / 255
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** 根据背景色返回对比文字色（黑或白） */
export function contrastTextColor(bgHex: string): string {
  return relativeLuminance(bgHex) > 0.45 ? '#1a1a1a' : '#ffffff'
}

/** HSL 转换工具，用于派生加深/减淡色 */
function rgbToHsl({ r, g, b }: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      case b: h = (r - g) / d + 4; break
    }
    h /= 6
  }
  return [h, s, l]
}

function hslToRgb(h: number, s: number, l: number): RGB {
  let r: number, g: number, b: number
  if (s === 0) {
    r = g = b = l
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    r = hue2rgb(p, q, h + 1 / 3)
    g = hue2rgb(p, q, h)
    b = hue2rgb(p, q, h - 1 / 3)
  }
  return { r: r * 255, g: g * 255, b: b * 255 }
}

/** 调整亮度：factor < 1 加深，> 1 提亮 */
export function adjustLightness(hex: string, factor: number): string {
  const c = hex.replace('#', '')
  const rgb: RGB = {
    r: parseInt(c.slice(0, 2), 16),
    g: parseInt(c.slice(2, 4), 16),
    b: parseInt(c.slice(4, 6), 16),
  }
  const [h, s, l] = rgbToHsl(rgb)
  return toHex(hslToRgb(h, s, Math.min(1, Math.max(0, l * factor))))
}

/**
 * 从图片提取主题色板。返回主色 + 辅助色 + 完整候选。
 * candidateIndex 用于"换一组配色"时切换候选主色。
 */
export function extractColors(img: HTMLImageElement, candidateIndex = 0): ColorPalette {
  const pixels = getImagePixels(img)
  if (pixels.length === 0) {
    return { primary: '#888888', secondary: '#555555', palette: ['#888888', '#555555'] }
  }
  // depth=4 => 16 个色桶，按出现频次排序后去重相近色
  const buckets = medianCut(pixels, 4)

  // 计算每个代表色的像素占比（用排序后中位近似不可靠，这里用桶内距离聚类统计）
  // 简化：把每个像素归到最近的桶，统计桶大小
  const counts = new Array(buckets.length).fill(0)
  for (const p of pixels) {
    let best = 0, bestDist = Infinity
    for (let i = 0; i < buckets.length; i++) {
      const d = (p.r - buckets[i].r) ** 2 + (p.g - buckets[i].g) ** 2 + (p.b - buckets[i].b) ** 2
      if (d < bestDist) { bestDist = d; best = i }
    }
    counts[best]++
  }

  const order = buckets
    .map((color, i) => ({ color, count: counts[i] }))
    .sort((a, b) => b.count - a.count)

  const palette = order.map((o) => toHex(o.color))
  const primary = palette[Math.min(candidateIndex, palette.length - 1)] || palette[0]
  // 辅助色：取占比次高且与主色有差异的色
  let secondary = palette[1] || adjustLightness(primary, 0.7)
  if (palette.length > 1) {
    const second = order.find((o, i) => i > 0 && toHex(o.color) !== primary)
    if (second) secondary = toHex(second.color)
  }
  return { primary, secondary, palette }
}

/** 从 File 加载为 HTMLImageElement */
export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片加载失败'))
    }
    img.src = url
  })
}

/** 将颜色向白色混合：amount 越大越淡（0=原色，1=纯白） */
export function tintWithWhite(hex: string, amount: number): string {
  const c = hex.replace('#', '')
  const r = parseInt(c.slice(0, 2), 16)
  const g = parseInt(c.slice(2, 4), 16)
  const b = parseInt(c.slice(4, 6), 16)
  const mix = (v: number) => Math.round(v + (255 - v) * amount)
  const h = (n: number) => n.toString(16).padStart(2, '0')
  return `#${h(mix(r))}${h(mix(g))}${h(mix(b))}`
}
