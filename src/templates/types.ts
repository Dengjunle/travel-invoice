// ===== 卡片模板类型定义（数据驱动）=====
import type { Ratio } from '../types'

/** 相对画布的矩形（0~1） */
export interface Rect { x: number; y: number; w: number; h: number }

/** 配色槽位：引用主题色或固定色 */
export type ColorSlot =
  | 'primary'        // 主色
  | 'secondary'      // 辅助色
  | 'primaryDark'    // 主色加深
  | 'primaryLight'   // 主色提亮
  | 'primaryTint'    // 主色淡色（向白混合）
  | 'textOnBg'       // 背景上的自适应文字色（黑/白）
  | 'textOnInfo'     // 信息区上的自适应文字色
  | 'fixedWhite'
  | 'fixedBlack'

/** 文本字段放置：定位点 + 对齐 + 字号比例（相对画布高度） */
export interface FieldPlacement {
  x: number           // 0~1
  y: number           // 0~1（基线位置）
  align: 'left' | 'center' | 'right'
  size: number        // 字号 = size * canvasHeight
  weight: number      // font-weight
  color: ColorSlot
  uppercase?: boolean
  letterSpacing?: number
  /** 标签前缀，如 "DATE" */
  label?: string
  labelColor?: ColorSlot
  /** 内联前缀（如 NO.），与值同字号同行显示 */
  prefix?: string
  /** 最大宽度（相对画布宽），超出自动缩小字号适配 */
  maxWidth?: number
  /** fields sharing a group render at one unified size (min fitted) */
  group?: string
}

/** 装饰元素（渲染器已知如何绘制） */
export type Decoration =
  | { type: 'perforation'; x: number; dash: number; gap: number; color: ColorSlot; width: number; orient?: 'v' | 'h' }
  | { type: 'notch'; side: 'left' | 'right'; y: number; r: number }
  | { type: 'filmHoles'; side: 'top' | 'bottom'; color: ColorSlot }
  | { type: 'border'; color: ColorSlot; width: number; radius: number }
  | { type: 'postmark'; x: number; y: number; r: number; color: ColorSlot; label?: string }
  | { type: 'divider'; x: number; y: number; w: number; color: ColorSlot; width: number }
  | { type: 'cornerTag'; x: number; y: number; w: number; h: number; color: ColorSlot }
  | { type: 'barcode'; x: number; y: number; w: number; h: number; color: ColorSlot }
  | { type: 'wavePerforation'; side: 'top' | 'bottom'; offset: number; amp: number; freq: number; dash: number; gap: number; width: number }
  | { type: 'punchRow'; side: 'top' | 'bottom' | 'left' | 'right' | 'short-edges' | 'long-edges'; r: number; gap: number }

export interface TicketTemplate {
  id: string
  name: string
  /** 整卡背景配色槽位 */
  background: ColorSlot
  /** 照片区（相对画布） */
  photo: Rect
  /** 照片圆角（px，0=直角；-1=半圆胶囊） */
  photoRadius: number
  /** 照片填充方式：cover 裁切填充 / contain 完整展示(留边) */
  photoFit: 'cover' | 'contain'
  /** 是否使用毛玻璃淡色背景（模糊照片+淡色蒙版）；false 则纯色背景 */
  frostedBg: boolean
  /** 信息区背景（可选） */
  infoBg?: { rect: Rect; color: ColorSlot; radius: number }
  decorations: Decoration[]
  fields: {
    date?: FieldPlacement
    device?: FieldPlacement
    location?: FieldPlacement
    code?: FieldPlacement
    brand?: FieldPlacement
  }
  /** 该模板偏好的画布方向（用于提示，不强制） */
  preferRatio?: Ratio
  /** 竖版模板：横版画布时自动旋转 90° 渲染 */
  rotateForLandscape?: boolean
}