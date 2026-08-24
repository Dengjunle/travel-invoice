// ===== 几何计算：预览（DOM）与导出（Canvas）共用同一套算法，保证所见即所得 =====
import type { CollagePhoto, CollageStyle, StitchDirection } from './types'
import { DESIGN_LONG_EDGE, STITCH_DESIGN_BASE, parseRatio } from './types'
import { placeLayout, type LayoutDef } from './layouts'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface DesignSize {
  w: number
  h: number
}

/** 布局模式的设计画布尺寸（长边固定 DESIGN_LONG_EDGE） */
export function layoutDesignSize(ratio: string, customW: number, customH: number): DesignSize {
  const r = parseRatio(ratio, customW, customH)
  if (r >= 1) return { w: DESIGN_LONG_EDGE, h: Math.round(DESIGN_LONG_EDGE / r) }
  return { w: Math.round(DESIGN_LONG_EDGE * r), h: DESIGN_LONG_EDGE }
}

/** 画布内的可用区域（扣掉四边边框） */
export function innerRect(size: DesignSize, style: CollageStyle): Rect {
  const x = style.borderLeft
  const y = style.borderTop
  return {
    x,
    y,
    w: Math.max(1, size.w - style.borderLeft - style.borderRight),
    h: Math.max(1, size.h - style.borderTop - style.borderBottom),
  }
}

/**
 * 计算布局模式下每个单元格的矩形。
 * 等价于 CSS Grid：所有轨道 1fr、gap = spacing。
 */
export function layoutCellRects(
  layout: LayoutDef,
  size: DesignSize,
  style: CollageStyle,
): Rect[] {
  const { rows, cols, cells } = placeLayout(layout)
  const inner = innerRect(size, style)
  const gap = Math.max(0, style.spacing)
  const trackW = (inner.w - gap * (cols - 1)) / cols
  const trackH = (inner.h - gap * (rows - 1)) / rows

  return cells.map((c) => ({
    x: inner.x + (c.col - 1) * (trackW + gap),
    y: inner.y + (c.row - 1) * (trackH + gap),
    w: Math.max(1, c.colSpan * trackW + (c.colSpan - 1) * gap),
    h: Math.max(1, c.rowSpan * trackH + (c.rowSpan - 1) * gap),
  }))
}

/**
 * cover 铺满 + 平移 + 缩放，返回图片实际绘制矩形（相对整张画布的绝对坐标）。
 * offsetX / offsetY 取值 -1 ~ 1，表示在溢出范围内的偏移比例。
 */
export function coverRect(
  cell: Rect,
  imgW: number,
  imgH: number,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
): Rect {
  const iw = Math.max(1, imgW)
  const ih = Math.max(1, imgH)
  const scale = Math.max(cell.w / iw, cell.h / ih) * Math.max(1, zoom)
  const w = iw * scale
  const h = ih * scale
  const maxDx = Math.max(0, (w - cell.w) / 2)
  const maxDy = Math.max(0, (h - cell.h) / 2)
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  return {
    x: cell.x + (cell.w - w) / 2 + clamp(offsetX) * maxDx,
    y: cell.y + (cell.h - h) / 2 + clamp(offsetY) * maxDy,
    w,
    h,
  }
}

/** contain 铺满整张画布（用于背景图） */
export function bgCoverRect(size: DesignSize, imgW: number, imgH: number): Rect {
  return coverRect({ x: 0, y: 0, w: size.w, h: size.h }, imgW, imgH)
}

export interface StitchGeometry {
  size: DesignSize
  rects: Rect[]
  /** 原图公共边尺寸（用于计算导出倍率，保证不损失分辨率） */
  naturalCommon: number
}

/**
 * 长图拼接几何：横向时统一高度、纵向时统一宽度。
 * 设计空间里公共边固定为 STITCH_DESIGN_BASE，导出时按原图分辨率放大。
 */
export function stitchGeometry(
  photos: CollagePhoto[],
  direction: StitchDirection,
  style: CollageStyle,
): StitchGeometry {
  const gap = Math.max(0, style.spacing)
  const list = photos.filter((p) => p.width > 0 && p.height > 0)
  if (list.length === 0) {
    const w = direction === 'horizontal' ? STITCH_DESIGN_BASE : STITCH_DESIGN_BASE
    return {
      size: {
        w: w + style.borderLeft + style.borderRight,
        h: STITCH_DESIGN_BASE + style.borderTop + style.borderBottom,
      },
      rects: [],
      naturalCommon: STITCH_DESIGN_BASE,
    }
  }

  const horizontal = direction === 'horizontal'
  const naturalCommon = horizontal
    ? Math.min(...list.map((p) => p.height))
    : Math.min(...list.map((p) => p.width))
  const common = STITCH_DESIGN_BASE

  const sizes = list.map((p) => {
    if (horizontal) {
      const h = common
      return { w: (p.width / p.height) * h, h }
    }
    const w = common
    return { w, h: (p.height / p.width) * w }
  })

  const totalMain =
    sizes.reduce((s, i) => s + (horizontal ? i.w : i.h), 0) + gap * (sizes.length - 1)

  const size: DesignSize = horizontal
    ? {
        w: Math.round(totalMain + style.borderLeft + style.borderRight),
        h: Math.round(common + style.borderTop + style.borderBottom),
      }
    : {
        w: Math.round(common + style.borderLeft + style.borderRight),
        h: Math.round(totalMain + style.borderTop + style.borderBottom),
      }

  const rects: Rect[] = []
  let cursor = horizontal ? style.borderLeft : style.borderTop
  for (const s of sizes) {
    rects.push({
      x: horizontal ? cursor : style.borderLeft,
      y: horizontal ? style.borderTop : cursor,
      w: s.w,
      h: s.h,
    })
    cursor += (horizontal ? s.w : s.h) + gap
  }

  return { size, rects, naturalCommon }
}
