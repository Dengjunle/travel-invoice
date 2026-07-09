// ===== 共享类型定义 =====

export type Ratio = '1:1' | '4:5' | '5:4' | '3:4' | '4:3' | '2:3' | '3:2' | '9:16' | '16:9' | '21:9' | '3:5' | '5:7' | '5:3' | '8:5' | '9:21' | 'custom'
export type ExportFormat = 'png' | 'jpg'

export interface ColorPalette {
  primary: string
  secondary: string
  palette: string[]
}

export interface ExifInfo {
  date: string | null
  dateSource: 'exif' | 'file' | 'none'
  device: string | null
  gps: { lat: number; lng: number } | null
}

export interface TicketFields {
  date: string
  device: string
  location: string
  code: string
}

export interface FieldVisibility {
  date: boolean
  device: boolean
  location: boolean
  code: boolean
}

/** 单张票根的视觉设置（每张图独立，互不影响） */
export interface TicketVisual {
  template: string
  ratio: Ratio
  customWidth: number
  customHeight: number
  watermark: boolean
  photoPadding: number   // 图片区域内边距(px@基准)，0=占满
  ratioTouched: boolean  // 是否手动指定过比例；未指定则自动匹配图片比例
  photoFill: boolean     // 图片填满整张票根（无文字信息区，比例跟随图片）
  bgBoardEnabled: boolean   // 是否启用背景板（票根背后的衬底）
  bgBoardColor: string      // 背景板颜色槽位：fixedWhite/primary/primaryTint/primaryLight/secondary
  bgBoardMargin: number     // 背景板边距(相对票根短边)，0=无衬边
  bgBoardRatio: string      // 背景板比例：'auto'=跟随票根，或预设比例(如 '1:1')独立指定
  photoFit: 'cover' | 'contain'
  photoOffsetX: number
  photoOffsetY: number
}

export interface TicketItem {
  id: string
  file: File
  imageUrl: string
  width: number
  height: number
  exif: ExifInfo
  colors: ColorPalette | null
  fields: TicketFields
  visible: FieldVisibility
  colorLocked: boolean
  processing: boolean
  error: string | null
  visual: TicketVisual
}

/** 全局设置：导出偏好 + 文字样式（持久化到本地）+ 默认值载体 */
export interface Settings {
  ratio: Ratio
  customWidth: number
  customHeight: number
  template: string
  watermark: boolean
  photoRatio: number
  photoPadding: number
  photoFill: boolean
  exportFormat: ExportFormat
  exportScale: number
  fontSize: number        // 统一文字大小(px, 基准长边1080下的像素值)，默认36
  fontColorMode: 'theme' | 'custom'  // 主题色=使用主色，custom=使用 fontColor
  fontColor: string       // 自定义文字颜色(#rrggbb)
  barcodeScale: number    // 条形码高度缩放(1=模板默认)
  bgBoardEnabled: boolean
  bgBoardColor: string
  bgBoardMargin: number
  bgBoardRatio: string
  photoFit: 'cover' | 'contain'
  photoOffsetX: number
  photoOffsetY: number
}

export type PresetRatio = Exclude<Ratio, 'custom'>

export const RATIO_DIMS: Record<PresetRatio, { w: number; h: number }> = {
  '1:1': { w: 1, h: 1 },
  '4:5': { w: 4, h: 5 },
  '5:4': { w: 5, h: 4 },
  '3:4': { w: 3, h: 4 },
  '4:3': { w: 4, h: 3 },
  '2:3': { w: 2, h: 3 },
  '3:2': { w: 3, h: 2 },
  '9:16': { w: 9, h: 16 },
  '16:9': { w: 16, h: 9 },
  '21:9': { w: 21, h: 9 },
  '3:5': { w: 3, h: 5 },
  '5:7': { w: 5, h: 7 },
  '5:3': { w: 5, h: 3 },
  '8:5': { w: 8, h: 5 },
  '9:21': { w: 9, h: 21 },
}

export const RATIO_LIST: PresetRatio[] = ['1:1', '4:5', '3:4', '5:7', '2:3', '3:5', '9:16', '9:21', '5:4', '4:3', '3:2', '8:5', '5:3', '16:9', '21:9']

/** 竖向（竖版票根）可选比例 */
export const PORTRAIT_RATIOS: PresetRatio[] = ['1:1', '4:5', '3:4', '5:7', '2:3', '3:5', '9:16', '9:21']
/** 横向（经典票根）可选比例 */
export const LANDSCAPE_RATIOS: PresetRatio[] = ['1:1', '5:4', '4:3', '3:2', '8:5', '5:3', '16:9', '21:9']

