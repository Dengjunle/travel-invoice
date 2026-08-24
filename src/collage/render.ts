// ===== 拼图导出渲染：Canvas 绘制 + 导出 / 复制 =====
import type {
  CellFill,
  CollageMode,
  CollagePhoto,
  CollageStyle,
  CollageWatermark,
  ExportQuality,
  StitchDirection,
} from './types'
import { DESIGN_LONG_EDGE, MAX_EXPORT_EDGE, STITCH_DESIGN_BASE } from './types'
import type { LayoutDef } from './layouts'
import {
  bgCoverRect,
  coverRect,
  layoutCellRects,
  layoutDesignSize,
  stitchGeometry,
  type Rect,
} from './geometry'

export interface CollageSnapshot {
  mode: CollageMode
  layout: LayoutDef
  ratio: string
  customW: number
  customH: number
  cells: (CellFill | null)[]
  photoMap: Record<string, CollagePhoto>
  stitchPhotos: CollagePhoto[]
  stitchDirection: StitchDirection
  style: CollageStyle
  watermark: CollageWatermark
}

const imgCache = new Map<string, HTMLImageElement>()

function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = imgCache.get(url)
  if (cached?.complete && cached.naturalWidth > 0) return Promise.resolve(cached)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      imgCache.set(url, img)
      resolve(img)
    }
    img.onerror = () => reject(new Error(`图片加载失败: ${url}`))
    img.src = url
  })
}

function roundRectPath(ctx: CanvasRenderingContext2D, r: Rect, radius: number) {
  const rr = Math.max(0, Math.min(radius, Math.min(r.w, r.h) / 2))
  ctx.beginPath()
  if (rr === 0) {
    ctx.rect(r.x, r.y, r.w, r.h)
    return
  }
  ctx.moveTo(r.x + rr, r.y)
  ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, rr)
  ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, rr)
  ctx.arcTo(r.x, r.y + r.h, r.x, r.y, rr)
  ctx.arcTo(r.x, r.y, r.x + r.w, r.y, rr)
  ctx.closePath()
}

const FONT_STACK = '"PingFang SC", "Microsoft YaHei", -apple-system, "Segoe UI", sans-serif'

