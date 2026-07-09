import type { TicketTemplate } from './types'

// 经典票根(横向)：左照片填满(边到边) + 右信息(无属性名)，名称稍大其余统一字号，
// 编码显示为 NO.XXXXXXX，下方条形码；短边一排连续半圆透穿孔(横版左右/竖版上下自适应)
export const classic: TicketTemplate = {
  id: 'classic',
  name: '经典票根',
  background: 'primary',
  frostedBg: true,
  photo: { x: 0, y: 0, w: 0.6, h: 1 },
  photoRadius: 0,
  photoFit: 'cover',
  decorations: [
    { type: 'perforation', x: 0.6, dash: 14, gap: 10, color: 'textOnBg', width: 1.5 },
    { type: 'divider', x: 0.64, y: 0.47, w: 0.3, color: 'textOnBg', width: 0.8 },
    { type: 'punchRow', side: 'short-edges', r: 0.026, gap: 0.02 },
    { type: 'barcode', x: 0.64, y: 0.64, w: 0.3, h: 0.09, color: 'textOnBg' },
  ],
  fields: {
    location: { x: 0.64, y: 0.15, align: 'left', size: 0.05, weight: 800, color: 'textOnBg', maxWidth: 0.3 },
    device: { x: 0.64, y: 0.28, align: 'left', size: 0.034, weight: 500, color: 'textOnBg', maxWidth: 0.3, group: 'info' },
    date: { x: 0.64, y: 0.37, align: 'left', size: 0.034, weight: 500, color: 'textOnBg', maxWidth: 0.3, group: 'info' },
    code: { x: 0.64, y: 0.56, align: 'left', size: 0.034, weight: 700, color: 'textOnBg', prefix: 'NO.', maxWidth: 0.3, group: 'info' },
    brand: { x: 0.64, y: 0.9, align: 'left', size: 0.02, weight: 500, color: 'textOnBg', uppercase: true, letterSpacing: 2 },
  },
  preferRatio: '3:4',
}