/** 票根本体尺寸（基准长边 1080，不含背景板衬边） */
export function getTicketSize(settings: Settings): { width: number; height: number } {
  const BASE = 1080
  if (settings.ratio === 'custom') {
    return {
      width: Math.max(320, Math.round(settings.customWidth || 1080)),
      height: Math.max(320, Math.round(settings.customHeight || 1350)),
    }
  }
  const { w, h } = RATIO_DIMS[settings.ratio]
  if (w >= h) {
    return { width: BASE, height: Math.round((BASE * h) / w) }
  }
  return { width: Math.round((BASE * w) / h), height: BASE }
}

/** 根据设置计算卡片画布的目标像素尺寸（基准长边 1080；含背景板衬边） */
export function getCanvasSize(settings: Settings): { width: number; height: number } {
  const ticket = getTicketSize(settings)
  if (!settings.bgBoardEnabled) return ticket

  const m = settings.bgBoardMargin || 0
  const br = settings.bgBoardRatio || 'auto'

  // 'auto' 或自定义比例：衬板比例跟随票根，等比放大
  if (br === 'auto' || br === 'custom') {
    return {
      width: Math.round(ticket.width * (1 + 2 * m)),
      height: Math.round(ticket.height * (1 + 2 * m)),
    }
  }

  // 指定预设比例：衬板以该比例"包住"票根+边距，票根居中(留白)
  const dim = RATIO_DIMS[br as PresetRatio]
  if (!dim) {
    return {
      width: Math.round(ticket.width * (1 + 2 * m)),
      height: Math.round(ticket.height * (1 + 2 * m)),
    }
  }
  const margin = m * Math.min(ticket.width, ticket.height)
  const innerW = ticket.width + 2 * margin
  const innerH = ticket.height + 2 * margin
  const rb = dim.w / dim.h
  let bw: number, bh: number
  if (innerW / innerH > rb) {
    // 内框更宽 -> 以宽度为准，高度按比例放大
    bw = innerW
    bh = innerW / rb
  } else {
    bh = innerH
    bw = innerH * rb
  }
  return { width: Math.round(bw), height: Math.round(bh) }
}

/** 根据图片宽高找最接近的预设比例 */
export function closestRatio(width: number, height: number): PresetRatio {
  if (!width || !height) return '3:4'
  const aspect = width / height
  let best: PresetRatio = '3:4'
  let bestDiff = Infinity
  for (const r of RATIO_LIST) {
    const { w, h } = RATIO_DIMS[r]
    const diff = Math.abs(w / h - aspect)
    if (diff < bestDiff) {
      bestDiff = diff
      best = r
    }
  }
  return best
}

/** 按图片在票根「照片区」可渲染的比例，从候选预设中选最接近的
 *  photoW/photoH 为模板照片区相对宽高；票根有一部分留给文字信息，
 *  故以照片区实际比例（而非整票比例）匹配图片比例，减少裁切。 */
export function closestRatioByPhoto(width: number, height: number, photoW: number, photoH: number, candidates: PresetRatio[]): PresetRatio {
  if (!width || !height) return candidates[0] ?? '3:4'
  const imgAspect = width / height
  const photoRatio = photoW / photoH
  let best: PresetRatio = candidates[0] ?? '3:4'
  let bestDiff = Infinity
  for (const r of candidates) {
    const { w, h } = RATIO_DIMS[r]
    const photoAspect = photoRatio * (w / h)
    const diff = Math.abs(photoAspect - imgAspect)
    if (diff < bestDiff) {
      bestDiff = diff
      best = r
    }
  }
  return best
}

/** 将全局设置与单张视觉设置合并为完整 Settings（供渲染/导出使用） */
export function mergeSettings(base: Settings, visual: TicketVisual | undefined): Settings {
  if (!visual) return base
  return {
    ...base,
    template: visual.template,
    ratio: visual.ratio,
    customWidth: visual.customWidth,
    customHeight: visual.customHeight,
    watermark: visual.watermark,
    photoPadding: visual.photoPadding,
    photoFill: visual.photoFill,
    bgBoardEnabled: visual.bgBoardEnabled,
    bgBoardColor: visual.bgBoardColor,
    bgBoardMargin: visual.bgBoardMargin,
    bgBoardRatio: visual.bgBoardRatio,
    photoFit: visual.photoFit,
    photoOffsetX: visual.photoOffsetX,
    photoOffsetY: visual.photoOffsetY,
  }
}