function drawWatermark(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  wm: CollageWatermark,
) {
  if (!wm.enabled || !wm.text.trim()) return
  ctx.save()
  ctx.globalAlpha = Math.max(0.02, Math.min(1, wm.opacity))
  ctx.fillStyle = wm.color
  ctx.font = `600 ${wm.fontSize}px ${FONT_STACK}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const rad = (wm.rotation * Math.PI) / 180
  const textW = Math.max(10, ctx.measureText(wm.text).width)

  const single = (x: number, y: number) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rad)
    ctx.fillText(wm.text, 0, 0)
    ctx.restore()
  }

  const pad = wm.fontSize * 1.2
  switch (wm.density) {
    case 'top-left':
      single(textW / 2 + pad, pad)
      break
    case 'top-right':
      single(w - textW / 2 - pad, pad)
      break
    case 'center':
      single(w / 2, h / 2)
      break
    case 'bottom-left':
      single(textW / 2 + pad, h - pad)
      break
    case 'bottom-right':
      single(w - textW / 2 - pad, h - pad)
      break
    default: {
      const factor = wm.density === 'low' ? [2.6, 5.2] : wm.density === 'high' ? [1.25, 2.1] : [1.8, 3.4]
      const stepX = textW * factor[0]
      const stepY = wm.fontSize * factor[1]
      // 旋转后仍要铺满，所以向外扩一圈
      let row = 0
      for (let y = -h * 0.5; y < h * 1.5; y += stepY) {
        const offset = row % 2 === 0 ? 0 : stepX / 2
        for (let x = -w * 0.5 + offset; x < w * 1.5; x += stepX) single(x, y)
        row++
      }
    }
  }
  ctx.restore()
}

async function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: CollageStyle,
) {
  ctx.fillStyle = style.bgColor || '#ffffff'
  ctx.fillRect(0, 0, w, h)
  if (!style.bgImageUrl) return
  try {
    const img = await loadImage(style.bgImageUrl)
    const r = bgCoverRect({ w, h }, img.naturalWidth, img.naturalHeight)
    ctx.drawImage(img, r.x, r.y, r.w, r.h)
  } catch {
    /* 背景图加载失败则只保留纯色 */
  }
}

async function drawCell(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  photo: CollagePhoto,
  fill: Pick<CellFill, 'offsetX' | 'offsetY' | 'zoom'>,
  radius: number,
) {
  const img = await loadImage(photo.url)
  const draw = coverRect(
    rect,
    img.naturalWidth || photo.width,
    img.naturalHeight || photo.height,
    fill.zoom,
    fill.offsetX,
    fill.offsetY,
  )
  ctx.save()
  roundRectPath(ctx, rect, radius)
  ctx.clip()
  ctx.drawImage(img, draw.x, draw.y, draw.w, draw.h)
  ctx.restore()
}

/** 计算导出倍率：布局模式按长边目标，拼接模式按原图分辨率 */
export function exportScaleOf(snap: CollageSnapshot, targetEdge: number): number {
  if (snap.mode === 'stitch') {
    const geo = stitchGeometry(snap.stitchPhotos, snap.stitchDirection, snap.style)
    const raw = Math.max(1, geo.naturalCommon / STITCH_DESIGN_BASE)
    const longEdge = Math.max(geo.size.w, geo.size.h)
    return Math.min(raw, MAX_EXPORT_EDGE / Math.max(1, longEdge))
  }
  return Math.max(0.2, targetEdge / DESIGN_LONG_EDGE)
}

/** 渲染成离屏 canvas */
export async function renderCollage(snap: CollageSnapshot, scale: number): Promise<HTMLCanvasElement> {
  const size =
    snap.mode === 'stitch'
      ? stitchGeometry(snap.stitchPhotos, snap.stitchDirection, snap.style).size
      : layoutDesignSize(snap.ratio, snap.customW, snap.customH)

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(size.w * scale))
  canvas.height = Math.max(1, Math.round(size.h * scale))
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.imageSmoothingQuality = 'high'

  await drawBackground(ctx, size.w, size.h, snap.style)

  if (snap.mode === 'stitch') {
    const geo = stitchGeometry(snap.stitchPhotos, snap.stitchDirection, snap.style)
    for (let i = 0; i < geo.rects.length; i++) {
      const photo = snap.stitchPhotos[i]
      if (!photo) continue
      await drawCell(ctx, geo.rects[i], photo, { offsetX: 0, offsetY: 0, zoom: 1 }, snap.style.radius)
    }
  } else {
    const rects = layoutCellRects(
      snap.layout,
      layoutDesignSize(snap.ratio, snap.customW, snap.customH),
      snap.style,
    )
    for (let i = 0; i < rects.length; i++) {
      const fill = snap.cells[i]
      if (!fill) continue
      const photo = snap.photoMap[fill.photoId]
      if (!photo) continue
      await drawCell(ctx, rects[i], photo, fill, snap.style.radius)
    }
  }

  drawWatermark(ctx, size.w, size.h, snap.watermark)
  return canvas
}

function qualityOf(q: ExportQuality): { mime: string; quality: number; ext: string } {
  if (q === 'png') return { mime: 'image/png', quality: 1, ext: 'png' }
  if (q === 'medium-jpg') return { mime: 'image/jpeg', quality: 0.82, ext: 'jpg' }
  return { mime: 'image/jpeg', quality: 0.95, ext: 'jpg' }
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('导出失败'))), mime, quality)
  })
}

export interface ExportResult {
  blob: Blob
  width: number
  height: number
  ext: string
}

export async function exportCollage(
  snap: CollageSnapshot,
  quality: ExportQuality,
  targetEdge: number,
): Promise<ExportResult> {
  const scale = exportScaleOf(snap, targetEdge)
  const canvas = await renderCollage(snap, scale)
  const q = qualityOf(quality)
  const blob = await canvasToBlob(canvas, q.mime, q.quality)
  return { blob, width: canvas.width, height: canvas.height, ext: q.ext }
}

/** 复制到剪贴板（统一用 PNG，兼容性最好） */
export async function copyCollageToClipboard(
  snap: CollageSnapshot,
  targetEdge: number,
): Promise<void> {
  const scale = exportScaleOf(snap, targetEdge)
  const canvas = await renderCollage(snap, scale)
  const blob = await canvasToBlob(canvas, 'image/png', 1)
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
