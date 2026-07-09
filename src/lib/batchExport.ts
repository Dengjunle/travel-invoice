// ===== 批量导出：打包 zip =====
import JSZip from 'jszip'
import type { TicketItem, Settings } from '../types'
import { renderCardToBlob, downloadBlob } from './export'

function safeCode(code: string): string {
  return (code || 'ticket').replace(/[^a-zA-Z0-9-]/g, '')
}

export interface BatchProgress {
  current: number
  total: number
}

/** 批量导出全部 item 为 zip */
export async function exportBatch(
  items: TicketItem[],
  settings: Settings,
  onProgress?: (p: BatchProgress) => void,
): Promise<void> {
  const zip = new JSZip()
  const ext = settings.exportFormat === 'jpg' ? 'jpg' : 'png'
  const total = items.length

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    onProgress?.({ current: i + 1, total })
    // 跳过尚未处理完成或出错的
    if (item.error) continue
    try {
      const blob = await renderCardToBlob(item, settings)
      const idx = String(i + 1).padStart(2, '0')
      const name = `${idx}-${safeCode(item.fields.code)}.${ext}`
      zip.file(name, blob)
    } catch (e) {
      console.warn(`[Batch] 跳过第 ${i + 1} 张:`, e)
    }
    // 让出主线程，避免阻塞
    await new Promise((r) => setTimeout(r, 0))
  }

  onProgress?.({ current: total, total })
  const zipBlob = await zip.generateAsync({ type: 'blob' }, undefined)
  downloadBlob(zipBlob, `travel-tickets-${total}.zip`)
}