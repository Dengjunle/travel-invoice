// ===== 拼图模块类型定义 =====

export type CollageMode = 'layout' | 'stitch'
export type StitchDirection = 'horizontal' | 'vertical'
export type ExportQuality = 'high-jpg' | 'medium-jpg' | 'png'
export type WatermarkDensity =
  | 'low'
  | 'medium'
  | 'high'
  | 'top-left'
  | 'top-right'
  | 'center'
  | 'bottom-left'
  | 'bottom-right'

/** 素材池中的一张图片 */
export interface CollagePhoto {
  id: string
  name: string
  url: string
  width: number
  height: number
}

/** 单元格里的图片引用（含平移 / 缩放） */
export interface CellFill {
  photoId: string
  /** 水平平移，-1 ~ 1（相对于溢出量的一半） */
  offsetX: number
  /** 垂直平移，-1 ~ 1 */
  offsetY: number
  /** 额外放大倍数，>= 1 */
  zoom: number
}

export interface CollageStyle {
  borderTop: number
  borderRight: number
  borderBottom: number
  borderLeft: number
  /** 单元格间距 */
  spacing: number
  /** 单元格圆角 */
  radius: number
  bgColor: string
  /** 背景图（objectURL），空表示不使用 */
  bgImageUrl: string
}

export interface CollageWatermark {
  enabled: boolean
  text: string
  fontSize: number
  opacity: number
  rotation: number
  color: string
  density: WatermarkDensity
}

export const RATIO_PRESETS = ['1:1', '16:9', '9:16', '16:10', '4:3', '3:4'] as const
export type RatioPreset = (typeof RATIO_PRESETS)[number]

export const DEFAULT_STYLE: CollageStyle = {
  borderTop: 10,
  borderRight: 10,
  borderBottom: 10,
  borderLeft: 10,
  spacing: 10,
  radius: 8,
  bgColor: '#ffffff',
  bgImageUrl: '',
}

export const DEFAULT_WATERMARK: CollageWatermark = {
  enabled: false,
  text: '旅行记录',
  fontSize: 20,
  opacity: 0.15,
  rotation: -30,
  color: '#ffffff',
  density: 'medium',
}

/** 布局模式的设计空间长边（px）。所有 px 参数都以这个尺寸为基准，导出时整体等比放大 */
export const DESIGN_LONG_EDGE = 1000
/** 长图拼接模式的设计空间公共边（px） */
export const STITCH_DESIGN_BASE = 620
/** 导出像素上限，避免超大图导致内存问题 */
export const MAX_EXPORT_EDGE = 12000

export const EXPORT_EDGE_PRESETS = [1080, 1440, 2048, 3000] as const

export function parseRatio(ratio: string, customW: number, customH: number): number {
  if (ratio === 'custom') {
    const w = Math.max(1, customW || 1)
    const h = Math.max(1, customH || 1)
    return w / h
  }
  const [w, h] = ratio.split(':').map((n) => Number(n) || 1)
  return w / h
}
