// ===== EXIF 读取封装（基于 exifr）=====
import exifr from 'exifr'
import type { ExifInfo } from '../types'

function formatDate(d: Date | null | undefined): string | null {
  if (!d || isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * 从图片 File 读取 EXIF：拍摄日期、设备名称、GPS。
 * 无 EXIF 时回退到文件修改时间。
 */
export async function readExif(file: File): Promise<ExifInfo> {
  const info: ExifInfo = {
    date: null,
    dateSource: 'none',
    device: null,
    gps: null,
  }

  try {
    const data = await exifr.parse(file, { tiff: true, exif: true, gps: true })

    if (data) {
      const dateRaw = data.DateTimeOriginal ?? data.DateTime ?? data.CreateDate
      const dateStr = formatDate(dateRaw instanceof Date ? dateRaw : null)
      if (dateStr) {
        info.date = dateStr
        info.dateSource = 'exif'
      }

      const make = (data.Make || '').trim()
      const model = (data.Model || '').trim()
      if (make || model) {
        const device =
          make && model && model.toLowerCase().startsWith(make.toLowerCase())
            ? model
            : [make, model].filter(Boolean).join(' ')
        info.device = device || null
      }

      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        info.gps = { lat: data.latitude, lng: data.longitude }
      }
    }
  } catch (e) {
    console.warn('[EXIF] 解析失败:', e)
  }

  if (!info.date) {
    const fileDate = formatDate(new Date(file.lastModified))
    if (fileDate) {
      info.date = fileDate
      info.dateSource = 'file'
    }
  }

  return info
}

/** 读取图片的原始像素尺寸 */
export function readImageSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const { naturalWidth: width, naturalHeight: height } = img
      URL.revokeObjectURL(url)
      resolve({ width, height })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片加载失败'))
    }
    img.src = url
  })
}