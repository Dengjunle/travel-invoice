// ===== 导出逻辑：单张导出 =====
import type { TicketItem, Settings } from '../types'
import { getCanvasSize, mergeSettings } from '../types'
import { getTemplate } from '../templates'
import { renderCard } from './canvasRender'

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片加载失败'))
    img.src = url
  })
}

/** 渲染指定 item 为 Blob（合并该张独立的视觉设置） */
export async function renderCardToBlob(
  item: TicketItem,
  settings: Settings,
  scale = settings.exportScale || 2,
  format = settings.exportFormat || 'png',
  quality = 0.92,
): Promise<Blob> {
  const s = mergeSettings(settings, item.visual)
  const template = getTemplate(s.template)
  const base = getCanvasSize(s)
  const W = Math.round(base.width * scale)
  const H = Math.round(base.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  const img = await loadImage(item.imageUrl)
  renderCard(ctx, W, H, { template, item, settings: s, img })

  const mime = format === 'jpg' ? 'image/jpeg' : 'image/png'
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('导出失败'))),
      mime,
      quality,
    )
  })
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

function safeCode(code: string): string {
  return (code || 'ticket').replace(/[^a-zA-Z0-9-]/g, '')
}

/** 导出当前单张 */
export async function exportSingle(item: TicketItem, settings: Settings): Promise<void> {
  const blob = await renderCardToBlob(item, settings)
  const ext = settings.exportFormat === 'jpg' ? 'jpg' : 'png'
  downloadBlob(blob, `travel-ticket-${safeCode(item.fields.code)}.${ext}`)
}